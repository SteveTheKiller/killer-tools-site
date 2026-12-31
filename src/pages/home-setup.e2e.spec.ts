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
  test(`KillerSetup's banner is ${banner ? 'there' : 'not there, not even for a moment,'} on ${name}`, async ({ browser }) => {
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
      }).observe(document, { childList: true, subtree: true });
    }, !!userAgent);
    await page.goto('/');
    await page.locator('.home-cards .tc-card').first().waitFor();
    expect(await page.evaluate(() => document.documentElement.dataset.seen === 'yes')).toBe(banner);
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
