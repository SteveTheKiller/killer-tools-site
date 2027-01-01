import { expect, test } from '@playwright/test';

const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';

for (const { name, userAgent, width, height, banner } of [
  { name: 'an Android phone', userAgent: ANDROID, width: 390, height: 844, banner: false },
  { name: 'an Android phone on its side', userAgent: ANDROID, width: 915, height: 412, banner: false },
  { name: 'an iPad', userAgent: MAC, width: 1180, height: 820, banner: false },
  { name: 'a PC', userAgent: undefined, width: 1280, height: 800, banner: true },
  { name: 'a narrow window on a PC', userAgent: undefined, width: 390, height: 800, banner: true },
]) {
  test(`KillerSetup's banner and its icon in the top bar are ${banner ? 'there' : 'not there, not even for a moment,'} on ${name}`, async ({ browser }) => {
    const context = await browser.newContext({ userAgent, viewport: { width, height } });
    const page = await context.newPage();
    await page.addInitScript((touch) => {
      if (touch) {
        Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 });
      }
      new MutationObserver(() => {
        if (document.querySelector('.home-setup')) {
          document.documentElement.dataset.seen = 'yes';
        }
        if (document.querySelector('.tb-setup')) {
          document.documentElement.dataset.icon = 'yes';
        }
      }).observe(document, { childList: true, subtree: true });
    }, !!userAgent);
    await page.goto('/');
    await page.locator('.home-cards .tc-card').first().waitFor();
    expect(await page.evaluate(() => document.documentElement.dataset.seen === 'yes')).toBe(banner);
    expect(await page.evaluate(() => document.documentElement.dataset.icon === 'yes')).toBe(banner);
    if (!banner) {
      // The first heading has the space that the banner had above it
      expect(await page.evaluate(() => {
        const wrapper = document.querySelector('.grid-wrapper')!;
        return Math.round(document.querySelector('.home-newest')!.getBoundingClientRect().top - wrapper.getBoundingClientRect().top - Number.parseFloat(getComputedStyle(wrapper).paddingTop));
      })).toBe(0);
    }
    await context.close();
  });
}

for (const width of [320, 360, 390, 412, 485]) {
  test(`the site's name has the icon's room in the top bar of a phone, ${width} pixels wide`, async ({ browser }) => {
    const context = await browser.newContext({ userAgent: ANDROID, viewport: { width, height: 800 } });
    const page = await context.newPage();
    for (const lang of ['en', 'ar']) {
      await page.addInitScript(lang => localStorage.setItem('locale', lang), lang);
      await page.goto('/speed-test');
      await page.locator('.tool-title-compact').waitFor();
      // Phones have only the words there, and wider screens the icon and the name in one picture
      const name = page.locator(width <= 470 ? '.tb-brand-wm' : '.tb-brand-whole');
      if (width >= 360) {
        const { y, width: wide, height } = (await name.boundingBox())!;
        expect(wide).toBeGreaterThanOrEqual(100);
        // The art starts 3% below the picture's top, and none of it is above the screen
        expect(y + height * 0.03).toBeGreaterThanOrEqual(0);
      }
      else {
        await expect(name).toBeHidden();
        await expect(page.locator('.tb-brand-icon')).toBeVisible();
      }
      const problems = await page.evaluate(() => {
        const row = document.querySelector('.tb-row')!.getBoundingClientRect();
        const boxes = [...document.querySelectorAll('.tb-row > *')].map(e => e.getBoundingClientRect()).filter(b => b.width).sort((a, b) => a.left - b.left);
        return [
          ...boxes.filter(b => b.left < row.left - 0.5 || b.right > row.right + 0.5).map(() => 'past the bar'),
          ...boxes.slice(1).filter((b, i) => b.left < boxes[i].right - 0.5).map(() => 'over its neighbor'),
        ];
      });
      expect(problems).toEqual([]);
    }
    await context.close();
  });
}
