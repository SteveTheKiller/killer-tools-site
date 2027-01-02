import { readdirSync, readFileSync } from 'node:fs';
import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import { parse } from 'yaml';
import { useToolStore } from '@/tools/tools.store';
import { useCommandPaletteStore } from './command-palette.store';

// The test reads the language files itself. The tools' own translate() doesn't matter here.
vi.mock('@intlify/unplugin-vue-i18n/messages', () => ({ default: {} }));

const languages = readdirSync('locales').filter(file => file.endsWith('.yml')).map(file => file.slice(0, -4));
const messages = Object.fromEntries(languages.map(language => [language, parse(readFileSync(`locales/${language}.yml`, 'utf8'))]));

function openSearch(locale: string) {
  const i18n = createI18n({ legacy: false, locale, fallbackLocale: 'en', messages, missingWarn: false, fallbackWarn: false });
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: {} }] });
  let stores!: { palette: ReturnType<typeof useCommandPaletteStore>, tools: ReturnType<typeof useToolStore> };
  mount({
    setup() {
      stores = { palette: useCommandPaletteStore(), tools: useToolStore() };
      return () => null;
    },
  }, { global: { plugins: [i18n, createPinia(), router] } });
  return { ...stores, i18n };
}

function pagesFor(palette: ReturnType<typeof useCommandPaletteStore>, prompt: string) {
  palette.searchPrompt = prompt;
  return (palette.filteredSearchResult.Pages ?? []).map(option => option.to);
}

describe('search for KillerSetup', () => {
  it.each(languages)('finds the /setup page by the English words and the words of %s', (language) => {
    const { palette } = openSearch(language);
    const own: string[] = messages[language].tools.setup.search.split(', ');
    expect(own.length).toBeGreaterThanOrEqual(3);

    for (const word of ['setup', 'KillerSetup', 'install', 'installer', messages[language].pages.mcp.install, ...own]) {
      expect(pagesFor(palette, word), word).toContain('/setup');
    }
  });

  it('follows a change of language', () => {
    const { palette, i18n } = openSearch('en');
    i18n.global.locale.value = 'ja';
    expect(pagesFor(palette, 'インストール')).toContain('/setup');
  });

  it.each([
    ['an Android phone', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36'],
    ['an iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'],
  ])('finds nothing of it on %s, and the other pages still', (_, userAgent) => {
    const agent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
    const { palette } = openSearch('en');
    for (const word of ['setup', 'KillerSetup', 'install']) {
      expect(pagesFor(palette, word), word).not.toContain('/setup');
    }
    expect(pagesFor(palette, 'about')).toContain('/about');
    agent.mockRestore();
  });

  it('is not listed as an app', () => {
    const { tools } = openSearch('en');
    expect(tools.tools.map(tool => tool.path)).not.toContain('/setup');
  });
});
