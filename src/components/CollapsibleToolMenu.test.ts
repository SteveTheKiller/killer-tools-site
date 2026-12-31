import { readFileSync } from 'node:fs';
import { flushPromises, mount } from '@vue/test-utils';
import { NMenu } from 'naive-ui';
import { createPinia } from 'pinia';
import { describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import { toolsByCategory } from '@/tools';
import CollapsibleToolMenu from './CollapsibleToolMenu.vue';

vi.mock('@/plugins/i18n.plugin', () => ({ translate: (key: string) => key }));

// KillerSetup shows the apps in this order.
const order = ['killerpdf', 'killernotes', 'killerscan', 'killershell', 'killendar', 'killerbench', 'killershot'];

describe('the Killer apps in the sidebar', () => {
  it('stand in KillerSetup\'s order, with KillerMCP last', async () => {
    localStorage.setItem('menu-tool-option:collapsed-categories', '{"Killer Apps":false}');
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:page(.*)', component: {} }] });
    await router.push('/');
    const menu = mount(CollapsibleToolMenu, {
      props: { toolsByCategory },
      global: { components: { NMenu }, plugins: [router, createPinia(), createI18n({ legacy: false, locale: 'en', missingWarn: false, fallbackWarn: false })] },
    });
    await flushPromises();
    const dark = menu.findAll('img.wm-menu-dark');
    expect(dark.map(picture => picture.attributes('src')!.match(/brand\/(\w+)-wordmark/)![1])).toEqual([...order, 'killermcp']);
    expect(dark[order.length].element.closest('a')!.getAttribute('href')).toBe('/mcp');
  });

  it('have the same order in the other lists', () => {
    const about = [...readFileSync('src/pages/About.vue', 'utf8').matchAll(/class="app-card[^"]*" href="https:\/\/(\w+)\.net"/g)];
    expect(about.map(([, name]) => name)).toEqual(order);
    for (const page of ['Setup', 'Mcp']) {
      const list = [...readFileSync(`src/pages/${page}.vue`, 'utf8').matchAll(/\{ name: '(?:The )?\w+'.*url: 'https:\/\/(\w+)\.net/g)];
      expect(list.map(([, name]) => name)).toEqual(order);
    }
  });
});
