import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eightRules } from '@/eight-colors';
import { exposure, EXPOSURE_TEXT } from '@/exposure';
import { FIRST_LOOK } from '@/first-look';
import { accentTriple } from '@/themes';

const page = readFileSync('public/setup/download/index.html', 'utf8');
const script = readFileSync('public/setup/forward.js', 'utf8');
const style = readFileSync('public/setup/forward.css', 'utf8');
const languages = readdirSync('locales').filter(file => file.endsWith('.yml')).map(file => file.slice(0, -4));

const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
const FEDORA = 'Mozilla/5.0 (X11; Fedora; Linux x86_64; rv:150.0)';
const LINUX = 'Mozilla/5.0 (X11; Linux x86_64)';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; Pixel 9)';
const files = 'https://github.com/SteveTheKiller/KillerSetup/releases/latest/download/';

let opened: Document;
let root: HTMLElement;
const text = (id: string) => opened.getElementById(id)!.textContent;

// Opens the page the way a browser does, and says where it went.
function open(hash: string, { agent = WINDOWS, browser = ['en-US'], saved = {} as Record<string, string> } = {}) {
  opened = new DOMParser().parseFromString(page, 'text/html');
  root = opened.documentElement;
  const went: string[] = [];
  // eslint-disable-next-line no-new-func
  new Function('document', 'location', 'navigator', 'localStorage', script)(
    opened,
    { hash, replace: (address: string) => went.push(address) },
    { userAgent: agent, languages: browser },
    { getItem: (name: string) => saved[name] ?? null },
  );
  opened.dispatchEvent(new Event('DOMContentLoaded'));
  return went;
}

describe('setup download page', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it.each([
    ['#windows', LINUX, 'KillerSetup.exe', 'Windows'],
    ['', WINDOWS, 'KillerSetup.exe', 'Windows'],
    ['#killermcp', WINDOWS, 'KillerSetup-KillerMCP.exe', 'Windows'],
    ['#deb', WINDOWS, 'KillerSetup-linux-amd64.deb', 'Ubuntu, Debian'],
    ['#rpm', FEDORA, 'KillerSetup-linux-x86_64.rpm', 'Fedora, openSUSE'],
    ['#appimage', MAC, 'KillerSetup-x86_64.AppImage', 'Linux'],
  ])('starts the file of "%s" on %s', (hash, agent, name, system) => {
    expect(open(hash, { agent })).toEqual([files + name]);
    expect(text('started')).toBe('Your download has started.');
    expect(text('name')).toBe(name);
    expect(text('system')).toBe(system);
    const others = [...opened.querySelectorAll<HTMLAnchorElement>('.files a')].map(link => link.href);
    expect(others).toHaveLength(3);
    expect(others).not.toContain(files + name);
  });

  it.each([
    ['', FEDORA, 'fedora'],
    ['', LINUX, 'linux'],
    ['#other', ANDROID, 'other'],
    ['', MAC, 'other'],
  ])('goes to the setup page for "%s" on %s', (hash, agent, system) => {
    expect(open(hash, { agent })).toEqual([`/setup/?system=${system}`]);
  });

  it('shows the link to the same file after five seconds', () => {
    open('#rpm');
    expect(text('retry')).toBe('If it hasn\'t started, click here.');
    expect(opened.querySelector<HTMLAnchorElement>('#retry a')!.href).toBe(`${files}KillerSetup-linux-x86_64.rpm`);
    vi.advanceTimersByTime(4900);
    expect(root.hasAttribute('data-waited')).toBe(false);
    vi.advanceTimersByTime(200);
    expect(root.hasAttribute('data-waited')).toBe(true);
  });

  it.each([
    [{ locale: 'de' }, ['fr-FR'], 'de'],
    [{}, ['fr-CA', 'en'], 'fr'],
    [{}, ['nb-NO'], 'no'],
    [{}, ['zh-HK'], 'zh-TW'],
    [{}, ['zh-CN'], 'zh'],
    [{}, ['xx', 'ar-EG'], 'ar'],
    [{}, ['xx'], 'en'],
  ])('with %o saved and a browser in %o speaks %s', (saved, browser, lang) => {
    open('#deb', { browser, saved });
    expect(root.lang).toBe(lang);
    expect(root.dir).toBe(lang === 'ar' ? 'rtl' : 'ltr');
  });

  it.each(languages)('has its own words in %s', (locale) => {
    open('#deb', { saved: { locale } });
    expect(root.lang).toBe(locale);
    const words = [text('started'), text('retry'), text('others'), opened.querySelector('#retry a')!.textContent];
    expect(words.every(Boolean)).toBe(true);
    if (locale !== 'en') {
      expect(words).not.toContain('Your download has started.');
      expect(words).not.toContain('Other downloads');
    }
  });

  it('wears the saved theme and accent', () => {
    open('#deb', { saved: { 'kt-theme': 'dark', 'kt-av': '#112233|#000000|17, 34, 51|#445566', 'kt-grain': 'false' } });
    expect(root.dataset).toMatchObject({ ktTheme: 'dark', ktGrain: 'off' });
    expect(root.style.getPropertyValue('--accent')).toBe('#112233');
  });

  it.each([
    ['blood', undefined, 'red'],
    ['greed', undefined, 'green'],
    ['cyanotic', undefined, 'blue'],
    ['greed', 'purple', 'green'],
    ['bruised', 'purple', 'purple'],
    ['bruised', undefined, 'red'],
  ])('shows %s with the color %s saved as Bruised in %s', (theme, color, shown) => {
    // kt-av is what Dark left behind
    open('#deb', { saved: { 'kt-theme': theme, 'kt-av': '#E8962C|#ba7823|232, 150, 44|#5E3B16', ...(color && { 'kt-br-accent': color }) } });
    expect(root.dataset).toMatchObject({ ktTheme: 'bruised', ktAccent: shown });
    expect(root.style.getPropertyValue('--accent')).toBe('');
  });

  it.each([
    [undefined, 'teal'],
    ['orange', 'orange'],
  ])('shows Sepulchre with the color %s saved in %s', (color, shown) => {
    open('#deb', { saved: { 'kt-theme': 'sepulchre', 'kt-br-accent': 'purple', 'kt-av': '#E8962C|#ba7823|232, 150, 44|#5E3B16', ...(color && { 'kt-se-accent': color }) } });
    expect(root.dataset).toMatchObject({ ktTheme: 'sepulchre', ktAccent: shown });
    expect(root.style.getPropertyValue('--accent')).toBe('');
  });

  it.each([
    [undefined, 'purple'],
    ['green', 'green'],
  ])('shows Mourning with the color %s saved in %s', (color, shown) => {
    open('#deb', { saved: { 'kt-theme': 'mourning', 'kt-se-accent': 'red', ...(color && { 'kt-mo-accent': color }) } });
    expect(root.dataset).toMatchObject({ ktTheme: 'mourning', ktAccent: shown });
  });

  it.each([
    ['delirium', undefined, 'red'],
    ['delirium', 'blue', 'blue'],
    ['malaise', undefined, 'teal'],
    ['malaise', 'blue', 'teal'],
    ['ectoplasm', undefined, 'purple'],
  ])('shows %s with the color %s saved as Delirium in %s', (theme, color, shown) => {
    open('#deb', { saved: { 'kt-theme': theme, 'kt-br-accent': 'green', ...(color && { 'kt-de-accent': color }) } });
    expect(root.dataset).toMatchObject({ ktTheme: 'delirium', ktAccent: shown });
  });

  it('has the colors of the site', () => {
    const site = `${readFileSync('src/App.vue', 'utf8')}\n${eightRules()}`;
    const value = (css: string, name: string) => css.match(new RegExp(`${name}: ([^;]+);`))?.[1];
    const themes = [...site.matchAll(/^html\[data-kt-theme='(\w+(?:'\]\[data-kt-accent='\w+)?)'\]\s*(\{ --kt-bg: .*\})$/gm)];
    // Five themes, and Bruised, Mourning, Delirium and Sepulchre in eight colors each
    expect(themes).toHaveLength(37);
    for (const [, theme, colors] of themes) {
      const own = style.split('\n').find(line => line.startsWith(`html[data-kt-theme='${theme}'] { --bg: `))!;
      for (const [name, theirs] of [['--bg', '--kt-bg'], ['--accent', '--kt-accent'], ['--accent-rgb', '--kt-accent-rgb'], ['--rail-text', '--kt-rail-text'], ['--grain', '--kt-grain-img']]) {
        expect(value(own, name), `${theme} ${name}`).toBe(value(colors, theirs));
      }
    }
    const first = style.match(/^:root (\{ --bg: .*\})$/m)![1];
    expect(FIRST_LOOK).toEqual({ theme: 'exposure', accent: 'orange' });
    expect(value(first, '--bg')).toBe(exposure.orange.page);
    expect(value(first, '--accent')).toBe(accentTriple(FIRST_LOOK.theme, FIRST_LOOK.accent)!.base);
    // Exposure's own words are only for a first visit, because the other themes take theirs from :root
    expect(value(first, '--text')).toBe('rgba(255, 255, 255, .85)');
    expect(style).toContain(`\n:root:not([data-kt-theme]) { --text: ${EXPOSURE_TEXT}; }`);
  });
});
