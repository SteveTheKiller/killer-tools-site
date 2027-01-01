import { expect, test } from '@playwright/test';

// Every theme's page and bars, in the colors of KillerUI's theme files. Run it against the finished build.
const THEMES: [theme: string, page: string, bars: string, color?: string][] = [
  ['black', 'rgb(22, 22, 22)', 'rgb(0, 0, 0)'],
  ['dark', 'rgb(51, 51, 51)', 'rgb(28, 28, 28)'],
  ['light', 'rgb(224, 224, 224)', 'rgb(204, 204, 204)'],
  ['decay', 'rgb(64, 63, 59)', 'linear-gradient(90deg, rgb(59, 63, 70) 0%, rgb(80, 86, 75) 100%)'],
  ['sepulchre', 'rgb(58, 53, 47)', 'linear-gradient(90deg, rgb(37, 40, 43) 0%, rgb(44, 84, 88) 100%)'],
  ['sepulchre', 'rgb(58, 53, 47)', 'linear-gradient(90deg, rgb(37, 40, 43) 0%, rgb(113, 58, 57) 100%)', 'red'],
  ['sepulchre', 'rgb(58, 53, 47)', 'linear-gradient(90deg, rgb(37, 40, 43) 0%, rgb(51, 78, 113) 100%)', 'blue'],
  ['delirium', 'rgb(52, 51, 68)', 'linear-gradient(90deg, rgb(100, 29, 37) 0%, rgb(47, 40, 83) 100%)'],
  ['delirium', 'rgb(43, 53, 70)', 'linear-gradient(90deg, rgb(110, 58, 12) 0%, rgb(24, 44, 82) 100%)', 'orange'],
  ['delirium', 'rgb(55, 58, 44)', 'linear-gradient(90deg, rgb(110, 20, 76) 0%, rgb(64, 67, 15) 100%)', 'magenta'],
  ['mourning', 'rgb(95, 92, 102)', 'rgb(105, 96, 124)'],
  ['trashpolka', 'rgb(51, 51, 51)', 'rgb(0, 0, 0)'],
];

for (const [theme, pane, bars, color = ''] of THEMES) {
  test(`${theme} has its own page and bars${color && ` in ${color}`}`, async ({ page }) => {
    await page.addInitScript(([theme, color]) => {
      localStorage.setItem('kt-theme', theme);
      if (color) {
        localStorage.setItem(theme === 'delirium' ? 'kt-de-accent' : 'kt-se-accent', color);
      }
    }, [theme, color]);
    await page.goto('/speed-test');
    await expect(page.locator('html')).toHaveAttribute('data-kt-theme', theme);
    await expect(page.locator('.n-layout.content')).toHaveCSS('background-color', pane);
    await expect(page.locator('.n-layout.content')).toHaveCSS('background-image', /url\(/);
    await expect(page.locator('#kt-sider')).toHaveCSS(bars.startsWith('linear') ? 'background-image' : 'background-color', bars.startsWith('linear') ? new RegExp(bars.replace(/[()]/g, '\\$&')) : bars);
  });
}

// Malaise and Ectoplasm were themes of their own, and who has one of them saved gets it as a color of Delirium
for (const [saved, color, pane, bars] of [
  ['malaise', 'teal', 'rgb(48, 54, 56)', 'rgb(86, 51, 67) 0%, rgb(54, 91, 88) 100%'],
  ['ectoplasm', 'purple', 'rgb(41, 60, 63)', 'rgb(94, 23, 100) 0%, rgb(0, 74, 76) 100%'],
]) {
  test(`${saved} is Delirium in ${color} on the site and on the download page`, async ({ page }) => {
    await page.route('https://github.com/**', route => route.fulfill({ status: 204 }));
    await page.addInitScript(saved => localStorage.setItem('kt-theme', saved), saved);
    await page.goto('/speed-test');
    await expect(page.locator('.n-layout.content')).toHaveCSS('background-color', pane);
    expect(await page.locator('#kt-sider').evaluate(sider => getComputedStyle(sider).backgroundImage)).toContain(bars);
    await page.goto('/setup/download/#deb');
    await expect(page.locator('#started')).not.toBeEmpty();
    for (const [name, value] of [['data-kt-theme', 'delirium'], ['data-kt-accent', color]]) {
      await expect(page.locator('html')).toHaveAttribute(name, value);
    }
  });
}

// Blood, Greed and Cyanotic were themes of their own, and who has one of them saved keeps its color
for (const [saved, color, pane, bars, shade = ''] of [
  ['blood', 'red', 'rgb(76, 35, 40)', 'rgb(36, 12, 13)'],
  ['greed', 'green', 'rgb(0, 70, 45)', 'rgb(0, 33, 21)'],
  ['cyanotic', 'blue', 'rgb(0, 58, 90)', 'rgb(0, 26, 40)'],
  ['bruised', 'orange', 'rgb(100, 37, 0)', 'rgb(49, 14, 0)', 'orange'],
  ['bruised', 'yellow', 'rgb(72, 58, 0)', 'rgb(33, 26, 0)', 'yellow'],
  ['bruised', 'teal', 'rgb(0, 65, 67)', 'rgb(0, 30, 31)', 'teal'],
  ['bruised', 'purple', 'rgb(69, 37, 102)', 'rgb(32, 15, 49)', 'purple'],
  ['bruised', 'magenta', 'rgb(94, 24, 68)', 'rgb(45, 9, 31)', 'magenta'],
]) {
  test(`${saved} is Bruised in ${color} on the site and on the download page, and never another color first`, async ({ page }) => {
    // The download page stays when its file has no content
    await page.route('https://github.com/**', route => route.fulfill({ status: 204 }));
    await page.addInitScript(([saved, shade]) => {
      localStorage.setItem('kt-theme', saved);
      localStorage.setItem('kt-accent', 'orange');
      localStorage.setItem('kt-av', '#E8962C|#ba7823|232, 150, 44|#5E3B16');
      if (shade) {
        localStorage.setItem('kt-br-accent', shade);
      }
      const seen = new Set<string>();
      Object.assign(window, { seen });
      const look = () => {
        if (document.body) {
          seen.add(getComputedStyle(document.documentElement).backgroundColor);
        }
        requestAnimationFrame(look);
      };
      look();
    }, [saved, shade]);
    await page.goto('/speed-test');
    await expect(page.locator('.n-layout.content')).toHaveCSS('background-color', pane);
    await expect(page.locator('#kt-sider')).toHaveCSS('background-color', bars);
    expect(await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen])).toEqual([pane]);

    await page.goto('/setup/download/#deb');
    await expect(page.locator('#started')).not.toBeEmpty();
    await expect(page.locator('html')).toHaveAttribute('data-kt-accent', color);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg'))).toBe(`#${pane.match(/\d+/g)!.map(part => Number(part).toString(16).padStart(2, '0')).join('')}`);
  });
}

test.describe('on a 4K screen', () => {
  test.use({ viewport: { width: 3840, height: 2160 }, screen: { width: 3840, height: 2160 } });

  test('Trash Polka has its ink soon after it is picked, and is not left gray', async ({ page }) => {
    await page.goto('/cve-lookup');
    await page.locator('.sm-theme-trigger').click();
    await page.getByRole('button', { name: 'Trash Polka' }).click();
    await expect(page.locator('.n-layout.content')).toHaveCSS('background-image', /tp-page-red\.avif.*tp-page-gray\.avif/, { timeout: 5000 });
    for (const surface of ['#kt-sider', '.kt-titlebar-shell', '.kt-statusbar']) {
      await expect(page.locator(surface)).toHaveCSS('background-image', /tp-chrome-red\.avif.*tp-chrome-gray\.avif/, { timeout: 5000 });
    }
  });
});
