import { expect, test } from '@playwright/test';

const PAGES = [
  'cve-lookup',
  'domain-lookup',
  'emoji-picker',
  'exchange-ndr-lookup',
  'gif-search',
  'group-policy-reference',
  'http-status-codes',
  'ip-lookup',
  'm365-sku-decoder',
  'mac-address-lookup',
  'port-protocol-reference',
  'windows-error-codes',
  'windows-event-lookup',
];

for (const width of [390, 1280, 1700, 2200]) {
  test(`all lookup tools have the same left and right edge at ${width}px`, async ({ page }) => {
    // Firefox needs most of a minute for the thirteen pages
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 700 });
    // Only the layout is looked at, so nothing is fetched from elsewhere
    await page.route(url => url.hostname !== 'localhost', route => route.abort());
    const edges: Record<string, number[]> = {};
    for (const path of PAGES) {
      await page.goto(`/${path}`);
      await page.locator('.search-tip').waitFor();
      edges[path] = await page.evaluate(() => {
        const tip = document.querySelector('.search-tip')!.getBoundingClientRect();
        const field = document.querySelector('.tool-content .input-wrapper')!.getBoundingClientRect();
        return [tip.left, tip.right, field.left].map(Math.round);
      });
    }
    const expected = edges['http-status-codes'];
    expect(edges).toEqual(Object.fromEntries(PAGES.map(path => [path, expected])));
  });
}
