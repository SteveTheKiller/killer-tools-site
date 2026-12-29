import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

function result(page: Page, testId: string) {
  return page.getByTestId(testId).locator('.pc-result-val');
}

test.describe('Tool - Percentage calculator', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/percentage-calculator');
  });

  test('Has correct title', async ({ page }) => {
    await expect(page).toHaveTitle('Percentage calculator | Killer Tools');
  });

  test('Correctly works out percentages', async ({ page }) => {
    await page.getByTestId('percentageX').fill('123');
    await page.getByTestId('percentageY').fill('456');
    await expect(result(page, 'percentageResult')).toHaveText('560.88');

    await page.getByTestId('numberX').fill('123');
    await page.getByTestId('numberY').fill('456');
    await expect(result(page, 'numberResult')).toHaveText('26.97368421%');

    await page.getByTestId('numberFrom').fill('123');
    await page.getByTestId('numberTo').fill('456');
    await expect(result(page, 'percentageIncreaseDecrease')).toHaveText('+270.73170732%');
  });

  test('Displays empty results for incomplete input', async ({ page }) => {
    await page.getByTestId('percentageX').fill('123');
    await page.getByTestId('numberY').fill('456');
    await page.getByTestId('numberFrom').fill('123');

    await expect(page.locator('.pc-result-empty')).toHaveCount(3);
    await expect(page.locator('.pc-result-val')).toHaveCount(0);
  });
});
