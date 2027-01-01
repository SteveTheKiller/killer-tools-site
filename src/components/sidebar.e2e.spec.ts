import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

const THEMES = ['black', 'dark', 'light', 'blood', 'greed', 'cyanotic', 'ectoplasm', 'decay', 'malaise', 'sepulchre', 'delirium', 'mourning', 'trashpolka'];
const row = (page: Page, path: string) => page.locator('.n-layout-sider .n-menu-item-content', { has: page.locator(`a[href="${path}"]`) });

/** The colors a row's piece shows, over the sidebar, and the contrast of its words with the closest of them. */
function look(page: Page, path: string) {
  return row(page, path).evaluate((element) => {
    const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    const over = (...colors: string[]) => {
      canvas.clearRect(0, 0, 1, 1);
      for (const color of colors) {
        canvas.fillStyle = color;
        canvas.fillRect(0, 0, 1, 1);
      }
      const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map(value => value / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const lightness = (y: number) => y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = 'var(--kt-chrome)';
    const chrome = getComputedStyle(probe).color;
    probe.remove();
    const piece = getComputedStyle(element, '::before');
    // Each layer is a gradient of one or two colors. The words must be readable on the first and on the last.
    const layers = piece.backgroundImage === 'none' ? [] : piece.backgroundImage.split(/,\s*(?=linear-gradient)/).map(layer => layer.match(/rgba?\([^)]*\)|color\([^)]*\)/g)!).reverse();
    const ends = [true, false].map(first => [chrome, piece.backgroundColor, ...layers.map(colors => colors[first ? 0 : colors.length - 1])]);
    const words = getComputedStyle(element.querySelector('.n-menu-item-content-header a, .n-menu-item-content-header')!).color;
    const contrast = Math.min(...ends.map((colors) => {
      const [a, b] = [over(...colors), over(...colors, words)].sort((x, y) => y - x);
      return (a + 0.05) / (b + 0.05);
    }));
    const text = element.querySelector('.n-menu-item-content-header')!.getBoundingClientRect();
    return { lightness: lightness(over(...ends[0])), chrome: lightness(over(chrome)), contrast, left: text.left, top: text.top, cut: piece.clipPath.startsWith('polygon'), round: piece.borderRadius };
  });
}

// In all of Mourning's colors but its own first one the sidebar is light beside a dark page
const MOURNING = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'magenta'].map(color => ['mourning', color]);

for (const [theme, color = ''] of [...THEMES.map(theme => [theme]), ...MOURNING]) {
  test(`the sidebar's rows are cut from paper, and hovered and selected ones stand out, ${theme}${color && ` ${color}`}`, async ({ page }) => {
    test.slow();
    await page.addInitScript(([theme, color]) => {
      localStorage.setItem('kt-theme', theme);
      if (color) {
        localStorage.setItem('kt-mo-accent', color);
      }
    }, [theme, color]);
    await page.goto('/cve-lookup');
    await expect(row(page, '/cve-lookup')).toHaveClass(/--selected/);
    await page.locator('.tool-title-compact').waitFor();
    await page.mouse.move(900, 600);
    const rest = await look(page, '/ipv6-ula-generator');
    const selected = await look(page, '/cve-lookup');
    expect(selected).toMatchObject({ cut: true, round: '0px' });
    expect(selected.contrast).toBeGreaterThanOrEqual(4.5);
    expect(rest.contrast).toBeGreaterThanOrEqual(4.5);
    expect(rest.lightness).toBeCloseTo(rest.chrome, 0);
    // The words of the selected row stand in line with all the others
    expect(selected.left).toBeCloseTo(rest.left, 0);

    await row(page, '/ipv6-ula-generator').hover();
    await expect.poll(async () => Math.abs((await look(page, '/ipv6-ula-generator')).lightness - rest.lightness)).toBeGreaterThanOrEqual(11);
    await expect.poll(async () => (await look(page, '/ipv6-ula-generator')).contrast).toBeGreaterThanOrEqual(4.5);
    expect((await look(page, '/ipv6-ula-generator')).left).toBeCloseTo(rest.left, 0);

    await row(page, '/cve-lookup').hover();
    await expect.poll(async () => Math.abs((await look(page, '/cve-lookup')).lightness - selected.lightness)).toBeGreaterThanOrEqual(3);
    await expect.poll(async () => (await look(page, '/cve-lookup')).contrast).toBeGreaterThanOrEqual(4.5);
  });
}

test('rows one below the other each have another cut', async ({ page }) => {
  await page.goto('/');
  const rows = page.locator('.n-layout-sider .n-menu-item-content');
  await rows.first().waitFor();
  const cuts = await rows.evaluateAll(all => all.slice(0, 12).map(element => getComputedStyle(element, '::before').clipPath));
  for (let i = 1; i < 8; i++) {
    expect(cuts[i]).not.toBe(cuts[i - 1]);
  }
});

test('there is room below the logo and above every category, more than between a category and its own tools', async ({ page }) => {
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/about');
    await page.locator('h1').first().waitFor();
    if (width < 766) {
      await page.locator('.menu-button').click();
    }
    await expect(page.locator('#kt-sider .cat-header').first()).toBeVisible();
    await page.waitForTimeout(500);
    const { rooms, own } = await page.evaluate(() => {
      const box = (element: Element) => element.getBoundingClientRect();
      const blocks = [...document.querySelectorAll('#kt-sider .cat-block')];
      const heads = blocks.map(block => box(block.querySelector('.cat-header')!));
      const ends = [box(document.querySelector('.sider-logo')!).bottom, ...blocks.map(block => box(block).bottom)];
      const tools = blocks.map((block, i) => {
        const tool = block.querySelector('.n-menu-item');
        return tool && box(tool).height ? box(tool).top - heads[i].bottom : 0;
      }).filter(Boolean);
      return { rooms: heads.map((head, i) => Math.round((head.top - ends[i]) * 100) / 100), own: tools };
    });
    const above = width < 766 ? 14 : 13;
    expect(rooms, `${width}`).toEqual([5, ...rooms.slice(1).map(() => above)]);
    // Windows and Network are open
    expect(own.map(Math.round), `${width}`).toEqual([2, 2]);
  }
});

// GitHub Pages opens every tool's page with a slash at the end of its address
test('a page whose address ends with a slash has its row marked and its title in the page\'s language', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('locale', 'de'));
  await page.goto('/windows-event-lookup/');
  await expect(row(page, '/windows-event-lookup')).toHaveClass(/--selected/);
  await expect(page.locator('.tool-title-compact')).toHaveText('Windows-Ereignissuche');
});
