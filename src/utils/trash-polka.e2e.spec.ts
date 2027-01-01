import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

// Trash Polka's ink has been missing in some browsers, with only a gray page left. They had lost their canvas. The ink
// comes as pictures now, so these tests take the canvas away and look at what is on the screen.
const ACCENTS = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'magenta'];
const INK: Record<string, number[]> = { red: [215, 38, 61], orange: [238, 123, 34], yellow: [238, 213, 0], green: [122, 154, 58], teal: [30, 154, 150], blue: [58, 111, 208], purple: [138, 76, 194], magenta: [228, 88, 142] };

test.use({ viewport: { width: 1280, height: 720 } });

async function open(page: Page, theme: string, accent: string) {
  await page.addInitScript(([theme, accent]) => {
    if (!sessionStorage.getItem('set')) {
      sessionStorage.setItem('set', '1');
      localStorage.setItem('kt-theme', theme);
      localStorage.setItem('kt-tp-accent', accent);
      // Without the grain, everything that isn't the plain tone is ink
      localStorage.setItem('kt-grain', 'false');
    }
    for (const name of ['fill', 'stroke', 'fillRect', 'drawImage', 'putImageData'] as const) {
      CanvasRenderingContext2D.prototype[name] = () => {};
    }
  }, [theme, accent]);
  // Not until everything is loaded, because one test holds the pictures back
  await page.goto('/cve-lookup', { waitUntil: 'commit' });
  await page.locator('.tool-title-compact').waitFor();
}

/** How much of what the screen shows there leans toward the accent's color, from 0 to 1. A clean page counts, because this one has no canvas. */
async function inked(page: Page, target: Locator, accent: string) {
  const picture = (await target.screenshot({ animations: 'disabled' })).toString('base64');
  const clean = await page.context().browser()!.newPage();
  const share = await clean.evaluate(async ({ picture, ink }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${picture}`;
    await image.decode();
    const context = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }).getContext('2d')!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    const lean = (color: ArrayLike<number>, at = 0) => {
      const middle = (color[at] + color[at + 1] + color[at + 2]) / 3;
      return [color[at] - middle, color[at + 1] - middle, color[at + 2] - middle];
    };
    const [r, g, b] = lean(ink);
    const length = Math.hypot(r, g, b);
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      const [x, y, z] = lean(data, i);
      count += (x * r + y * g + z * b) / length > 8 ? 1 : 0;
    }
    return count / (data.length / 4);
  }, { picture, ink: INK[accent] });
  await clean.close();
  return share;
}

for (const accent of ACCENTS) {
  test(`the ink is on every surface without a canvas, ${accent}`, async ({ page }) => {
    await open(page, 'trashpolka', accent);
    await expect(page.locator('.n-layout.content')).toHaveCSS('background-image', new RegExp(`tp-page-${accent}\\.avif`));
    await expect(page.locator('#kt-sider')).toHaveCSS('background-image', new RegExp(`tp-chrome-${accent}\\.avif`));
    expect(await inked(page, page.locator('.n-layout.content'), accent), 'page').toBeGreaterThan(0.1);
    expect(await inked(page, page.locator('#kt-sider'), accent), 'sidebar').toBeGreaterThan(0.05);
    expect(await inked(page, page.locator('.sm-theme-trigger'), accent), 'square').toBeGreaterThan(0.05);
    await page.keyboard.press('Control+k');
    await expect(page.locator('.palette-card')).toBeVisible();
    await page.waitForTimeout(400);
    expect(await inked(page, page.locator('.palette-card'), accent), 'popup').toBeGreaterThan(0.03);
  });
}

test('only the picked accent is loaded', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', request => asked.push(request.url().split('/').pop()!));
  await open(page, 'trashpolka', 'teal');
  await expect(page.locator('#kt-sider')).toHaveCSS('background-image', /tp-chrome-teal\.avif/);
  expect([...new Set(asked.filter(name => name.startsWith('tp-')))].sort()).toEqual(['tp-chrome-gray.avif', 'tp-chrome-teal.avif', 'tp-dot-teal.webp', 'tp-page-gray.avif', 'tp-page-teal.avif']);
});

test('a slow line shows the small version first, and the page is never bare', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>(resolve => (release = resolve));
  await page.route(/tp-.*\.avif/, async (route) => {
    await held;
    await route.continue();
  });
  await open(page, 'trashpolka', 'teal');
  await expect(page.locator('.n-layout.content')).toHaveCSS('background-image', /data:image\/webp/);
  expect(await inked(page, page.locator('.n-layout.content'), 'teal')).toBeGreaterThan(0.06);
  expect(await inked(page, page.locator('#kt-sider'), 'teal')).toBeGreaterThan(0.05);
  release();
  await expect(page.locator('.n-layout.content')).toHaveCSS('background-image', /tp-page-teal\.avif/);
  await expect(page.locator('.n-layout.content')).not.toHaveCSS('background-image', /data:image\/webp/);
});

test('the ink is still there after ten changes of the theme', async ({ page }) => {
  await open(page, 'trashpolka', 'purple');
  for (let i = 0; i < 10; i++) {
    await page.locator('.sm-theme-trigger').click();
    await page.getByRole('button', { name: i % 2 ? 'Trash Polka' : 'Bruised', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-kt-theme', i % 2 ? 'trashpolka' : 'bruised');
  }
  await expect(page.locator('.n-layout.content')).toHaveCSS('background-image', /tp-page-purple\.avif/);
  await page.waitForTimeout(600);
  expect(await inked(page, page.locator('.n-layout.content'), 'purple')).toBeGreaterThan(0.1);
  expect(await inked(page, page.locator('#kt-sider'), 'purple')).toBeGreaterThan(0.05);
});
