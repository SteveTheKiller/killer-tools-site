import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import { parse } from 'yaml';
import { sentences } from '@/utils/sentences';
import Mcp from './Mcp.vue';

vi.mock('@unhead/vue', () => ({ useHead: () => {} }));
vi.mock('@/composable/copy', () => ({ useCopy: () => ({ copy: () => {} }) }));
// Outside a browser, the pictures in public can't be loaded.
vi.mock('/brand/mcp.png?v=c4ff5c1a', () => ({ default: '' }));
vi.mock('/brand/killermcp-setup.webp', () => ({ default: '' }));
vi.mock('/brand/killersetup.png?v=16aaf0a3', () => ({ default: '' }));

const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
const FEDORA = 'Mozilla/5.0 (X11; Fedora; Linux x86_64; rv:150.0) Gecko/20100101 Firefox/150.0';
const LINUX = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36';
const scrolledTo: string[] = [];

async function open(address: string, agent = WINDOWS) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(agent);
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/setup', component: {} }, { path: '/mcp', component: {} }] });
  await router.push(address);
  const page = mount(Mcp, {
    attachTo: document.body,
    global: { plugins: [router, createI18n({ legacy: false, locale: 'en', missingWarn: false, fallbackWarn: false })] },
  });
  await flushPromises();
  return page;
}

describe('mcp page', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    scrolledTo.length = 0;
    vi.stubGlobal('fetch', async () => ({ ok: false }));
    Element.prototype.scrollIntoView = function () {
      scrolledTo.push(this.id);
    };
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([
    [WINDOWS, 'killermcp', 'Windows 10/11 x64'],
    [LINUX, 'deb', 'KillerSetup-linux-amd64.deb'],
    [FEDORA, 'rpm', 'KillerSetup-linux-x86_64.rpm'],
  ])('offers the file for %s in a new tab', async (agent, file, line) => {
    const page = await open('/mcp', agent);
    expect(page.find('.page-get').attributes('href')).toBe(`https://killertools.net/setup/download#${file}`);
    expect(page.find('.page-get').text()).toContain(line);
    const downloads = page.findAll('a').filter(link => link.attributes('href')?.includes('/setup/download'));
    expect(downloads).toHaveLength(agent === WINDOWS ? 3 : 4);
    for (const link of downloads) {
      expect(link.attributes()).toMatchObject({ target: '_blank', rel: 'noopener' });
    }
  });

  // People have links to these, from the time when the page had tabs.
  it.each(['install', 'windows', 'linux', 'hosted', 'connections', 'tools', 'apps', 'privacy', 'data', 'limits', 'architecture', 'discovery', 'processes'])('goes to #%s when the address names it', async (id) => {
    await open(`/mcp#${id}`);
    expect(scrolledTo).toEqual([id]);
  });

  // An app's name has its own colors on every page, whatever the site's theme and accent are.
  it('shows the name as its own picture, one for dark themes and one for Light', async () => {
    const pictures = (await open('/mcp')).findAll('h1 img');
    expect(pictures.map(picture => [picture.classes()[0], picture.attributes('alt')])).toEqual([['on-dark', 'KillerMCP'], ['on-light', 'KillerMCP']]);
    const files = pictures.map(picture => picture.attributes('src')!.replace(/\?v=\d+$/, ''));
    expect(files.map(file => file.replace(/-\d+w/, ''))).toEqual(['/brand/killermcp-whole-dark.png', '/brand/killermcp-whole-light.png']);
    expect(files.filter(file => !existsSync(`public${file}`))).toEqual([]);
  });

  it.each(readdirSync('locales').filter(file => file.endsWith('.yml')))('says what KillerMCP 2.1.0 added in %s', (file) => {
    const { can, data, intro } = parse(readFileSync(`locales/${file}`, 'utf8')).pages.mcp;
    // IP addresses and internet speed, PDFs from HTML files, and connecting AI apps
    expect(can.i11).toContain('IP');
    expect(can.i12).toMatch(/Windows.*HTML.*PDF|HTML.*Windows.*PDF|HTML.*PDF.*Windows/);
    expect(can.i13).toBeTruthy();
    expect(sentences(intro, file.slice(0, -4))).toHaveLength(4);
    // Who gets what: the DNS comparison asks Google, and the speed test runs to Cloudflare
    expect(data.online).toContain('Googl');
    expect(data.online.match(/Cloudflare/g)).toHaveLength(3);
  });

  it('lists everything it has a text for', async () => {
    const { can } = parse(readFileSync('locales/en.yml', 'utf8')).pages.mcp;
    expect((await open('/mcp')).findAll('#tools .mcp-list li')).toHaveLength(Object.keys(can).filter(key => /^i\d+$/.test(key)).length);
  });

  // The top of the page uses the first sentence of longer texts.
  it.each(readdirSync('locales').filter(file => file.endsWith('.yml')))('has the first sentences in %s', (file) => {
    const { mcp } = parse(readFileSync(`locales/${file}`, 'utf8')).pages;
    const count = (text: string) => sentences(text, file.slice(0, -4)).length;
    expect([mcp.description, mcp.cov.installedBody, mcp.setup.linuxIntro].map(count)).toEqual([2, 3, 2]);
  });
});
