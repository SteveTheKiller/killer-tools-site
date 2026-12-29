import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

function field(page: Page, label: string) {
  return page.locator('.color-row').filter({ has: page.getByText(label, { exact: true }) }).locator('input');
}

test.describe('Tool - Color converter', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/color-converter');
  });

  test('Has title', async ({ page }) => {
    await expect(page).toHaveTitle('Color converter | Killer Tools');
  });

  test('Color is converted from its name to other formats', async ({ page }) => {
    await field(page, 'name').fill('olive');

    await expect(field(page, 'name')).toHaveValue('olive');
    await expect(field(page, 'hex')).toHaveValue('#808000');
    await expect(field(page, 'rgb')).toHaveValue('rgb(128, 128, 0)');
    await expect(field(page, 'hsl')).toHaveValue('hsl(60, 100%, 25%)');
    await expect(field(page, 'hwb')).toHaveValue('hwb(60 0% 50%)');
    await expect(field(page, 'cmyk')).toHaveValue('device-cmyk(0% 0% 100% 50%)');
    await expect(field(page, 'lch')).toHaveValue('lch(52.15% 56.81 99.57)');
  });
});
