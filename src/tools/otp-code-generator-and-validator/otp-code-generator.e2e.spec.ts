import { expect, test } from '@playwright/test';

test.describe('Tool - OTP code generator', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Date.now = () => 1609477200000; // Jan 1, 2021
    });
    await page.goto('/otp-generator');
  });

  test('Has title', async ({ page }) => {
    await expect(page).toHaveTitle('OTP code generator | Killer Tools');
  });

  test('Secret hexa value is computed from provided secret', async ({ page }) => {
    await page.locator('.otp-input').fill('ITTOOLS');

    await expect(page.locator('.otp-row-detail').filter({ hasText: '44e6e72e02' })).toHaveCount(1);
  });

  test('OTP a generated from the provided secret', async ({ page }) => {
    await page.locator('.otp-input').fill('ITTOOLS');

    const adjacent = page.locator('.otp-row:not(.otp-row-detail) .otp-value');
    await expect(adjacent.first()).toHaveText('028034');
    await expect(page.locator('.otp-token-digits')).toHaveText('162195');
    await expect(adjacent.last()).toHaveText('452815');
  });

  test('You can generate a new random secret', async ({ page }) => {
    const secret = page.locator('.otp-input');
    await expect(secret).not.toHaveValue('');
    const initialSecret = await secret.inputValue();

    await page.locator('.otp-refresh-btn').click();

    await expect(secret).not.toHaveValue(initialSecret);
  });
});
