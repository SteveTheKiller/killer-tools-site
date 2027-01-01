import { readdirSync, readFileSync } from 'node:fs';
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import { parse } from 'yaml';
import { sentences } from '@/utils/sentences';
import { setupForLinux } from '@/utils/setupForLinux';
import Setup from './Setup.vue';

vi.mock('@unhead/vue', () => ({ useHead: () => {} }));
vi.mock('@/components/SetupFilm.vue', () => ({ default: { template: '<div />' } }));
const copied = vi.hoisted((): string[] => []);
vi.mock('@/composable/copy', () => ({ useCopy: () => ({ copy: (text: string) => copied.push(text) }) }));
// Outside a browser, the pictures in public can't be loaded.
vi.mock('/brand/killersetup-whole-dark.png', () => ({ default: '' }));
vi.mock('/brand/killersetup-whole-light.png', () => ({ default: '' }));
vi.mock('/brand/mcp.png?v=c4ff5c1a', () => ({ default: '' }));
vi.mock('/brand/killersetup.png?v=16aaf0a3', () => ({ default: '' }));

const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
const FEDORA = 'Mozilla/5.0 (X11; Fedora; Linux x86_64; rv:150.0) Gecko/20100101 Firefox/150.0';
const LINUX = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36';

async function open(address: string, agent = WINDOWS) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(agent);
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/setup', component: {} }, { path: '/mcp', component: {} }] });
  await router.push(address);
  const page = mount(Setup, {
    attachTo: document.body,
    global: { plugins: [router, createI18n({ legacy: false, locale: 'en', missingWarn: false, fallbackWarn: false })] },
  });
  await flushPromises();
  return page;
}

type Page = Awaited<ReturnType<typeof open>>;
const button = (page: Page) => page.find('.page-get').attributes('href')!.split('#')[1];
const chosen = (page: Page, panel: string) => page.find(`#${panel} [aria-selected=true]`).attributes('id')!.split('-').pop();
const choose = (page: Page, name: string) => page.find(`[role=tab][id$="-${name}"]`).trigger('click');
const commands = (page: Page, panel: string) => page.findAll(`#${panel} code`).map(code => code.text());

const scrolledTo: string[] = [];

describe('setup page', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    scrolledTo.length = 0;
    Element.prototype.scrollIntoView = function () {
      scrolledTo.push(this.id);
    };
  });
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ['/setup', WINDOWS, 'windows', 'deb', 'Windows'],
    ['/setup', LINUX, 'deb', 'deb', 'Linux'],
    ['/setup', FEDORA, 'rpm', 'rpm', 'Linux'],
    ['/setup', MAC, 'windows', 'deb', 'Windows'],
    ['/setup', ANDROID, 'windows', 'deb', 'Windows'],
    ['/setup?system=ubuntu', LINUX, 'deb', 'deb', 'Linux'],
    ['/setup?system=opensuse', LINUX, 'rpm', 'rpm', 'Linux'],
    ['/setup?system=other', MAC, 'windows', 'deb', 'Windows'],
    ['/setup#deb', WINDOWS, 'windows', 'deb', 'Windows'],
    ['/setup#rpm', WINDOWS, 'windows', 'rpm', 'Windows'],
    ['/setup#appimage', FEDORA, 'appimage', 'appimage', 'Linux'],
  ])('%s opened with %s', async (address, agent, download, file, commandLine) => {
    const page = await open(address, agent);
    expect(button(page)).toBe(download);
    expect(chosen(page, 'linux')).toBe(file);
    expect(chosen(page, 'command-line')).toBe(commandLine);
  });

  it.each(['windows', 'linux', 'command-line', 'apps', 'deb', 'rpm', 'appimage'])('goes to #%s when the address names it', async (id) => {
    await open(`/setup#${id}`);
    expect(scrolledTo).toEqual([id]);
  });

  it('stays at the top when the address names nothing', async () => {
    await open('/setup');
    expect(scrolledTo).toEqual([]);
  });

  it('offers the other system as a link', async () => {
    expect((await open('/setup')).find('.page-other').attributes('href')).toBe('/setup#linux');
    expect((await open('/setup', LINUX)).find('.page-other').attributes('href')).toBe('https://killertools.net/setup/download#windows');
  });

  it.each([WINDOWS, LINUX])('opens downloads in a new tab, and its own sections in the same one: %s', async (agent) => {
    const links = (await open('/setup', agent)).findAll('a');
    const downloads = links.filter(link => link.attributes('href')?.includes('/setup/download'));
    expect(downloads).toHaveLength(agent === LINUX ? 3 : 2);
    for (const link of downloads) {
      expect(link.attributes()).toMatchObject({ target: '_blank', rel: 'noopener' });
    }
    const sections = links.filter(link => link.attributes('href')?.startsWith('/setup#'));
    expect(sections.map(link => link.attributes('target'))).toEqual(agent === LINUX ? [] : [undefined]);
  });

  it('names the Linux button in every language', () => {
    expect(Object.keys(setupForLinux).sort()).toEqual(readdirSync('locales').filter(file => file.endsWith('.yml')).map(file => file.slice(0, -4)).sort());
  });

  // The three facts are sentences taken from longer texts by their place, so every language needs the same sentences.
  it.each(readdirSync('locales').filter(file => file.endsWith('.yml')))('has every fact in %s', (file) => {
    const { setup } = parse(readFileSync(`locales/${file}`, 'utf8')).pages;
    const count = (key: string) => sentences(setup[key], file.slice(0, -4)).length;
    expect(['winIntro', 'winNotes', 'linuxIntro', 'linuxNote'].map(count)).toEqual([3, 3, 2, 2]);
  });

  it.each([WINDOWS, LINUX])('says at the top that it connects KillerMCP to the AI apps: %s', async (agent) => {
    const facts = (await open('/setup', agent)).findAll('.page-top-name ~ * li, .page-top li').map(fact => fact.text());
    expect(facts).toContain('pages.setup.aiApps');
  });

  it.each(readdirSync('locales').filter(file => file.endsWith('.yml')))('has the AI apps in one sentence in %s', (file) => {
    const { aiApps } = parse(readFileSync(`locales/${file}`, 'utf8')).pages.setup;
    expect(aiApps).toContain('KillerMCP');
    expect(sentences(aiApps, file.slice(0, -4))).toHaveLength(1);
  });

  it('shows the commands of the chosen file only', async () => {
    const page = await open('/setup#deb');
    expect(commands(page, 'linux').join()).not.toMatch(/dnf|zypper|AppImage/);
    await choose(page, 'rpm');
    expect(commands(page, 'linux').join()).not.toMatch(/apt|AppImage/);
    expect(commands(page, 'linux')).toHaveLength(4);
    await choose(page, 'appimage');
    expect(commands(page, 'linux')).toEqual(['chmod +x KillerSetup-x86_64.AppImage./KillerSetup-x86_64.AppImage']);
  });

  it('shows the command line of the chosen system only', async () => {
    const page = await open('/setup#command-line');
    expect(commands(page, 'command-line').filter(command => command.startsWith('.\\KillerSetup.exe'))).toHaveLength(4);
    await choose(page, 'Linux');
    expect(commands(page, 'command-line').join()).not.toMatch(/\.exe|--app|--everyone/);
  });

  it('copies the Windows commands with the pipe that makes PowerShell wait', async () => {
    const page = await open('/setup#command-line');
    await page.find('#command-line .command-copy').trigger('click');
    expect(copied.pop()).toBe('.\\KillerSetup.exe install KillerPDF KillerScan | Out-Host');
    await choose(page, 'Linux');
    await page.find('#command-line .command-copy').trigger('click');
    expect(copied.pop()).toBe('killersetup install KillerPDF KillerScan');
  });

  it('marks the likely file only when the system is known', async () => {
    expect((await open('/setup?system=fedora', LINUX)).findAll('.setup-likely')).toHaveLength(1);
    expect((await open('/setup', LINUX)).findAll('.setup-likely')).toHaveLength(0);
  });

  it('downloads through addresses the forwarding page knows', async () => {
    const forward = readFileSync('public/setup/download/index.html', 'utf8');
    const page = await open('/setup');
    for (const file of ['windows', 'deb', 'rpm', 'appimage']) {
      if (file !== 'windows') {
        await choose(page, file);
      }
      const download = page.find(`#${file === 'windows' ? 'windows' : 'linux'} .setup-download`);
      expect(download.attributes('href')).toBe(`https://killertools.net/setup/download#${file}`);
      expect(forward).toContain(`id="${file}" href="https://github.com/SteveTheKiller/KillerSetup/releases/latest/download/KillerSetup`);
    }
  });
});
