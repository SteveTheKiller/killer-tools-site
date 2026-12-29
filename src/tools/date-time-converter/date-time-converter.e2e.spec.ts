import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

function output(page: Page, label: string) {
  return page.locator('.dt-row').filter({ has: page.getByText(label, { exact: true }) }).locator('.dt-value');
}

test.describe('Tool - Date-time converter', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/date-converter');
  });

  test('Has correct title', async ({ page }) => {
    await expect(page).toHaveTitle('Date-time converter | Killer Tools');
  });

  test('Format is auto detected from a date and the date is correctly converted', async ({ page }) => {
    const format = page.locator('.dt-fmt-label');
    await expect(format).toHaveText('Timestamp');

    await page.locator('.dt-input').fill('2023-04-12T23:10:24+02:00');

    await expect(format).toHaveText('ISO 8601');
    await expect(output(page, 'JS locale date string')).toHaveText('Wed Apr 12 2023 23:10:24 GMT+0200 (Central European Summer Time)');
    await expect(output(page, 'ISO 8601')).toHaveText('2023-04-12T23:10:24+02:00');
    await expect(output(page, 'ISO 9075')).toHaveText('2023-04-12 23:10:24');
    await expect(output(page, 'Unix timestamp')).toHaveText('1681333824');
    await expect(output(page, 'RFC 7231')).toHaveText('Wed, 12 Apr 2023 21:10:24 GMT');
    await expect(output(page, 'RFC 3339')).toHaveText('2023-04-12T23:10:24+02:00');
    await expect(output(page, 'Timestamp')).toHaveText('1681333824000');
    await expect(output(page, 'UTC format')).toHaveText('Wed, 12 Apr 2023 21:10:24 GMT');
    await expect(output(page, 'Mongo ObjectID')).toHaveText('64371e400000000000000000');
    await expect(output(page, 'Excel date/time')).toHaveText('45028.88222222222');
  });
});
