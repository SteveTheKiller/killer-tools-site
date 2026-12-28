import { readFileSync } from 'node:fs';
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import Setup from './Setup.vue';

vi.mock('@unhead/vue', () => ({ useHead: () => {} }));
vi.mock('@/components/SetupFilm.vue', () => ({ default: { template: '<div />' } }));
const copied = vi.hoisted((): string[] => []);
vi.mock('@/composable/copy', () => ({ useCopy: () => ({ copy: (text: string) => copied.push(text) }) }));
// Outside a browser, the pictures in public can't be loaded.
vi.mock('/brand/killersetup-icon.png?v=2e20b531', () => ({ default: '' }));
vi.mock('/brand/killersetup-wordmark-dark.png', () => ({ default: '' }));
vi.mock('/brand/killersetup-wordmark-light.png', () => ({ default: '' }));
vi.mock('/brand/mcp.png?v=c11f3506', () => ({ default: '' }));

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
const openTab = (page: Page) => page.find('[role=tab][aria-selected=true]').attributes('aria-controls');
const chosen = (page: Page, panel: string) => (page.find(`#${panel} input:checked`).element as HTMLInputElement).value;
const commands = (page: Page, panel: string) => page.findAll(`#${panel} code`).map(code => code.text());

describe('setup page', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    Element.prototype.scrollIntoView = () => {};
    Element.prototype.scrollBy = () => {};
  });
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ['/setup', WINDOWS, 'windows', 'deb', 'Windows'],
    ['/setup', LINUX, 'linux', 'deb', 'Linux'],
    ['/setup', FEDORA, 'linux', 'rpm', 'Linux'],
    ['/setup', MAC, 'windows', 'deb', 'Windows'],
    ['/setup', ANDROID, 'windows', 'deb', 'Windows'],
    ['/setup?system=ubuntu', LINUX, 'linux', 'deb', 'Linux'],
    ['/setup?system=opensuse', LINUX, 'linux', 'rpm', 'Linux'],
    ['/setup?system=other', MAC, 'windows', 'deb', 'Windows'],
    ['/setup#deb', WINDOWS, 'linux', 'deb', 'Windows'],
    ['/setup#rpm', WINDOWS, 'linux', 'rpm', 'Windows'],
    ['/setup#appimage', FEDORA, 'linux', 'appimage', 'Linux'],
    ['/setup#windows', LINUX, 'windows', 'deb', 'Linux'],
    ['/setup#command-line', LINUX, 'command-line', 'deb', 'Linux'],
    ['/setup#apps', WINDOWS, 'apps', 'deb', 'Windows'],
  ])('%s opened with %s', async (address, agent, tab, file, commandLine) => {
    const page = await open(address, agent);
    expect(openTab(page)).toBe(tab);
    expect(chosen(page, 'linux')).toBe(file);
    expect(chosen(page, 'command-line')).toBe(commandLine);
  });

  it('shows the commands of the chosen file only', async () => {
    const page = await open('/setup#deb');
    expect(commands(page, 'linux').join()).not.toMatch(/dnf|zypper|AppImage/);
    await page.find('#rpm input').setValue();
    expect(commands(page, 'linux').join()).not.toMatch(/apt|AppImage/);
    expect(commands(page, 'linux')).toHaveLength(4);
    await page.find('#appimage input').setValue();
    expect(commands(page, 'linux')).toEqual(['chmod +x KillerSetup-x86_64.AppImage./KillerSetup-x86_64.AppImage']);
  });

  it('shows the command line of the chosen system only', async () => {
    const page = await open('/setup#command-line');
    expect(commands(page, 'command-line').filter(command => command.startsWith('.\\KillerSetup.exe'))).toHaveLength(4);
    await page.find('#command-line input[value=Linux]').setValue();
    expect(commands(page, 'command-line').join()).not.toMatch(/\.exe|--app|--everyone/);
  });

  it('copies the Windows commands with the pipe that makes PowerShell wait', async () => {
    const page = await open('/setup#command-line');
    await page.find('#command-line .command-copy').trigger('click');
    expect(copied.pop()).toBe('.\\KillerSetup.exe install KillerPDF KillerScan | Out-Host');
    await page.find('#command-line input[value=Linux]').setValue();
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
        await page.find(`#${file} input`).setValue();
      }
      const button = page.find(`#${file === 'windows' ? 'windows' : 'linux'} .setup-download`);
      expect(button.attributes('href')).toBe(`https://killertools.net/setup/download#${file}`);
      expect(forward).toContain(`id="${file}" href="https://github.com/SteveTheKiller/KillerSetup/releases/latest/download/KillerSetup`);
    }
  });
});
