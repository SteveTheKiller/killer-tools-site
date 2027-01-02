import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

async function open(page: Page, width: number, lang = 'en') {
  await page.setViewportSize({ width, height: 900 });
  await page.addInitScript(lang => Object.entries({ 'kt-theme': 'exposure', 'locale': lang }).forEach(([key, value]) => localStorage.setItem(key, value)), lang);
  await page.goto('/speed-test');
  await page.locator('.tool-title-compact').waitFor();
  await expect(page.locator('html')).toHaveAttribute('data-kt-theme', 'exposure');
}

/** The pieces of the film in a bar, and how many of them touch a word, a picture or a button. */
function film(page: Page, bar: string) {
  return page.locator(bar).evaluate((bar) => {
    const boxes: DOMRect[] = [...bar.querySelectorAll('img, svg:not(.kt-film), button')].map(one => one.getBoundingClientRect());
    const walker = document.createTreeWalker(bar, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const words = walker.currentNode;
      if (words.textContent?.trim() && !words.parentElement?.closest('.kt-film')) {
        const range = document.createRange();
        range.selectNodeContents(words);
        boxes.push(...range.getClientRects());
      }
    }
    const pieces = [...bar.querySelectorAll('.kt-film [data-piece]')].map(one => one.getBoundingClientRect());
    return {
      count: pieces.length,
      touching: pieces.filter(a => boxes.some(b => b.width && b.height && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)).length,
    };
  });
}

test('exposure has all of its film pictures', async ({ page }) => {
  await open(page, 1280);
  for (const surface of ['page', 'chrome', 'crack']) {
    await expect.poll(() => page.locator('html').evaluate((html, surface) => html.style.getPropertyValue(`--kt-ex-${surface}`), surface)).toContain('/brand/ex-');
  }
});

for (const [width, lang] of [[1255, 'en'], [1600, 'de'], [1600, 'ar']] as const) {
  test(`the edge print and the film holes stay clear of everything that is read or clicked, ${width} px, ${lang}`, async ({ page }) => {
    await open(page, width, lang);
    for (const bar of ['.kt-titlebar-shell', '.kt-statusbar', '#kt-sider']) {
      await expect.poll(async () => (await film(page, bar)).count, bar).toBeGreaterThan(0);
      if (bar !== '#kt-sider') {
        await expect(page.locator(`${bar} .kt-film [data-piece]`).first()).toHaveText('KILLER 400');
      }
      await expect.poll(async () => (await film(page, bar)).touching, bar).toBe(0);
    }
    // Also after the list has moved
    await page.locator('#kt-sider .n-scrollbar-container').first().evaluate(list => list.scrollBy(0, 77));
    await expect.poll(async () => (await film(page, '#kt-sider')).touching).toBe(0);
  });
}

test('a phone\'s bar has no print, and another theme has no film at all', async ({ page }) => {
  await open(page, 390);
  expect((await film(page, '.kt-titlebar-shell')).count).toBe(0);
  await page.locator('.sm-theme-trigger').click();
  await page.locator('.tgrp .swatch').first().click();
  await expect(page.locator('html')).not.toHaveAttribute('data-kt-theme', 'exposure');
  await expect(page.locator('.kt-film')).toHaveCount(0);
});
