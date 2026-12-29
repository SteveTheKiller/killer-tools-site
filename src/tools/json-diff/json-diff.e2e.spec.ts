import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

async function compare(page: Page, left: string, right: string) {
  await page.locator('.jd-textarea').first().fill(left);
  await page.locator('.jd-textarea').last().fill(right);
}

test.describe('Tool - JSON diff', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/json-diff');
  });

  test('Has correct title', async ({ page }) => {
    await expect(page).toHaveTitle('JSON diff | Killer Tools');
  });

  test('Identical JSONs have a custom result message', async ({ page }) => {
    await compare(page, '{"foo":"bar"}', '{   "foo":  "bar" }  ');

    await expect(page.getByTestId('diff-result')).toContainText('The provided JSONs are the same');
  });

  test('Different JSONs have differences listed', async ({ page }) => {
    await compare(page, '{"foo":"bar"}', '{"foo":"buz","baz":"qux"}');

    const result = page.getByTestId('diff-result');
    await expect(result).toContainText('foo: "bar""buz",');
    await expect(result).toContainText('baz: "qux",');
  });

  test('Different JSONs have only differences listed when "Only show differences" is on', async ({ page }) => {
    await compare(page, '{"foo":"bar"}', '{"foo":"bar","baz":"qux"}');
    const result = page.getByTestId('diff-result');
    await expect(result).toContainText('foo: "bar",');

    await page.getByRole('button', { name: 'Only show differences' }).click();

    await expect(result).toContainText('baz: "qux",');
    await expect(result).not.toContainText('foo');
  });
});
