import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

/** The pieces in view of a list or the bar: their shape, their box, and that of the button around them. */
function pieces(page: Page, selector: string) {
  return page.locator(selector).evaluateAll(all => all.filter(one => (one as HTMLElement).offsetWidth).map((one) => {
    const face = one.classList.contains('kt-quad') ? one : one.querySelector('.kt-quad') ?? one;
    const { left, top, width, height } = face.getBoundingClientRect();
    const button = one.getBoundingClientRect();
    return { shape: getComputedStyle(face).getPropertyValue('--quad').replace(/\s/g, ''), left, top, width, height, right: button.right, start: button.left, bottom: button.bottom, wide: button.width, high: button.height };
  }));
}

for (const [width, lang] of [[1280, 'en'], [1280, 'ar'], [600, 'de'], [375, 'en'], [320, 'ar']] as const) {
  test(`the bar's buttons and the lists they open are cut pieces, and no neighbors have the same shape, ${width} px, ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(lang => localStorage.setItem('locale', lang), lang);
    await page.goto('/speed-test');
    await page.locator('.tool-title-compact').waitFor();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);

    const bar = await pieces(page, '.chrome-pickers > .kt-quad-button, .navbar-buttons :is(.kt-quad-button, .kt-cut-quad)');
    expect(bar.length).toBe(width > 520 ? 5 : 4);
    expect(new Set(bar.map(one => one.shape)).size).toBe(bar.length);

    for (const [button, list, count] of [['.acc-trigger', '.acc-popup .acc', 8], ['.sm-theme-trigger', '.tgrp .swatch', 11], ['.locale-selector', '.locale-menu .kt-quad', 30]] as const) {
      await page.locator(button).click();
      await expect(page.locator(list)).toHaveCount(count);
      // The menu has stopped moving
      await page.waitForTimeout(350);
      const all = await pieces(page, list);
      for (const one of all) {
        expect(one.start, list).toBeGreaterThanOrEqual(0);
        expect(one.right, list).toBeLessThanOrEqual(width);
        expect(one.shape).toContain('polygon(');
        for (const other of all) {
          const across = Math.abs(one.left - other.left);
          const down = Math.abs(one.top - other.top);
          // The next one sideways, or above and below
          if (one !== other && ((down < 4 && across < one.wide * 1.5) || (across < one.width && down < one.high * 1.5))) {
            expect(one.shape, list).not.toBe(other.shape);
          }
        }
        // Room for a finger
        if (width < 766 && button !== '.locale-selector') {
          expect(one.high, list).toBeGreaterThanOrEqual(40);
        }
      }
      if (button !== '.locale-selector') {
        await page.locator(button).click();
      }
    }
    // No name in the language list is cut off or touches its flag
    expect(await page.locator('.locale-menu .n-dropdown-option').evaluateAll(rows => rows.filter((row) => {
      const name = document.createRange();
      name.selectNodeContents(row.querySelector('.locale-menu-name > span')!);
      const [words, flag] = [name.getBoundingClientRect(), row.querySelector('.kt-quad')!.getBoundingClientRect()];
      const box = row.getBoundingClientRect();
      const code = row.querySelector('.locale-code')!.getBoundingClientRect();
      const ends = [words, ...(code.width ? [code] : [])];
      return Math.max(words.left - flag.right, flag.left - words.right) < 4 || ends.some(end => end.left < box.left || end.right > box.right) || box.left < 0 || box.right > innerWidth;
    }).map(row => row.textContent))).toEqual([]);
  });
}

test('a piece has a button\'s light and dark edge and no frame until it is picked, rises under the pointer and is flat while pressed', async ({ page }) => {
  await page.goto('/speed-test');
  await page.locator('.tool-title-compact').waitFor();
  const look = (selector: string) => page.locator(selector).first().evaluate((one) => {
    const edges = getComputedStyle(one, '::after');
    return { frame: getComputedStyle(one).backgroundColor, edges: edges.content === 'none' ? '' : edges.backgroundImage, up: getComputedStyle(one).translate };
  });
  const [light, dark] = ['rgba(255, 255, 255, 0.38)', 'rgba(0, 0, 0, 0.55)'];

  for (const trigger of ['.acc-trigger', '.sm-theme-trigger', '.locale-selector']) {
    const rest = await look(`${trigger} .kt-quad`);
    expect(rest.frame, trigger).toBe('rgba(0, 0, 0, 0)');
    expect(rest.edges, trigger).toContain(light);
    expect(rest.edges, trigger).toContain(dark);
    await page.locator(trigger).hover();
    await expect.poll(async () => (await look(`${trigger} .kt-quad`)).up).toBe('0px -1px');
    await page.mouse.down();
    await expect.poll(async () => (await look(`${trigger} .kt-quad`)).up).not.toBe('0px -1px');
    expect((await look(`${trigger} .kt-quad`)).edges, trigger).toBe('');
    // Let go somewhere else, so nothing opens
    await page.mouse.move(5, 600);
    await page.mouse.up();
  }
});

test('a piece keeps its shape under the pointer and when it is picked, and the picked one has a frame in the accent', async ({ page }) => {
  await page.goto('/speed-test');
  await page.locator('.tool-title-compact').waitFor();
  const edge = (selector: string) => page.locator(selector).first().evaluate((one) => {
    const accent = Object.assign(document.body.appendChild(document.createElement('i')), { style: 'color: var(--kt-accent)' });
    const same = getComputedStyle(one, '::before').backgroundColor === getComputedStyle(accent).color;
    accent.remove();
    return same;
  });
  await page.locator('.sm-theme-trigger').click();
  const before = (await pieces(page, '.tgrp .swatch')).map(one => one.shape);
  await page.locator('.tgrp .swatch').nth(3).hover();
  await page.waitForTimeout(200);
  expect((await pieces(page, '.tgrp .swatch')).map(one => one.shape)).toEqual(before);
  await page.locator('.tgrp .swatch').nth(3).click();
  await page.locator('.sm-theme-trigger').click();
  await page.mouse.move(5, 600);
  expect((await pieces(page, '.tgrp .swatch')).map(one => one.shape)).toEqual(before);
  expect(await edge('.tgrp .swatch[aria-pressed="true"] .kt-quad')).toBe(true);
  expect(await edge('.tgrp .swatch[aria-pressed="false"] .kt-quad')).toBe(false);
});
