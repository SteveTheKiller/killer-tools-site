import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

/** The top of a lookup tool: where its field, its buttons and its small line are, and how they look. */
async function top(page: Page, path: string) {
  await page.goto(path);
  await page.locator('.search-tip').waitFor();
  return page.evaluate(() => {
    const box = (element: Element) => element.getBoundingClientRect();
    const field = box(document.querySelector('.tool-content .input-wrapper')!);
    const tip = document.querySelector('.search-tip')!;
    const buttons = [...document.querySelectorAll('.tool-content .kt-search-btn')];
    return {
      left: Math.round(box(tip).left),
      right: Math.round(box(tip).right),
      field: [field.left, field.top, field.height].map(Math.round),
      tip: getComputedStyle(tip).fontFamily,
      buttons: buttons.map((button) => {
        const { fontFamily, fontSize } = getComputedStyle(button);
        return { fontFamily, fontSize, height: Math.round(box(button).height) };
      }),
      icon: !!buttons[0]?.querySelector('.kt-icon'),
    };
  });
}

for (const [lang, width] of [['en', 1280], ['en', 1700], ['ar', 1280], ['en', 390], ['ar', 390]] as const) {
  test(`the top of the page is laid out as on CVE Lookup, ${lang} at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(lang => localStorage.setItem('locale', lang), lang);
    const cve = await top(page, '/cve-lookup');
    const ip = await top(page, '/ip-lookup');
    // The names of the tools take one row or two on a phone
    const { field: [cveLeft, cveTop, cveHeight] } = cve;
    const { field: [ipLeft, ipTop, ipHeight] } = ip;
    expect([ip.left, ip.right, ipHeight, ip.tip, ip.icon]).toEqual([cve.left, cve.right, cveHeight, cve.tip, true]);
    expect(ip.buttons).toEqual([cve.buttons[0], cve.buttons[0]]);
    if (lang === 'en') {
      expect(ipLeft).toBe(cveLeft);
    }
    if (width > 800) {
      expect(ipTop).toBe(cveTop);
    }
    // The address of the small line is never broken in two
    expect(await page.locator('.search-tip a').evaluate(link => link.getClientRects().length)).toBe(1);
    expect(await page.locator('.search-tip a').evaluate(link => link.getBoundingClientRect().height)).toBeLessThan(24);
    const mac = await top(page, '/mac-address-lookup');
    expect([mac.left, mac.right]).toEqual([cve.left, cve.right]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
