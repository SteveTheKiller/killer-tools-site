import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

const KEY = 'favoriteToolsName';
const card = (page: Page, path: string) => page.locator(`.home-all-tools-row + .home-cards .tc-link[href="${path}"]`);
const heart = (page: Page, path: string) => card(page, path).locator('.favorite-button');
const favorites = (page: Page) => page.locator('.home-favorites .tc-link');
const stored = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '[]'), KEY);

async function home(page: Page, { picked = [] as string[], theme = 'dark', lang = 'en' } = {}) {
  await page.addInitScript(([key, picked, theme, lang]) => {
    localStorage.setItem('kt-theme', theme as string);
    localStorage.setItem('locale', lang as string);
    // Only the first time, so that a reload finds what the visitor left
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key as string, JSON.stringify(picked));
    }
  }, [KEY, picked, theme, lang]);
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  await page.locator('.tc-card').first().waitFor();
}

test('a heart on every tool card puts the tool at the top and in the sidebar, and takes it away again', async ({ page }) => {
  await home(page);
  expect(await page.locator('.tc-link .favorite-button:visible').count()).toBe(await page.locator('.tc-link').count());
  await expect(page.locator('.home-favorites')).toHaveCount(0);
  await expect(page.locator('#kt-sider')).not.toContainText('Your favorite tools');

  await expect(heart(page, '/cve-lookup')).toHaveAccessibleName('Add to favorites');
  await heart(page, '/cve-lookup').click();
  await expect(page).toHaveURL('/');
  await expect(favorites(page)).toHaveCount(1);
  await expect(page.locator('.home-favorites')).toContainText('Your favorite tools');
  await expect(heart(page, '/cve-lookup')).toHaveAccessibleName('Remove from favorites');
  // One is enough for the sidebar, with its heading and open
  const group = page.locator('#kt-sider .cat-block').first();
  await expect(group.locator('.cat-header')).toContainText('Your favorite tools');
  await expect(group.locator('a[href="/cve-lookup"]')).toBeVisible();

  await page.reload();
  await expect(favorites(page)).toHaveCount(1);
  await heart(page, '/cve-lookup').click();
  await expect(page.locator('.home-favorites')).toHaveCount(0);
  await expect(page.locator('#kt-sider')).not.toContainText('Your favorite tools');
  expect(await stored(page)).toEqual([]);
});

test('the heart can be reached and switched with the keyboard, and the card\'s own name doesn\'t have it', async ({ page }) => {
  await home(page);
  await expect(card(page, '/cve-lookup')).not.toHaveAccessibleName(/favorites/);
  await card(page, '/cve-lookup').focus();
  await page.keyboard.press('Tab');
  await expect(heart(page, '/cve-lookup')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(() => stored(page)).toEqual(['/cve-lookup']);
  await expect(heart(page, '/cve-lookup')).toBeFocused();
  await page.keyboard.press('Space');
  await expect.poll(() => stored(page)).toEqual([]);
  await expect(page).toHaveURL('/');
});

test('dragging changes the order, and it stays after a reload', async ({ page }) => {
  await home(page, { picked: ['/cve-lookup', '/domain-lookup', '/qrcode-generator'] });
  await expect(favorites(page)).toHaveCount(3);
  await page.waitForTimeout(600);
  await favorites(page).nth(0).dragTo(favorites(page).nth(2), { sourcePosition: { x: 60, y: 60 }, targetPosition: { x: 200, y: 60 } });
  const order = ['/domain-lookup', '/qrcode-generator', '/cve-lookup'];
  await expect.poll(() => stored(page)).toEqual(order);
  await expect(page).toHaveURL('/');
  await page.reload();
  await expect(favorites(page)).toHaveCount(3);
  expect(await favorites(page).evaluateAll(all => all.map(one => one.getAttribute('href')))).toEqual(order);
});

test('nothing about a favorite leaves the browser', async ({ page }) => {
  await home(page);
  await page.waitForLoadState('networkidle');
  const sent: string[] = [];
  page.on('request', request => request.method() !== 'GET' || !new URL(request.url()).host.startsWith('localhost') ? sent.push(request.url()) : undefined);
  await heart(page, '/cve-lookup').click();
  await expect(favorites(page)).toHaveCount(1);
  await page.waitForTimeout(500);
  expect(sent).toEqual([]);
});

test('a finger has room, a tap never opens the tool, and the list of favorites can be scrolled', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 700 }, hasTouch: true, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await home(page);
  const button = heart(page, '/cve-lookup');
  await button.scrollIntoViewIfNeeded();
  const missed = await button.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const [x, y] = [left + width / 2, top + height / 2];
    return [[0, 0], [-21, -21], [21, -21], [-21, 21], [21, 21]].filter(([dx, dy]) => !element.contains(document.elementFromPoint(x + dx, y + dy)));
  });
  expect(missed).toEqual([]);
  const { x, y, width, height } = (await button.boundingBox())!;
  await page.touchscreen.tap(x + width / 2 - 20, y + height / 2 + 20);
  await expect.poll(() => stored(page)).toEqual(['/cve-lookup']);
  await expect(page).toHaveURL('/');
  await context.close();
});

for (const lang of ['en', 'de', 'ru', 'ar', 'th']) {
  for (const width of [1280, 768, 320]) {
    test(`no name is cut off or runs into the heart, ${width} px, ${lang}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await home(page, { lang, picked: ['/windows-event-lookup', '/domain-lookup'] });
      await page.evaluate(() => document.fonts.ready);
      const bad = await page.locator('.tc-link').evaluateAll(cards => cards.filter((card) => {
        const right = card.querySelector('.tc-bar-right')!.getBoundingClientRect();
        const box = card.getBoundingClientRect();
        const name = [...card.querySelectorAll<HTMLElement>('.tc-title, .tc-wm')].find(one => one.offsetWidth)!;
        const range = document.createRange();
        range.selectNodeContents(name);
        const words = name.matches('img') ? name.getBoundingClientRect() : range.getBoundingClientRect();
        const apart = Math.max(right.left - words.right, words.left - right.right);
        return apart < 0 || words.left < box.left || words.right > box.right || right.left < box.left || right.right > box.right || name.scrollWidth > name.clientWidth + 1;
      }).map(card => card.getAttribute('href')));
      expect(bad).toEqual([]);
    });
  }
}

test('the sidebar\'s heading fits in every language', async ({ page }) => {
  test.slow();
  await home(page, { picked: ['/cve-lookup'] });
  const langs = ['ar', 'bn', 'cs', 'de', 'en', 'es', 'fa', 'fr', 'he', 'hi', 'hu', 'id', 'it', 'ja', 'kk', 'ko', 'nl', 'no', 'pl', 'pt', 'ru', 'sl', 'sv', 'th', 'tr', 'uk', 'ur', 'vi', 'zh', 'zh-TW'];
  const cut: string[] = [];
  for (const lang of langs) {
    await page.addInitScript(lang => localStorage.setItem('locale', lang), lang);
    // A page without a hundred cards
    await page.goto('/about', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.locator('#kt-sider .cat-name').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    const fits = await page.locator('#kt-sider .cat-name').first().evaluate((name) => {
      const range = document.createRange();
      range.selectNodeContents(name);
      const [words, sidebar] = [range.getBoundingClientRect(), document.querySelector('#kt-sider')!.getBoundingClientRect()];
      return words.left >= sidebar.left + 8 && words.right <= sidebar.right - 8;
    });
    if (!fits) {
      cut.push(lang);
    }
  }
  expect(cut).toEqual([]);
});

test('in Light a resting heart is an outline and a picked one is filled', async ({ page }) => {
  await home(page, { theme: 'light', picked: ['/cve-lookup'] });
  await page.mouse.move(2, 2);
  /** How dark the middle of the heart is, from 0 for black to 255. */
  const middle = async (path: string) => {
    await heart(page, path).scrollIntoViewIfNeeded();
    const { x, y, width, height } = (await heart(page, path).boundingBox())!;
    const picture = await page.screenshot({ clip: { x: Math.round(x + width / 2 - 1), y: Math.round(y + height / 2 - 1), width: 2, height: 2 } });
    return page.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas').getContext('2d')!;
      canvas.drawImage(image, 0, 0);
      return canvas.getImageData(0, 0, 1, 1).data[0];
    }, picture.toString('base64'));
  };
  expect(await middle('/domain-lookup')).toBeGreaterThan(150);
  expect(await middle('/cve-lookup')).toBeLessThan(60);
});

test('only the heart is back, and only on the cards', async ({ page }) => {
  await page.goto('/speed-test');
  await page.locator('.tool-title-compact').waitFor();
  await expect(page.locator('.favorite-button:visible, .support-button:visible, a[href*="twitter.com"]:visible')).toHaveCount(0);
});
