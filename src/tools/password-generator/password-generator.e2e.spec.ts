import { expect, test } from '@playwright/test';

test.describe('Tool - Password generator', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/password-generator');
  });

  test('Has title', async ({ page }) => {
    await expect(page).toHaveTitle('Password generator | Killer Tools');
  });

  test('New password on refresh', async ({ page }) => {
    const password = page.locator('.terminal-text');
    await expect(password).not.toHaveText('...');
    const initial = await password.textContent();

    await page.getByRole('button', { name: 'Refresh' }).click();

    await expect(password).not.toHaveText(initial!);
  });
});
