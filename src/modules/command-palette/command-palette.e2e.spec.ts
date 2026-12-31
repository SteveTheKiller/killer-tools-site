import { expect, test } from '@playwright/test';

async function open(page: import('@playwright/test').Page, theme: string, locale = 'en') {
  await page.addInitScript(([theme, locale]) => {
    localStorage.setItem('kt-theme', theme);
    localStorage.setItem('locale', locale);
  }, [theme, locale]);
  await page.goto('/about');
  await page.locator('h1').first().waitFor();
  await page.locator('.palette-root button').first().click();
  await page.locator('.palette-card input').waitFor();
}

for (const theme of ['dark', 'light', 'trashpolka']) {
  test(`the search is a solid cut card, and the picked result has the selection's gradient, ${theme}`, async ({ page }) => {
    await open(page, theme);
    await page.keyboard.type('dns');
    await page.keyboard.press('ArrowDown');
    const picked = page.locator('.cp-option[aria-selected="true"]');
    await expect(picked).toHaveCount(1);
    await expect.poll(() => picked.evaluate(e => getComputedStyle(e).backgroundImage)).toContain('gradient');
    const card = await page.locator('.palette-card').evaluate(e => ({ color: getComputedStyle(e).backgroundColor, border: getComputedStyle(e).borderTopWidth, cut: getComputedStyle(e).clipPath }));
    expect(card.color).toMatch(/^(rgb\(|color\((?!.*\/))/);
    expect(card.border).toBe('0px');
    expect(card.cut).toContain('polygon');
    if (theme === 'trashpolka') {
      await expect.poll(() => page.locator('.palette-card').evaluate(e => getComputedStyle(e).backgroundImage), { timeout: 15_000 }).toContain('tp-chrome-red.avif');
    }
  });
}

test('the search says when nothing was found, and its X clears the words', async ({ page }) => {
  await open(page, 'dark');
  await expect(page.locator('.palette-none')).toHaveCount(0);
  await page.keyboard.type('qqqzzz');
  await expect(page.locator('.palette-none')).toHaveText('No results found');
  const x = page.locator('.palette-card .kt-cut-close');
  await page.mouse.move(5, 5);
  expect(await x.evaluate(e => getComputedStyle(e).color)).toBe('rgb(255, 102, 102)');
  await x.hover();
  await expect.poll(() => x.evaluate(e => [getComputedStyle(e).color, getComputedStyle(e, '::before').backgroundColor])).toEqual(['rgb(255, 255, 255)', 'rgb(196, 43, 28)']);
  await x.click();
  await expect(page.locator('.palette-card input')).toHaveValue('');
  await expect(page.locator('.palette-card input')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.palette-card')).toHaveCount(0);
});

test('the keyboard reaches every result in a low window, and Enter opens it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 420 });
  await open(page, 'dark');
  await page.keyboard.type('killer');
  const many = await page.locator('.cp-option').count();
  expect(many).toBeGreaterThan(5);
  for (let i = 0; i < many; i++) {
    await page.keyboard.press('ArrowDown');
  }
  const last = page.locator('.cp-option').last();
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await expect(last).toBeInViewport({ ratio: 0.95 });
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('.cp-option[aria-selected="true"]')).toHaveText(/About/);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/setup$/);
});

test('the search fits a small phone and has no keys there', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, 'light', 'ar');
  await page.locator('.palette-card input').fill('killer');
  const card = (await page.locator('.palette-card').boundingBox())!;
  expect(card.x).toBeGreaterThanOrEqual(0);
  expect(card.x + card.width).toBeLessThanOrEqual(320);
  expect(card.y + card.height).toBeLessThanOrEqual(640);
  await expect(page.locator('.palette-keys')).toBeHidden();
});
