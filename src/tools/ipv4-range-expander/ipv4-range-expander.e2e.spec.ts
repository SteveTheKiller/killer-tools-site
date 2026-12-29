import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

async function expand(page: Page, start: string, end: string) {
  await page.getByPlaceholder('192.168.1.1').fill(start);
  await page.getByPlaceholder('192.168.6.255').fill(end);
}

// Each row shows the range as it was typed, then the smallest network that holds it.
async function expectRows(page: Page, rows: Record<string, [string, string]>) {
  for (const [label, [typed, network]] of Object.entries(rows)) {
    const row = page.locator('.range-row').filter({ hasText: label });
    await expect(row.locator('.kt-value-faded')).toHaveText(typed);
    await expect(row.locator('.kt-value')).toHaveText(network);
  }
}

test.describe('Tool - IPv4 range expander', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/ipv4-range-expander');
  });

  test('Has correct title', async ({ page }) => {
    await expect(page).toHaveTitle('IPv4 range expander | Killer Tools');
  });

  test('Calculates correct for valid input', async ({ page }) => {
    await expand(page, '192.168.1.1', '192.168.7.255');

    await expectRows(page, {
      'Start address': ['192.168.1.1', '192.168.0.0'],
      'End address': ['192.168.7.255', '192.168.7.255'],
      'Addresses in range': ['1,791', '2,048'],
      'CIDR': ['', '192.168.0.0/21'],
    });
  });

  test('Calculates correct for valid input, where first octet is lower than 128', async ({ page }) => {
    await expand(page, '10.0.0.1', '10.0.0.17');

    await expectRows(page, {
      'Start address': ['10.0.0.1', '10.0.0.0'],
      'End address': ['10.0.0.17', '10.0.0.31'],
      'Addresses in range': ['17', '32'],
      'CIDR': ['', '10.0.0.0/27'],
    });
  });

  test('Hides result for invalid input', async ({ page }) => {
    await expect(page.locator('.range-row').first()).toBeVisible();

    await expand(page, '192.168.1.1', '192.168.0.255');

    await expect(page.locator('.kt-alert-error')).toBeVisible();
    await expect(page.locator('.range-row')).toHaveCount(0);
  });
});
