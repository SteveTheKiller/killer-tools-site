import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

/** Every lookup tool, what is typed into it, and what then stands somewhere on its page. The ones with a button wait for it. */
const TOOLS: { path: string, query: string, shows: string, button?: boolean }[] = [
  { path: '/cve-lookup', query: 'CVE-2026-4800', shows: 'What the NVD has', button: true },
  { path: '/domain-lookup', query: 'example.com', shows: 'A registrar for example.com', button: true },
  { path: '/ip-lookup', query: '8.8.8.8', shows: 'An owner', button: true },
  { path: '/gif-search', query: 'cat & dog', shows: '1 ', button: true },
  { path: '/mac-address-lookup', query: '00:1B:63:11:22:33', shows: 'Apple, Inc.' },
  { path: '/windows-event-lookup', query: '4625', shows: 'Failed Logon' },
  { path: '/windows-error-codes', query: '0x80070005', shows: '0x80070005' },
  { path: '/exchange-ndr-lookup', query: '5.7.1', shows: 'Delivery Not Authorized' },
  { path: '/group-policy-reference', query: 'password', shows: 'Minimum Password Length' },
  { path: '/m365-sku-decoder', query: 'SPE_E5', shows: 'SPE_E5' },
  { path: '/port-protocol-reference', query: '445', shows: 'SMB / CIFS' },
  { path: '/http-status-codes', query: '404', shows: 'Not Found' },
  { path: '/emoji-picker', query: 'rocket', shows: 'Rocket' },
];

const OWN = '203.0.113.7';

test.beforeEach(async ({ page }) => {
  await page.route('https://koya.thekiller.net/**', route => route.abort());
  await page.route('https://nvd-proxy.cst-498.workers.dev/**', (route) => {
    const id = new URL(route.request().url()).searchParams.get('cveId') ?? 'CVE-2025-1';
    return route.fulfill({ json: { totalResults: 1, vulnerabilities: [{ cve: { id, published: '2026-04-10T00:00:00.000', lastModified: '2026-04-10T00:00:00.000', descriptions: [{ lang: 'en', value: 'What the NVD has' }], metrics: {} } }] } });
  });
  await page.route('https://api.github.com/**', route => route.fulfill({ json: [] }));
  await page.route('https://gif-proxy.cst-498.workers.dev/**', route => route.fulfill({ json: { data: [{ id: 'a', title: 'A cat', images: {} }] } }));
  await page.route(/cloudflare-dns\.com|dns\.google/, route => route.fulfill({ json: { Status: 0 } }));
  await page.route('https://rdap.org/domain/**', (route) => {
    const name = route.request().url().split('/').pop();
    return route.fulfill({ json: { ldhName: name, status: [], events: [], entities: [{ roles: ['registrar'], vcardArray: ['vcard', [['fn', {}, 'text', `A registrar for ${name}`]]] }] } });
  });
  await page.route('https://data.iana.org/rdap/ipv4.json', route => route.fulfill({ json: { services: [[['8.0.0.0/8'], ['https://rdap.arin.net/registry/']]] } }));
  await page.route('https://rdap.arin.net/**', route => route.fulfill({ json: { name: 'NET', entities: [{ roles: ['registrant'], vcardArray: ['vcard', [['kind', {}, 'text', 'org'], ['fn', {}, 'text', 'An owner']]] }] } }));
  await page.route('https://killertools.net/api/my-ip', route => route.fulfill({ json: { address: OWN, asn: 1, provider: 'A provider', city: null, region: null, country: 'US' } }));
  // What is copied is the same in every browser this way
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => Object.assign(window, { copied: text }) } });
  });
});

/** GitHub Pages has no file for an address with a search, and answers with 404.html, which goes on to the front page. */
async function asOnGitHub(page: Page) {
  await page.route(address => TOOLS.some(({ path }) => address.pathname.startsWith(`${path}/`)) || address.pathname.startsWith('/nothing'), (route) => {
    return route.request().isNavigationRequest() ? route.fulfill({ status: 404, contentType: 'text/html', path: 'public/404.html' }) : route.fallback();
  });
}

const field = (page: Page) => page.locator('.tool-content input').first();
const button = (page: Page) => page.getByTestId('share-link');
const copied = (page: Page) => page.evaluate(() => (window as unknown as { copied: string }).copied);

for (const { path, query, shows, button: waits } of TOOLS) {
  test(`${path}: what is looked for is in the address, and its link brings it back`, async ({ page }) => {
    await page.goto(path);
    await page.locator('.tool-title-compact').waitFor();
    await expect(button(page)).toHaveCount(0);
    await field(page).fill(query);
    if (waits) {
      await page.waitForTimeout(600);
      expect(new URL(page.url()).search).toBe('');
      await field(page).press('Enter');
    }
    await button(page).click();
    await expect(button(page)).toHaveAccessibleName('Link copied');
    const link = await copied(page);
    expect(link).toBe(`https://killertools.net${path}/${encodeURIComponent(query).replace(/%3A/g, ':')}`);

    // Somebody else opens it
    await asOnGitHub(page);
    await page.goto(link.replace('https://killertools.net', ''));
    await expect(page).toHaveURL(address => address.pathname === path && address.searchParams.get('q') === query);
    await expect(field(page)).toHaveValue(query);
    await expect(page.locator('.tool-content')).toContainText(shows);
    await expect(page).toHaveTitle(new RegExp(`^${query.replace(/[.&]/g, '\\$&')} · .+ \\| Killer Tools$`));
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://killertools.net${path}`);
  });
}

for (const [address, path, query] of [
  ['/cve-lookup/killerpdf', '/cve-lookup', 'killerpdf'],
  ['/cve-lookup/log4shell', '/cve-lookup', 'log4shell'],
  ['/domain-lookup/example.com', '/domain-lookup', 'example.com'],
  ['/ip-lookup/10.0.0.0/24', '/ip-lookup', '10.0.0.0/24'],
  ['/emoji-picker/thumbs up', '/emoji-picker', 'thumbs up'],
  ['/gif-search/C++', '/gif-search', 'C++'],
  ['/gif-search/C%23', '/gif-search', 'C#'],
  ['/gif-search/error#5', '/gif-search', 'error#5'],
  ['/gif-search/why%3F', '/gif-search', 'why?'],
  ['/gif-search/100%25', '/gif-search', '100%'],
  ['/http-status-codes/не найдено', '/http-status-codes', 'не найдено'],
  [`/http-status-codes/${'x'.repeat(300)}`, '/http-status-codes', 'x'.repeat(200)],
]) {
  test(`a first visit to ${address.slice(0, 40)} looks for it, and Back leaves the page`, async ({ page }) => {
    await asOnGitHub(page);
    await page.goto('/about');
    await page.goto(address);
    await expect(field(page)).toHaveValue(query);
    expect(new URL(page.url()).pathname).toBe(path);
    await page.goBack();
    await expect(page).toHaveURL(/\/about$/);
    await page.goForward();
    await expect(field(page)).toHaveValue(query);
  });
}

test('a search in the path keeps the other fields, and a tool that is not there is still not found', async ({ page }) => {
  await asOnGitHub(page);
  await page.goto('/port-protocol-reference/snmp?protocol=UDP');
  await expect(field(page)).toHaveValue('snmp');
  await expect(page.getByRole('button', { name: 'UDP', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await button(page).click();
  expect(await copied(page)).toBe('https://killertools.net/port-protocol-reference/snmp?protocol=UDP');
  await page.goto('/nothing/log4shell');
  await expect(page.locator('.n-layout.content')).toContainText('404');
});

for (const { path, shows } of TOOLS) {
  test(`${path}: the small line shows a search of its own, and it works`, async ({ page }) => {
    await page.goto(path);
    const link = page.locator('.search-tip a');
    const address = (await link.textContent())!.trim();
    expect(address).toMatch(new RegExp(`^killertools\\.net${path}/[^/]+$`));
    await link.click();
    await expect(field(page)).toHaveValue(address.split('/').pop()!);
    expect(new URL(page.url()).pathname).toBe(path);
    await expect(page.locator('.tool-content')).toContainText(path === '/mac-address-lookup' ? 'Apple, Inc.' : shows);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  });
}

test('Back and Forward go through the searches, and typing in a filter leaves no steps behind', async ({ page }) => {
  await page.goto('/domain-lookup');
  for (const name of ['first.example', 'second.example']) {
    await field(page).fill(name);
    await field(page).press('Enter');
    await expect(page.locator('.tool-content')).toContainText(`A registrar for ${name}`);
  }
  await page.goBack();
  await expect(field(page)).toHaveValue('first.example');
  await expect(page.locator('.tool-content')).toContainText('A registrar for first.example');
  await page.goBack();
  await expect(field(page)).toHaveValue('');
  await expect(page.locator('.tool-content')).not.toContainText('A registrar for');
  await page.goForward();
  await expect(page.locator('.tool-content')).toContainText('A registrar for first.example');

  await page.goto('/http-status-codes');
  const steps = await page.evaluate(() => history.length);
  await field(page).pressSequentially('404', { delay: 500 });
  await expect(page).toHaveURL(/\?q=404$/);
  expect(await page.evaluate(() => history.length)).toBe(steps);
});

test('the filters have short names, and what a filter can\'t be is left out', async ({ page }) => {
  await page.goto('/port-protocol-reference?protocol=UDP&dangerous=yes');
  await expect(page.getByRole('button', { name: 'UDP', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Dangerous only' })).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/port-protocol-reference?protocol=nonsense&dangerous=perhaps');
  await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page)).toHaveCount(0);
  await page.goto('/cve-lookup?q=lodash&range=all&sort=oldest&severity=HIGH&year=1066');
  await expect(page.locator('.cv-dropdown').first()).toContainText('All time');
});

test('somebody\'s own address goes into a link by the button only', async ({ page }) => {
  await page.goto('/ip-lookup?q=8.8.8.8');
  await page.locator('[data-test-id="ip-own"]').click();
  await expect(page.locator('[data-test-id="ip-address"]').last()).toContainText(OWN);
  await page.waitForTimeout(600);
  expect(page.url()).not.toContain('?');
  expect(await page.title()).not.toContain(OWN);
  await button(page).click();
  expect(await copied(page)).toBe(`https://killertools.net/ip-lookup/${OWN}`);
  expect(page.url()).not.toContain(OWN);
});

test('the visit counter doesn\'t hear what somebody looked for', async ({ page }) => {
  await page.goto('/http-status-codes?q=404');
  await expect(page).toHaveTitle(/^404 · /);
  const counter = page.locator('script[data-website-id]');
  await expect(counter).toHaveAttribute('data-exclude-search', 'true');
  const name = await counter.getAttribute('data-before-send');
  const sent = await page.evaluate(name => (window as any)[name!]('event', { title: document.title, url: '/http-status-codes' }), name);
  expect(sent).toEqual({ title: 'HTTP status codes | Killer Tools', url: '/http-status-codes' });
});

// Neither of the site's two counters may record a search, as public/privacy/index.html says. Umami is in index.html, and
// Cloudflare puts its own at the end of every page, 404.html too. These two take their places. They report everything a
// script can see, whenever something changes, and nothing of it leaves the test.
const UMAMI = `
  const before = window[document.currentScript.dataset.beforeSend];
  const tell = () => { const visit = before('event', { url: location.href.split('?')[0], referrer: document.referrer, title: document.title }); visit && fetch('/caught/umami', { method: 'POST', body: JSON.stringify(visit) }); };
  const own = history.replaceState;
  tell();
  history.replaceState = function (...how) { own.apply(this, how); tell(); };
  addEventListener('load', tell);`;
const CLOUDFLARE = `
  const landed = location.pathname;
  const tell = () => fetch('/caught/cloudflare', { method: 'POST', keepalive: true, body: JSON.stringify({ url: location.href, landed, referrer: document.referrer, loaded: performance.getEntriesByType('navigation')[0]?.name }) });
  const own = history.replaceState;
  tell();
  history.replaceState = function (...how) { own.apply(this, how); tell(); };
  addEventListener('load', tell);
  addEventListener('pagehide', tell);`;

for (const address of ['/cve-lookup/zebra', '/domain-lookup/zebra.example', '/http-status-codes/zebra/stripes?protocol=x#zebra', '/cve-lookup?q=zebra', '/cve-lookup/?q=zebra']) {
  test(`neither visit counter gets the search of ${address}`, async ({ page }) => {
    const caught: { by: string, report: Record<string, string> }[] = [];
    await page.unroute('https://koya.thekiller.net/**');
    await page.route('https://koya.thekiller.net/script.js', route => route.fulfill({ contentType: 'text/javascript', body: UMAMI }));
    await page.route('https://static.cloudflareinsights.com/**', route => route.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: CLOUDFLARE }));
    await page.route('**/caught/*', (route) => {
      caught.push({ by: route.request().url().split('/').pop()!, report: route.request().postDataJSON() });
      return route.fulfill({ status: 204 });
    });
    await page.route(url => url.host === 'localhost:5050', async (route) => {
      if (!route.request().isNavigationRequest()) {
        return route.fallback();
      }
      const missing = /^\/[^/]+\/[^/]/.test(new URL(route.request().url()).pathname);
      const html = readFileSync(missing ? 'public/404.html' : 'dist/index.html', 'utf8');
      return route.fulfill({ status: missing ? 404 : 200, contentType: 'text/html', body: html.replace('</body>', '<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" crossorigin="anonymous"></script></body>') });
    });
    await page.goto(address);
    await expect(field(page)).toHaveValue(/^zebra/);
    await page.waitForLoadState('load');
    await expect.poll(() => new Set(caught.map(({ by }) => by)).size).toBe(2);
    await page.waitForTimeout(500);

    const tool = `/${address.split(/[/?]/)[1]}`;
    for (const { by, report } of caught) {
      // Cloudflare doesn't log what comes after a question mark (developers.cloudflare.com/web-analytics/faq)
      const kept = JSON.stringify(Object.values(report).map(value => (by === 'cloudflare' ? value.split('?')[0] : value)));
      expect(kept, by).not.toContain('zebra');
      expect(new URL(report.url).pathname.replace(/\/$/, ''), by).toBe(tool);
    }
    expect(caught.filter(({ by }) => by === 'umami')).toHaveLength(1);
  });
}

test('the visit counter hears of one visit to the tool from a short link, and nothing of the search', async ({ page }) => {
  await asOnGitHub(page);
  await page.goto('/http-status-codes/404');
  await expect(field(page)).toHaveValue('404');
  const sent = await page.evaluate(() => {
    const at = (path: string) => location.origin + path;
    const visit = (url: string, referrer = '', type = 'event', name?: string) => (window as any).ktCount(type, { title: 'x', url: at(url), referrer, name });
    return [
      visit('/cve-lookup/secret/word#more', 'https://www.reddit.com/r/KillerTools/comments/1'),
      visit('/cve-lookup', at('/cve-lookup/secret')),
      visit('/cve-lookup/secret', '', 'performance'),
      visit('/cve-lookup/secret', '', 'event', 'a click'),
      visit('/gif-search//secret', at('/cve-lookup/secret%20word')),
      visit('/setup'),
    ].map(visit => visit && [visit.url, visit.referrer].map(address => address.replace(location.origin, '')));
  });
  expect(sent).toEqual([
    ['/cve-lookup', 'https://www.reddit.com/r/KillerTools/comments/1'],
    null,
    ['/cve-lookup', ''],
    ['/cve-lookup', ''],
    ['/gif-search', '/cve-lookup'],
    ['/setup', ''],
  ]);
});
