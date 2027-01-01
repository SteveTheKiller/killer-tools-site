import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

// Mourning's bars and menus are light with dark words while its page is dark, and only in lavender they are dark too
async function open(page: Page, color: string, saved: Record<string, string> = {}) {
  await page.addInitScript((saved) => {
    for (const [name, value] of Object.entries(saved)) {
      localStorage.setItem(name, value);
    }
  }, { 'kt-theme': 'mourning', 'kt-mo-accent': color, ...saved });
  await page.goto('/hash-text');
  await page.locator('.tool-title-compact').waitFor();
}

/** How light something's color is, from 0 to 1. */
function light(page: Page, selector: string, property: 'color' | 'backgroundColor') {
  return page.locator(selector).first().evaluate((element, property) => {
    const canvas = document.createElement('canvas').getContext('2d')!;
    canvas.fillStyle = getComputedStyle(element)[property];
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b] = canvas.getImageData(0, 0, 1, 1).data;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }, property);
}
const icon = (page: Page, selector: string) => page.locator(`${selector} img.kt-icon`).first().evaluate(image => decodeURIComponent((image as HTMLImageElement).src).includes('#ffffff'));

for (const [color, isLight] of [['red', true], ['purple', false]] as const) {
  test(`the bars and menus of Mourning in ${color} are ${isLight ? 'light' : 'dark'}, and the page is dark`, async ({ page }) => {
    await open(page, color);
    const words = async (selector: string) => (await light(page, selector, 'color')) < 0.3;
    for (const selector of ['#kt-sider .n-menu-item-content-header', '.palette-btn', '.kt-statusbar']) {
      expect(await words(selector), selector).toBe(isLight);
    }
    expect(await light(page, '.kt-card, .kt-terminal', 'backgroundColor')).toBeLessThan(0.35);
    expect(await words('.tool-desc-compact')).toBe(false);
    expect(await icon(page, '#kt-sider')).toBe(isLight);
    expect(await icon(page, '.n-layout.content')).toBe(false);

    await page.locator('.kt-select-field').first().click();
    expect((await light(page, '.kt-list', 'backgroundColor')) > 0.5).toBe(isLight);
    expect(await words('.kt-list-row:not([aria-selected="true"])')).toBe(isLight);
    await page.keyboard.press('Escape');

    await page.locator('.palette-btn').click();
    await page.locator('.palette-card input').fill('hash');
    expect(await words('.palette-card input')).toBe(isLight);
    expect((await light(page, '.palette-card', 'backgroundColor')) > 0.5).toBe(isLight);
  });
}

for (const color of ['purple', 'green']) {
  test(`every app logo of Mourning in ${color} has the bright border, on the page and on the bars`, async ({ page }) => {
    await open(page, color);
    await page.locator('.palette-btn').click();
    await page.locator('.palette-card input').fill('killer');
    await page.locator('.palette-card .cp-option img:visible').first().waitFor();
    for (const path of ['', '/', '/about', '/setup', '/mcp']) {
      if (path) {
        await page.goto(path);
        await page.locator('.n-layout.content img[src*="-whole-"]:visible').first().waitFor();
      }
      const logos = await page.locator('img[src*="-whole-"]:visible').evaluateAll(images => images.map(image => image.getAttribute('src')!));
      expect(logos.length, path).toBeGreaterThan(1);
      expect(logos.filter(src => !src.includes('-whole-light')), path).toEqual([]);
    }
  });
}

test('Film Grain off takes the grain from the light bars as well', async ({ page }) => {
  await open(page, 'red', { 'kt-grain': 'false' });
  for (const selector of ['#kt-sider', '.kt-titlebar-shell', '.n-layout.content-col', '.n-layout.content']) {
    expect(await page.locator(selector).evaluate(element => getComputedStyle(element).backgroundImage), selector).not.toContain('url(');
  }
});
