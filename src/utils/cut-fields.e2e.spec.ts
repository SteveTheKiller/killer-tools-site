import { expect, test } from '@playwright/test';

test('a dropdown\'s list hangs from its field, and the keys work', async ({ page }) => {
  await page.goto('/hmac-generator');
  const field = page.getByRole('combobox').first();
  await field.click();
  const list = page.locator('.kt-list');
  const [above, below] = [await field.boundingBox(), await list.boundingBox()];
  expect(Math.abs(above!.x - below!.x)).toBeLessThan(1);
  expect(Math.abs(above!.width - below!.width)).toBeLessThan(1);
  expect(below!.y - (above!.y + above!.height)).toBeLessThanOrEqual(0);

  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await expect(list).toBeHidden();
  await expect(field).toHaveText('MD5');
  await expect(field).toBeFocused();
});

test('a long list stays in the window on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 640 });
  await page.goto('/phone-parser-and-formatter');
  await page.getByRole('combobox').first().click();
  const list = page.locator('.kt-list');
  await list.locator('input').fill('united');
  await expect(list.getByRole('option').first()).toBeVisible();
  const box = (await list.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(375);
  expect(box.y + box.height).toBeLessThanOrEqual(640);
});

for (const theme of ['dark', 'light', 'trashpolka']) {
  test(`the open tab covers the line of its page in ${theme}`, async ({ page }) => {
    await page.addInitScript(theme => localStorage.setItem('kt-theme', theme), theme);
    await page.goto('/signature-creator');
    const tabs = page.getByRole('tab');
    await tabs.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    const [tab, panel] = [await tabs.nth(1).boundingBox(), await page.getByRole('tabpanel').boundingBox()];
    expect(tab!.y + tab!.height - panel!.y).toBeCloseTo(1, 0);
    // The page stays where it is, or it would part from the tab
    await page.getByRole('tabpanel').hover();
    expect((await page.getByRole('tabpanel').boundingBox())!.y).toBeCloseTo(panel!.y, 1);
  });
}
