import { expect, test } from '@playwright/test';

const binary = '01101001 01110100 00101101 01110100 01101111 01101111 01101100 01110011';

test.describe('Tool - Text to ASCII binary', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/text-to-binary');
  });

  test('Has correct title', async ({ page }) => {
    await expect(page).toHaveTitle('Text to ASCII binary | Killer Tools');
  });

  // The two fields fill each other.
  test('Text to binary conversion', async ({ page }) => {
    await page.getByTestId('text-to-binary-input').fill('it-tools');

    await expect(page.getByTestId('binary-to-text-input')).toHaveValue(binary);
  });

  test('Binary to text conversion', async ({ page }) => {
    await page.getByTestId('binary-to-text-input').fill(binary);

    await expect(page.getByTestId('text-to-binary-input')).toHaveValue('it-tools');
  });
});
