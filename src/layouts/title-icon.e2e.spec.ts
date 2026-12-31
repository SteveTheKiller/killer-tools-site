import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

async function header(page: Page, path: string, { lang = 'en', width = 1280 } = {}) {
  await page.setViewportSize({ width, height: 800 });
  await page.addInitScript(lang => localStorage.setItem('locale', lang), lang);
  await page.route('**/killer-scripts/main/descriptions.json', route => route.fulfill({ json: { 'BEAM.ps1': { name: 'Beam', description: 'A script.' } } }));
  await page.goto(path);
  await page.locator('.tool-header-icon').waitFor();
  if (path === '/killer-scripts') {
    // Its box in the header comes with the scripts
    await page.locator('.tool-header-extra > *').waitFor({ state: 'attached' });
  }
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() => {
    const box = (selector: string) => {
      const element = document.querySelector(selector);
      if (!element?.checkVisibility()) {
        return undefined;
      }
      const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
      return { left, right, top, bottom, width, height, middle: (top + bottom) / 2 };
    };
    const byline = document.querySelector('.tool-desc-compact')!;
    const bar = document.querySelector('.tool-header-compact')!;
    return {
      icon: box('.tool-header-icon')!,
      title: box('.tool-title-compact')!,
      byline: box('.tool-desc-compact')!,
      bylineRows: Math.round(byline.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(byline).lineHeight)),
      extra: box('.tool-header-extra > *'),
      right: box('.tool-header-compact-right')!,
      bar: box('.tool-header-compact')!,
      overflows: bar.scrollWidth > bar.clientWidth,
    };
  });
}

for (const path of ['/cve-lookup', '/killer-scripts', '/killer-modules', '/domain-lookup', '/uuid-generator']) {
  test(`the icon beside the title is nearly as tall as title and byline together, and in their middle, ${path}`, async ({ page }) => {
    const { icon, title, byline, bylineRows, overflows } = await header(page, path);
    expect(bylineRows).toBe(1);
    expect([icon.width, icon.height]).toEqual([48, 48]);
    expect(Math.abs(icon.middle - (title.top + byline.bottom) / 2)).toBeLessThanOrEqual(1);
    // The stroke behind the title starts up to 20 pixels before it
    expect(title.left - icon.right).toBeGreaterThanOrEqual(16);
    expect(title.left - icon.right).toBeLessThanOrEqual(22);
    expect(overflows).toBe(false);
  });
}

test('where the byline has more rows, the icon stays at the top with the title', async ({ page }) => {
  const { icon, title, bylineRows } = await header(page, '/domain-lookup', { width: 800 });
  expect(bylineRows).toBeGreaterThan(1);
  expect([icon.width, icon.height]).toEqual([48, 48]);
  expect(icon.top - title.top).toBeGreaterThanOrEqual(0);
  expect(icon.top - title.top).toBeLessThanOrEqual(4);
});

for (const lang of ['en', 'de']) {
  test(`on a phone the icon is a little smaller, and short titles keep to one row, ${lang}`, async ({ page }) => {
    // Markdown to HTML fits by less than 6 pixels
    for (const path of ['/cve-lookup', '/killer-scripts', '/domain-lookup', '/markdown-to-html']) {
      const { icon, title, overflows } = await header(page, path, { lang, width: 390 });
      expect([icon.width, icon.height]).toEqual([40, 40]);
      expect(Math.abs(icon.top - title.top)).toBeLessThanOrEqual(2);
      expect(title.height).toBeLessThan(45);
      expect(overflows).toBe(false);
    }
  });
}

for (const lang of ['de', 'ru', 'ar']) {
  test(`nothing is cut off, and the scripts page keeps its box and its GitHub button, ${lang}`, async ({ page }) => {
    for (const width of [1280, 1100, 800]) {
      const { icon, title, byline, extra, right, bar, overflows } = await header(page, '/killer-scripts', { lang, width });
      expect(overflows).toBe(false);
      expect(!!extra).toBe(width > 1020);
      const boxes = [icon, title, byline, right, ...(extra ? [extra] : [])];
      for (const box of boxes) {
        expect(box.left).toBeGreaterThanOrEqual(bar.left);
        expect(box.right).toBeLessThanOrEqual(bar.right);
      }
      const apart = (one: typeof icon, two: typeof icon) => one.right <= two.left || two.right <= one.left;
      expect([apart(icon, title), apart(icon, byline), apart(byline, right), !extra || (apart(byline, extra) && apart(extra, right))]).toEqual([true, true, true, true]);
    }
  });
}
