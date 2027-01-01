import type { Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

/** A search for each lookup tool, and what it finds */
const SEARCHES: Record<string, [query: string, result: string]> = {
  'domain-lookup': ['example.com', '.whois-terminal'],
  'emoji-picker': ['fire', '.ec-card'],
  'exchange-ndr-lookup': ['5.7.1', '.lookup-card'],
  'gif-search': ['cat', '.gif-card'],
  'group-policy-reference': ['password', '.lookup-card'],
  'http-status-codes': ['404', '.lookup-card'],
  'ip-lookup': ['8.8.8.8', '.ip-card'],
  'm365-sku-decoder': ['E3', '.lookup-card'],
  'mac-address-lookup': ['00:1B:63:00:00:00', '.kt-terminal'],
  'port-protocol-reference': ['443', '.lookup-card'],
  'windows-error-codes': ['0x80070005', '.lookup-card'],
  'windows-event-lookup': ['4625', '.lookup-card'],
};

const PICTURE = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

/** The answers of the other servers, so that nothing is fetched from elsewhere */
async function answer(page: Page) {
  await page.route(url => url.hostname !== 'localhost', async (route) => {
    const url = route.request().url();
    if (/data\.iana\.org/.test(url)) {
      return route.fulfill({ json: { services: [[['8.0.0.0/8'], ['https://rdap.arin.net/registry/']]] } });
    }
    if (/rdap.*\/domain\//.test(url)) {
      return route.fulfill({ json: { ldhName: 'EXAMPLE.COM', status: ['client delete prohibited', 'client transfer prohibited', 'client update prohibited'], events: [{ eventAction: 'registration', eventDate: '1995-08-14T04:00:00Z' }, { eventAction: 'expiration', eventDate: '2099-08-13T04:00:00Z' }], entities: [] } });
    }
    if (/rdap/.test(url)) {
      return route.fulfill({ json: { name: 'GOGL', startAddress: '8.8.8.0', endAddress: '8.8.8.255', cidr0_cidrs: [{ v4prefix: '8.8.8.0', length: 24 }], entities: [], events: [] } });
    }
    if (/giphy|gif/.test(url)) {
      const images = Object.fromEntries(['original', 'fixed_height', 'fixed_width', 'fixed_height_small', 'fixed_width_small', 'downsized', 'preview_gif'].map(name => [name, { url: PICTURE }]));
      return route.fulfill({ json: { data: ['a', 'b', 'c', 'd'].map(id => ({ id, title: id, images })) } });
    }
    return route.fulfill({ json: { Status: 0, Answer: [] } });
  });
}

async function open(page: Page, path: string, width: number, locale = 'en') {
  await page.setViewportSize({ width, height: 900 });
  await page.addInitScript(lang => localStorage.setItem('locale', lang), locale);
  await page.goto(path);
  await page.locator('.kt-statusbar').waitFor();
  await page.waitForFunction(() => location.pathname === '/' || document.querySelector('.tool-content'));
  await page.evaluate(() => document.fonts.ready);
}

function edges(page: Page, selector: string) {
  return page.locator(selector).filter({ visible: true }).first().evaluate((e) => {
    const { left, right, top, bottom } = e.getBoundingClientRect();
    return { left: Math.round(left), right: Math.round(right), top: Math.round(top), bottom: Math.round(bottom) };
  });
}

for (const [tool, [query, result]] of Object.entries(SEARCHES)) {
  test(`${tool} on a phone: one pair of edges, the link at the results, no help after a search`, async ({ page }) => {
    await answer(page);
    for (const width of [360, 412, 485]) {
      await open(page, `/${tool}?q=${encodeURIComponent(query)}`, width);
      await page.locator(result).first().waitFor();
      const share = page.getByTestId('share-link').filter({ visible: true });
      await expect(share).toHaveCount(1);
      await expect(page.locator('.search-tip')).toBeHidden();

      const field = await edges(page, '.tool-content .input-wrapper');
      const link = await edges(page, '[data-test-id="share-link"]');
      const found = await edges(page, result);
      expect(link.top, 'the link is below the field').toBeGreaterThanOrEqual(field.bottom);
      // In a card it has the card's own margin
      expect(field.right - link.right, 'the link ends where the field does').toBe({ 'ip-lookup': 10, 'mac-address-lookup': 14 }[tool] ?? 0);
      expect(field.bottom - field.top).toBeGreaterThanOrEqual(40);
      expect(found.left).toBe(field.left - 2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), 'nothing reaches past the page').toBeLessThanOrEqual(width);
    }
  });
}

test('the pieces of a domain\'s status start at the left, and GIFs lie two beside each other', async ({ page }) => {
  await answer(page);
  await open(page, '/domain-lookup?q=example.com', 360);
  const pieces = page.locator('.dl-status .kt-tag');
  await expect(pieces).toHaveCount(3);
  const lefts = await pieces.evaluateAll(all => all.map(e => Math.round(e.getBoundingClientRect().left)));
  expect(lefts[0]).toBeLessThan(40);
  expect(lefts[2]).toBe(lefts[0]);

  await open(page, '/gif-search?q=cat', 360);
  await expect(page.locator('.gif-card')).toHaveCount(4);
  const tops = await page.locator('.gif-card').evaluateAll(all => all.map(e => Math.round(e.getBoundingClientRect().top)));
  expect(tops[1]).toBe(tops[0]);
  expect(tops[2]).toBeGreaterThan(tops[0]);
});

test('Emoji Picker\'s heading is on a stroke like the one of the other lookup tools', async ({ page }) => {
  await answer(page);
  for (const width of [412, 1280]) {
    const looks: unknown[] = [];
    for (const path of ['/windows-error-codes?q=0x80070005', '/emoji-picker?q=fire']) {
      await open(page, path, width);
      const heading = page.locator('.tool-content .kt-heading').first();
      await expect.poll(() => heading.evaluate(e => getComputedStyle(e, '::before').backgroundImage.startsWith('url("data:image/svg'))).toBe(true);
      looks.push(await heading.evaluate((e) => {
        const { fontFamily, fontSize, color, textTransform } = getComputedStyle(e);
        return { fontFamily, fontSize, color, textTransform, left: Math.round(e.getBoundingClientRect().left) };
      }));
    }
    expect(looks[1]).toEqual(looks[0]);
  }
});

test('the help is there before a search', async ({ page }) => {
  await answer(page);
  await open(page, '/windows-error-codes', 412);
  await expect(page.locator('.search-tip')).toBeVisible();
  await page.locator('.tool-content input').fill('0x80070005');
  await expect(page.locator('.search-tip')).toBeHidden();
});

test('the two buttons of IP Lookup are halves, or rows when the words are too long', async ({ page }) => {
  test.setTimeout(180_000);
  await answer(page);
  for (const locale of readdirSync('locales').filter(name => name.endsWith('.yml')).map(name => name.slice(0, -4))) {
    await open(page, '/ip-lookup', 360, locale);
    const field = await edges(page, '.tool-content .input-wrapper');
    const buttons = await page.locator('.kt-search-btn').evaluateAll(all => all.map((e) => {
      const { left, right, top } = e.getBoundingClientRect();
      return { left: Math.round(left), right: Math.round(right), top: Math.round(top), isCut: e.scrollWidth > e.clientWidth };
    }));
    const isOneRow = buttons[0].top === buttons[1].top;
    expect(buttons.map(b => b.isCut), locale).toEqual([false, false]);
    expect([Math.min(...buttons.map(b => b.left)), Math.max(...buttons.map(b => b.right))], locale).toEqual([field.left, field.right]);
    if (!isOneRow) {
      expect(buttons.map(b => b.right - b.left), locale).toEqual([field.right - field.left, field.right - field.left]);
    }
  }
});

test('a phone shows the site\'s own typefaces', async ({ page }) => {
  await answer(page);
  const others: string[] = [];
  for (const path of ['/', '/mac-address-lookup', '/powershell-builder', '/ip-lookup?q=8.8.8.8', '/windows-error-codes']) {
    await open(page, path, 412);
    await page.locator('.kt-card, .kt-terminal, .cmdlet-row').filter({ visible: true }).first().waitFor();
    others.push(...(await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.getClientRects().length > 0 && [...e.childNodes].some(n => n.nodeType === 3 && (n as Text).data.trim())).map((e) => {
      const face = getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim();
      return /^(?:Kt\w+|v-sans|Cascadia Code)$/.test(face) ? '' : `${face}: ${e.tagName} ${e.className}`;
    }).filter(Boolean))).map(text => `${path} ${text}`));
  }
  expect([...new Set(others)]).toEqual([]);
  // Those two names are Killer Sans here
  expect(await page.evaluate(() => [...document.fonts].filter(f => /Cascadia|v-sans/.test(f.family) && f.status === 'loaded').length)).toBeGreaterThan(0);
});

test('in Arabic a phone has the site\'s own typeface for bold Latin letters too', async ({ page }) => {
  await answer(page);
  await open(page, '/port-protocol-reference?q=443', 412, 'ar');
  await page.locator('.lookup-what').first().waitFor();
  // Equally wide letters would make both the same
  const [narrow, wide] = await page.locator('.lookup-what').first().evaluate(e => ['iiiiiiiiii', 'WWWWWWWWWW'].map((text) => {
    const span = e.appendChild(document.createElement('span'));
    span.textContent = text;
    const { width } = span.getBoundingClientRect();
    span.remove();
    return width;
  }));
  expect(wide).toBeGreaterThan(narrow * 1.5);
});

for (const width of [412, 1280]) {
  test(`no name in the sidebar is cut off, ${width} pixels wide`, async ({ page }) => {
    await answer(page);
    for (const locale of ['en', 'de', 'ar']) {
      await open(page, '/', width, locale);
      // On a phone it stays open for the next language
      if (width < 766 && locale === 'en') {
        await page.locator('.menu-button').first().click();
      }
      const names = page.locator('.n-menu-item-content-header').filter({ visible: true });
      await names.first().waitFor();
      expect(await names.count()).toBeGreaterThan(5);
      expect(await names.evaluateAll(all => all.filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map(e => e.textContent)), locale).toEqual([]);
    }
  });
}
