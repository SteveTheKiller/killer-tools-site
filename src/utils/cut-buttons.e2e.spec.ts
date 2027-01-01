import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// The pages that only send you to an app's own site
const APPS = /^(?:killer-(?:pdf|notes|scan|shell|bench|shot)|killendar)$/;

// Every tool's page. A button that keeps some old paint, or a box that cuts a piece off, shows up here.
const PATHS = readdirSync('src/tools', { withFileTypes: true })
  .filter(entry => entry.isDirectory() && !APPS.test(entry.name))
  .flatMap((entry) => {
    try {
      return readFileSync(`src/tools/${entry.name}/index.ts`, 'utf8').match(/path: '([^']+)'/)?.[1] ?? [];
    }
    catch {
      return [];
    }
  });
const GROUPS = 6;

test('only a button that can not be clicked has grain', async ({ page }) => {
  await page.goto('/base64-file-converter');
  // The button itself, because it is not disabled any more in the second picture
  const button = (await page.waitForSelector('.n-layout.content button.kt-cut-main:disabled'))!;
  await page.waitForLoadState('networkidle');
  // How far the tones of the bare paper at the button's left end are from each other
  const spread = async () => {
    const { x, y, height } = (await button.boundingBox())!;
    const picture = (await page.screenshot({ clip: { x: x + 3, y: y + 5, width: 6, height: height - 10 } })).toString('base64');
    return page.evaluate(async (picture) => {
      const image = new Image();
      image.src = `data:image/png;base64,${picture}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      let steps = 0;
      // From one pixel to the next, so a gradient counts for nothing
      for (let i = 4; i < data.length; i += 4) {
        steps += Math.abs(data[i] - data[i - 4]);
      }
      return steps / (data.length / 4);
    }, picture);
  };
  const off = await spread();
  await button.evaluate(element => element.removeAttribute('disabled'));
  const on = await spread();
  expect(off).toBeGreaterThan(on + 1);
  expect(on).toBeLessThan(1);
});

for (const accent of ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'magenta']) {
  test(`a main button of Trash Polka is solid in ${accent}, without an outline, and changes under the pointer`, async ({ page }) => {
    await page.addInitScript((accent) => {
      localStorage.setItem('kt-theme', 'trashpolka');
      localStorage.setItem('kt-tp-accent', accent);
    }, accent);
    await page.goto('/password-generator');
    const button = page.locator('.n-layout.content .kt-cut-main:not(:disabled)').first();
    await button.waitFor();
    const look = () => button.evaluate((element) => {
      const row = Object.assign(document.body.appendChild(document.createElement('i')), { style: 'background: var(--kt-selection); color: var(--kt-selection-text)' });
      const { backgroundImage: selection, color: words } = getComputedStyle(row);
      row.remove();
      return { face: getComputedStyle(element, '::before').backgroundImage, ink: getComputedStyle(element).color, ring: getComputedStyle(element, '::after').clipPath.includes('evenodd'), selection, words };
    });
    const rest = await look();
    expect(rest).toMatchObject({ face: rest.selection, ink: rest.words, ring: false });
    await button.hover();
    await expect.poll(async () => (await look()).face).not.toBe(rest.face);
    // The gray ones stay see-through inside their outline
    expect(await page.locator('.n-layout.content .kt-cut-gray').first().evaluate(element => getComputedStyle(element, '::after').clipPath)).toContain('evenodd');
  });
}

for (const theme of ['dark', 'light']) {
  for (let group = 0; group < GROUPS; group++) {
    test(`every button and field is one clean piece of paper in ${theme}, part ${group + 1} of ${GROUPS}`, async ({ page }) => {
      test.setTimeout(240_000);
      expect(PATHS.length).toBeGreaterThan(70);
      await page.addInitScript(theme => localStorage.setItem('kt-theme', theme), theme);
      const wrong: string[] = [];
      for (const path of PATHS.filter((_, i) => i % GROUPS === group)) {
        await page.goto(path, { waitUntil: 'domcontentloaded' });
        // A folder that is no longer a tool gives the page for wrong addresses
        await page.locator('.tool-title-compact, h1, .not-found').first().waitFor({ timeout: 15_000 });
        await page.waitForTimeout(500);
        wrong.push(...await page.evaluate((path) => {
          const found: string[] = [];
          for (const button of document.querySelectorAll<HTMLElement>('.n-layout.content .kt-cut')) {
            if (!button.offsetWidth) {
              continue;
            }
            const name = `${path} .${button.className.split(' ')[0]} "${button.textContent?.trim().slice(0, 20)}"`;
            const style = getComputedStyle(button);
            const paint = {
              background: style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.backgroundImage !== 'none',
              border: Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderRightWidth) > 0,
              radius: style.borderTopLeftRadius !== '0px',
              shadow: style.boxShadow !== 'none' || style.filter !== 'none' || style.textShadow !== 'none',
            };
            found.push(...Object.entries(paint).filter(([, on]) => on).map(([part]) => `${name}: ${part}`));
            if (button.matches('.kt-cut-inside')) {
              continue;
            }
            // The slants reach up to 2px past the button
            const box = button.getBoundingClientRect();
            for (let parent = button.parentElement; parent && !parent.matches('.n-layout-scroll-container'); parent = parent.parentElement) {
              if (/hidden|clip/.test(getComputedStyle(parent).overflow)) {
                const edge = parent.getBoundingClientRect();
                if (box.left - edge.left < 1.5 || edge.right - box.right < 1.5 || box.top - edge.top < 1.5 || edge.bottom - box.bottom < 1.5) {
                  found.push(`${name}: cut off by .${parent.className.toString().split(' ')[0]}`);
                }
                break;
              }
            }
          }
          // A field in a field, a box behind the text in one, and corners rounder than the site's
          for (const inner of document.querySelectorAll<HTMLElement>('.n-layout.content .kt-field :is(input, textarea, .kt-field)')) {
            const style = getComputedStyle(inner);
            if (inner.offsetWidth && (inner.matches('.kt-field') || style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.borderTopWidth !== '0px')) {
              found.push(`${path} .${inner.className.split(' ')[0]}: a box inside a field`);
            }
          }
          for (const box of document.querySelectorAll<HTMLElement>('.n-layout.content :not(svg *)')) {
            const corner = getComputedStyle(box).borderTopLeftRadius;
            if (box.offsetWidth && !corner.includes('%') && Number.parseFloat(corner) > 0 && !box.matches('[class*="n-color-picker-handle"]')) {
              found.push(`${path} .${box.className.toString().split(' ')[0]}: corner of ${corner}`);
            }
          }
          return [...new Set(found)];
        }, path));
      }
      expect(wrong).toEqual([]);
    });
  }
}
