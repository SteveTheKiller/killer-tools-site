import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

const SOFT = 'rgba(255, 255, 255, 0.25)';
const DARK = 'rgba(0, 0, 0, 0.55)';

async function open(page: Page, path: string, { theme = 'dark', lang = 'en', width = 1280 } = {}) {
  await page.setViewportSize({ width, height: 800 });
  await page.addInitScript(([theme, lang]) => {
    localStorage.setItem('kt-theme', theme);
    localStorage.setItem('locale', lang);
  }, [theme, lang]);
  await page.goto(path);
  await page.locator('.n-layout.content').waitFor();
}

/** The colors of the four sides of the pane, or of what lies over it. */
function pane(page: Page, selector = '.n-layout.content') {
  return page.locator(selector).evaluate((element) => {
    const style = getComputedStyle(element);
    return [style.borderTopColor, style.borderRightColor, style.borderBottomColor, style.borderLeftColor];
  });
}

for (const { theme, lang } of [{ theme: 'dark', lang: 'en' }, { theme: 'light', lang: 'en' }, { theme: 'trashpolka', lang: 'ar' }]) {
  test(`menus, lists, tooltips and the search window have the pane's edges, ${theme}, ${lang}`, async ({ page }) => {
    await open(page, '/hash-text', { theme, lang });
    const edges = await pane(page);
    expect(new Set(edges).size).toBe(2);
    const sides = async (selector: string) => {
      await page.locator(selector).waitFor();
      expect(await pane(page, selector), selector).toEqual(edges);
      expect(await page.locator(selector).evaluate(element => getComputedStyle(element).borderWidth), selector).toBe('1px');
    };

    await page.locator('.kt-select-field').first().click();
    await sides('.kt-select-list');
    await page.keyboard.press('Escape');

    await page.locator('.acc-trigger').hover();
    await sides('.kt-tip');

    for (const [button, menu] of [['.acc-trigger', '.acc-popup'], ['.sm-theme-trigger', '.tgrp-open'], ['.locale-selector', '.locale-menu']]) {
      await page.locator(button).click();
      await sides(menu);
      await page.keyboard.press('Escape');
    }

    await page.keyboard.press('Control+k');
    await page.locator('.palette-card').waitFor();
    // It is cut from paper, so its edges are drawn along its shape
    const [light, dark] = [edges[0], edges[1]];
    expect(await page.locator('.palette-modal').evaluate(element => getComputedStyle(element).filter)).toContain(`drop-shadow(${light} -1px -1px 0px) drop-shadow(${dark} 1px 1px 0px)`);
  });
}

for (const theme of ['black', 'dark', 'blood', 'greed', 'cyanotic', 'ectoplasm', 'decay', 'malaise', 'sepulchre', 'delirium', 'mourning', 'trashpolka']) {
  test(`the pane's light edge is soft, and the dark one and a button's stay as they are, ${theme}`, async ({ page }) => {
    await open(page, '/', { theme });
    expect(await pane(page)).toEqual([SOFT, DARK, DARK, SOFT]);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--kt-edges'))).toMatch(/rgba\(255, 255, 255, 0?\.38\)|#ffffff61/);
  });
}

test('Light keeps its edges', async ({ page }) => {
  await open(page, '/', { theme: 'light' });
  const [light, dark] = ['rgba(255, 255, 255, 0.7)', 'rgba(0, 0, 0, 0.4)'];
  expect(await pane(page)).toEqual([light, dark, dark, light]);
});

test('an open tab and its page have the pane\'s soft edge', async ({ page }) => {
  await open(page, '/qrcode-generator', { theme: 'black' });
  const edge = (selector: string) => page.locator(selector).first().evaluate(element => getComputedStyle(element, '::before').backgroundImage);
  for (const selector of ['.kt-tab[aria-selected="true"]', '.kt-tab-page']) {
    expect(await edge(selector)).toContain(SOFT);
    expect(await edge(selector)).not.toContain('0.38');
  }
});

for (const lang of ['en', 'ar']) {
  test(`on a phone the pane has no light line on the left, and it is as wide as before, ${lang}`, async ({ page }) => {
    for (const theme of ['dark', 'black']) {
      await open(page, '/', { theme, lang, width: 390 });
      expect((await pane(page)).slice(0, 3)).toEqual([SOFT, DARK, DARK]);
      expect(await page.locator('.n-layout.content').evaluate((element) => {
        const { borderWidth } = getComputedStyle(element);
        const inside = element.firstElementChild!.getBoundingClientRect();
        return { borderWidth, from: inside.left, to: inside.right };
      })).toEqual({ borderWidth: '1px 1px 1px 0px', from: 9, to: 381 });
    }
  });
}

test('on a desktop the line stays with the sidebar closed', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('isMenuCollapsed', 'true'));
  await open(page, '/');
  expect(await pane(page)).toEqual([SOFT, DARK, DARK, SOFT]);
});
