import { expect, test } from '@playwright/test';

// Every theme's page and bars, in the colors of KillerUI's theme files. Run it against the finished build.
const THEMES: [theme: string, page: string, bars: string][] = [
  ['black', 'rgb(22, 22, 22)', 'rgb(0, 0, 0)'],
  ['dark', 'rgb(51, 51, 51)', 'rgb(28, 28, 28)'],
  ['light', 'rgb(224, 224, 224)', 'rgb(204, 204, 204)'],
  ['blood', 'rgb(76, 35, 40)', 'rgb(36, 12, 13)'],
  ['greed', 'rgb(0, 70, 45)', 'rgb(0, 33, 21)'],
  ['cyanotic', 'rgb(0, 58, 90)', 'rgb(0, 26, 40)'],
  ['ectoplasm', 'rgb(41, 60, 63)', 'linear-gradient(90deg, rgb(94, 23, 100) 0%, rgb(37, 35, 43) 100%)'],
  ['decay', 'rgb(64, 63, 59)', 'linear-gradient(90deg, rgb(59, 63, 70) 0%, rgb(80, 86, 75) 100%)'],
  ['malaise', 'rgb(48, 54, 56)', 'linear-gradient(90deg, rgb(86, 51, 67) 0%, rgb(54, 91, 88) 100%)'],
  ['sepulchre', 'rgb(58, 53, 47)', 'linear-gradient(90deg, rgb(37, 40, 43) 0%, rgb(44, 84, 88) 100%)'],
  ['delirium', 'rgb(52, 51, 68)', 'linear-gradient(90deg, rgb(100, 29, 37) 0%, rgb(47, 40, 83) 100%)'],
  ['mourning', 'rgb(85, 76, 93)', 'rgb(59, 54, 66)'],
  ['trashpolka', 'rgb(51, 51, 51)', 'rgb(0, 0, 0)'],
];

for (const [theme, pane, bars] of THEMES) {
  test(`${theme} has its own page and bars`, async ({ page }) => {
    await page.addInitScript(theme => localStorage.setItem('kt-theme', theme), theme);
    await page.goto('/speed-test');
    await expect(page.locator('html')).toHaveAttribute('data-kt-theme', theme);
    await expect(page.locator('.n-layout.content')).toHaveCSS('background-color', pane);
    await expect(page.locator('.n-layout.content')).toHaveCSS('background-image', /url\(/);
    await expect(page.locator('#kt-sider')).toHaveCSS(bars.startsWith('linear') ? 'background-image' : 'background-color', bars.startsWith('linear') ? new RegExp(bars.replace(/[()]/g, '\\$&')) : bars);
  });
}

test('the theme button hides its tooltip while its menu is open, which would cover half of it', async ({ page }) => {
  await page.goto('/speed-test');
  const button = page.locator('.sm-theme-trigger');
  const tip = () => button.evaluate(element => getComputedStyle(element, '::after').content);
  await button.hover();
  expect(await tip()).toBe('"Theme"');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  expect(await tip()).toBe('""');
});

test.describe('on a 4K screen', () => {
  test.use({ viewport: { width: 3840, height: 2160 }, screen: { width: 3840, height: 2160 } });

  test('Trash Polka has its ink soon after it is picked, and is not left gray', async ({ page }) => {
    await page.goto('/cve-lookup');
    await page.locator('.sm-theme-trigger').click();
    await page.getByRole('button', { name: 'Trash Polka' }).click();
    for (const surface of ['.n-layout.content', '#kt-sider', '.kt-titlebar-shell', '.kt-statusbar']) {
      await expect(page.locator(surface)).toHaveCSS('background-image', /blob:/, { timeout: 5000 });
    }
  });
});
