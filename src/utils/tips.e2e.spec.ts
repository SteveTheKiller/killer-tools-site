import { expect, test } from '@playwright/test';

test('a tooltip shows on hover and with the keyboard, and Escape or leaving takes it away', async ({ page }) => {
  await page.goto('/speed-test');
  const tip = page.locator('.kt-tip');
  const button = page.locator('.sm-theme-trigger');
  await page.locator('.tool-title-compact').waitFor();
  await expect(tip).toBeHidden();
  await button.hover();
  await expect(tip).toHaveText('Theme');
  await page.mouse.move(600, 500);
  await expect(tip).toBeHidden();
  for (let i = 0; i < 30 && await tip.isHidden(); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(tip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tip).toBeHidden();
});

test('a button has no tooltip while its menu is open, which would cover half of it', async ({ page }) => {
  await page.goto('/speed-test');
  await page.locator('.tool-title-compact').waitFor();
  const button = page.locator('.sm-theme-trigger');
  await button.hover();
  await expect(page.locator('.kt-tip')).toHaveText('Theme');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.kt-tip')).toBeHidden();
});

test('a copy button\'s tooltip says so at once when it has copied', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  }
  await page.goto('/http-status-codes');
  const copy = page.locator('.lookup-code button').nth(1);
  await copy.hover();
  await expect(page.locator('.kt-tip')).toHaveText('Click to copy status code');
  await copy.click();
  await expect(page.locator('.kt-tip')).toHaveText(/^Copied/);
  await expect(page.locator('.kt-tip')).toBeVisible();
});

for (const [lang, width] of [['en', 1280], ['de', 900], ['ar', 1280], ['th', 1280]] as const) {
  test(`every tooltip in the bar and in the sidebar lies inside the window, beside its button, ${lang} at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(lang => localStorage.setItem('locale', lang), lang);
    await page.goto('/speed-test');
    await page.locator('.tool-title-compact').waitFor();
    const owners = page.locator('.kt-titlebar-shell [data-tip]:visible');
    expect(await owners.count()).toBeGreaterThan(4);
    for (let i = 0; i < await owners.count(); i++) {
      await owners.nth(i).hover();
      const [tip, owner] = await page.evaluate(i => [document.querySelector('.kt-tip')!, [...document.querySelectorAll<HTMLElement>('.kt-titlebar-shell [data-tip]')].filter(e => e.offsetWidth)[i]].map((e) => {
        const { left, right, top, bottom } = e.getBoundingClientRect();
        return { left, right, top, bottom };
      }), i);
      expect(tip.right).toBeGreaterThan(tip.left);
      expect(tip.left).toBeGreaterThanOrEqual(0);
      expect(tip.right).toBeLessThanOrEqual(width);
      expect(tip.top >= owner.bottom || tip.bottom <= owner.top, `tooltip ${i} lies over its button`).toBe(true);
    }
  });
}
