import { expect, test } from '@playwright/test';

for (const [width, locale, columns, rows] of [[1280, 'en', 3, 10], [1280, 'ar', 3, 10], [800, 'de', 3, 10], [600, 'de', 2, 15], [412, 'en', 2, 15], [360, 'he', 2, 15]] as const) {
  test(`the languages stand in ${columns} columns, each from the top down, ${width} px, ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(locale => localStorage.setItem('locale', locale), locale);
    await page.goto('/speed-test');
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await page.locator('.locale-selector').click();
    const options = page.locator('.locale-menu .n-dropdown-option');
    await expect(options).toHaveCount(30);
    await page.waitForTimeout(350);

    const boxes = await options.evaluateAll(all => all.map((e) => {
      const { left, right, top } = e.querySelector('.kt-quad')!.getBoundingClientRect();
      return { x: Math.round((left + right) / 2), top: Math.round(top) };
    }));
    const starts = [...new Set(boxes.map(({ x }) => x))];
    expect(starts).toHaveLength(columns);
    expect(starts).toEqual([...starts].sort((a, b) => (['ar', 'he'].includes(locale) ? b - a : a - b)));
    for (let column = 0; column < columns; column++) {
      const own = boxes.slice(column * rows, (column + 1) * rows);
      expect(new Set(own.map(({ x }) => x)).size).toBe(1);
      expect(own.map(({ top }) => top)).toEqual(own.map(({ top }) => top).sort((a, b) => a - b));
      expect(own[0].top).toBe(boxes[0].top);
    }
    await expect(options.first()).toContainText('English');
  });
}

test('the current language is a selected piece, and the names are in the menus\' face', async ({ page }) => {
  await page.goto('/speed-test');
  await page.locator('.locale-selector').click();
  const current = page.locator('.locale-menu [aria-current="true"]');
  await expect(current).toHaveCount(1);
  await expect(current).toHaveText(/^English\s*en-US$/);
  const look = await current.evaluate((e) => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.cssText = 'background: var(--kt-selection); color: var(--kt-selection-text)';
    const { backgroundImage, backgroundColor, color } = getComputedStyle(probe);
    const piece = getComputedStyle(e, '::before');
    const name = getComputedStyle(e.querySelector('.locale-menu-name')!);
    return {
      wanted: [backgroundImage, backgroundColor, color],
      got: [piece.backgroundImage, piece.backgroundColor, name.color],
      ring: getComputedStyle(e.querySelector('.kt-quad')!, '::before').content,
      face: name.fontFamily,
    };
  });
  expect(look.got).toEqual(look.wanted);
  expect(look.ring).toBe('none');
  expect(look.face).toMatch(/^"?KtKiller/);
  // It would stretch the Arabic and Hebrew names
  expect(look.face).not.toContain('Courier');
});
