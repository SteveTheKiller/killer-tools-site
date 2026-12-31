import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

async function open(page: Page, path: string, { theme = 'dark', lang = 'en', width = 1280 } = {}) {
  await page.setViewportSize({ width, height: 700 });
  await page.addInitScript(([theme, lang]) => {
    localStorage.setItem('kt-theme', theme);
    localStorage.setItem('locale', lang);
  }, [theme, lang]);
  await page.goto(path);
  await page.locator('.n-layout.content > .n-layout-scroll-container').waitFor();
}

/** How strong the fades at the top and the foot of the pane are, from 0 to 1. */
function fades(page: Page) {
  return page.locator('.n-layout.content').evaluate(pane => ['::before', '::after'].map(side => Number(getComputedStyle(pane, side).opacity)));
}

function scrollTo(page: Page, top: number) {
  return page.locator('.n-layout.content > .n-layout-scroll-container').evaluate((scroller, top) => {
    scroller.scrollTop = top < 0 ? scroller.scrollHeight : top;
  }, top);
}

for (const width of [1280, 390]) {
  test(`the page fades only where there is more of it, at ${width}px`, async ({ page }) => {
    await open(page, '/port-protocol-reference', { width });
    await expect.poll(() => fades(page)).toEqual([0, 1]);
    await scrollTo(page, 8);
    await expect.poll(() => fades(page)).toEqual([0.5, 1]);
    await scrollTo(page, 300);
    await expect.poll(() => fades(page)).toEqual([1, 1]);
    await scrollTo(page, -1);
    await expect.poll(() => fades(page)).toEqual([1, 0]);
  });
}

test('a page that fits has no fade', async ({ page }) => {
  await open(page, '/ip-lookup');
  await expect(page.locator('.search-tip')).toBeVisible();
  expect(await fades(page)).toEqual([0, 0]);
});

for (const lang of ['en', 'ar']) {
  test(`the fade leaves the scroll bar free and lets clicks through, ${lang}`, async ({ page }) => {
    await open(page, '/port-protocol-reference', { lang });
    await scrollTo(page, 300);
    const { bar, cut, clicks } = await page.locator('.n-layout.content').evaluate((pane) => {
      const scroller = pane.querySelector<HTMLElement>(':scope > .n-layout-scroll-container')!;
      const style = getComputedStyle(pane, '::before');
      return { bar: scroller.offsetWidth - scroller.clientWidth, cut: style.clipPath, clicks: style.pointerEvents };
    });
    expect(clicks).toBe('none');
    // inset(top right bottom left). The left one may be left out when it is the same as the right one.
    const [, right, , left = right] = cut.match(/^inset\((.*)\)$/)![1].replace(/calc\([^)]*\)/, 'c').split(' ');
    expect(lang === 'ar' ? left : right).toBe(`${bar}px`);
  });
}

for (const [path, count] of [['/exposure-equivalence', 2], ['/chmod-calculator', 3]] as const) {
  test(`every column of ${path} has its own piece of paper as a heading`, async ({ page }) => {
    await open(page, path);
    const heads = page.locator('.kt-head');
    await expect(heads).toHaveCount(count);
    for (const head of await heads.all()) {
      const look = await head.evaluate((element) => {
        const face = getComputedStyle(element, '::after');
        const { height } = element.getBoundingClientRect();
        const { backgroundColor, borderBottomWidth } = getComputedStyle(element);
        return { height: Math.round(height), backgroundColor, borderBottomWidth, grain: face.backgroundImage !== 'none' };
      });
      expect(look).toEqual({ height: 32, backgroundColor: 'rgba(0, 0, 0, 0)', borderBottomWidth: '0px', grain: true });
    }
  });
}
