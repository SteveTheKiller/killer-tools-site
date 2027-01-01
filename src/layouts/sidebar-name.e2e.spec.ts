import { expect, test } from '@playwright/test';

for (const [name, width, locale] of [['desktop', 1280, 'en'], ['desktop, right to left', 1280, 'ar'], ['drawer', 375, 'en'], ['drawer, right to left', 360, 'he'], ['drawer on the smallest phone', 320, 'en']] as const) {
  test(`the icon and the name in two lines are one logo, ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(locale => localStorage.setItem('locale', locale), locale);
    await page.goto('/about');
    await page.locator('h1').first().waitFor();
    if (width < 766) {
      await page.locator('.menu-button').click();
    }
    await expect(page.locator('.sider-logo .wm')).toBeVisible();
    await page.waitForTimeout(500);

    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    const [picture, logo, sidebar] = [await box('.sider-logo .wm'), await box('.sider-logo'), await box('#kt-sider')];
    const [wide, logoHigh] = width < 766 ? [203, 87] : [216, 92];
    expect(picture.width).toBeCloseTo(wide, 0);
    expect(logo.height).toBeCloseTo(logoHigh, 0);
    // Whole in its box and in the sidebar, and clear of the arrow
    expect(picture.y + picture.height).toBeLessThanOrEqual(logo.y + logo.height + 0.5);
    expect(picture.x).toBeGreaterThanOrEqual(sidebar.x + 3);
    expect(picture.x + picture.width).toBeLessThanOrEqual(sidebar.x + sidebar.width - 3);
    const arrow = await box(width < 766 ? '.sider-collapse' : '.menu-button');
    const apart = arrow.x >= picture.x + picture.width || arrow.x + arrow.width <= picture.x || arrow.y + arrow.height <= picture.y;
    // The first line of the name ends well before the second, and the arrow of the desktop's sidebar is beside that one
    expect(apart || arrow.x >= picture.x + picture.width * 0.8).toBe(true);
    await expect(page.locator('.sider-logo [role="img"][aria-label="KillerTools"] svg')).toHaveCount(1);
  });
}

test('the logo has the colors of the theme from the first moment, and changes them with it', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('kt-theme', 'greed');
    const seen: string[] = [];
    Object.assign(window, { seen });
    const look = () => {
      const paint = document.querySelector('.sider-logo .wm [fill*="--kt-ink-red"], .sider-logo .wm [style*="--kt-ink-red"]');
      const color = paint && getComputedStyle(paint).fill;
      if (color && seen[seen.length - 1] !== color) {
        seen.push(color);
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await page.goto('/about');
  await page.locator('.sider-logo .wm').waitFor();
  await expect(page.locator('html')).toHaveAttribute('data-kt-theme', 'bruised');
  await page.locator('.acc-trigger').click();
  await page.locator('.acc-popup .acc').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-kt-accent', 'red');
  await expect.poll(() => page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual(['rgb(27, 147, 74)', 'rgb(232, 72, 90)']);
});
