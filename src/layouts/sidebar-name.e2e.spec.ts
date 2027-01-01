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
    await expect(page.locator('.sider-logo img[alt="KillerTOOLS"]')).toHaveCount(1);
  });
}

test('the menu does not move when the name has loaded', async ({ page }) => {
  // Once without the pictures, and once with them
  const pictures = /\/brand\/killertools-whole-stacked[^/]*\.png/;
  const first = page.locator('#kt-sider .cat-name').first();
  // The development server also has a script for one of them, without which there is no page
  await page.route(pictures, route => route.request().resourceType() === 'image' ? route.abort() : route.continue());
  await page.goto('/about');
  await first.waitFor();
  const before = (await first.boundingBox())!.y;
  await page.unroute(pictures);
  await page.reload();
  await expect.poll(() => page.locator('.sider-logo .wm').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  expect((await first.boundingBox())!.y).toBeCloseTo(before, 1);
});
