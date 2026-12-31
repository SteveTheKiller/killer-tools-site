import { expect, test } from '@playwright/test';

// The clear room at the edges of app-icon-512.png: what can be seen of the icon starts after it
const CLEAR = { top: 13 / 512, right: 26 / 512, bottom: 20 / 512, left: 19 / 512 };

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
    const [picture, words, logo, sidebar] = [await box('.sider-logo .wm-bg'), await box('.sider-logo .wm'), await box('.sider-logo'), await box('#kt-sider')];
    const icon = {
      top: picture.y + picture.height * CLEAR.top,
      bottom: picture.y + picture.height * (1 - CLEAR.bottom),
      left: picture.x + picture.width * CLEAR.left,
      right: picture.x + picture.width * (1 - CLEAR.right),
    };
    const [iconHigh, wide, high, logoHigh] = width < 766 ? [73, 150, 62.2, 87] : [77.7, 158, 66, 92];
    expect(icon.bottom - icon.top).toBeCloseTo(iconHigh, 0);
    expect(words.width).toBeCloseTo(wide, 0);
    expect(words.height).toBeCloseTo(high, 0);
    expect(logo.height).toBeCloseTo(logoHigh, 0);
    // Centered on each other without the drip below the name, the icon on the left and over the start of the name
    const drip = words.height * 31 / 398;
    expect(Math.abs((icon.top + icon.bottom) / 2 - (words.y + (words.height - drip) / 2))).toBeLessThanOrEqual(0.5);
    expect(icon.right - words.x).toBeCloseTo(18, 0);
    expect(Math.abs(icon.top - logo.y - 8)).toBeLessThanOrEqual(0.5);
    // Whole in the sidebar, and clear of the arrow
    expect(icon.left).toBeGreaterThanOrEqual(sidebar.x + 3);
    expect(words.x + words.width).toBeLessThanOrEqual(sidebar.x + sidebar.width - 3);
    const arrow = await box(width < 766 ? '.sider-collapse' : '.menu-button');
    const apart = arrow.x >= words.x + words.width || arrow.x + arrow.width <= icon.left || arrow.y + arrow.height <= icon.top;
    // The first line of the name ends well before the second, and the arrow of the desktop's sidebar is beside that one
    expect(apart || arrow.x >= words.x + words.width * 0.75).toBe(true);
    await expect(page.locator('.sider-logo img[alt="KillerTOOLS"]')).toHaveCount(1);
  });
}

test('the menu does not move when the name has loaded', async ({ page }) => {
  // Once without the pictures, and once with them
  const pictures = /\/(?:brand\/killertools-wordmark-stacked|app-icon-512)[^/]*\.png/;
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
