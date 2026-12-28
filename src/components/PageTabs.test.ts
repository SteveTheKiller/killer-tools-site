import { readdirSync, readFileSync } from 'node:fs';
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import { parse } from 'yaml';
import PageTabs from './PageTabs.vue';

const scrolledTo = vi.fn();

async function open(address: string, initial?: string) {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/page', component: {} }] });
  await router.push(address);
  const wrapper = mount(PageTabs, {
    attachTo: document.body,
    props: { label: 'Page', initial, tabs: [{ id: 'one', label: 'First' }, { id: 'two', label: 'Second' }, { id: 'three', label: 'Third' }] },
    slots: { one: '<p>One</p>', two: '<h2 id="inside-two">Two</h2>', three: '<p>Three</p>' },
    global: { plugins: [router, createI18n({ legacy: false, locale: 'en' })] },
  });
  await flushPromises();
  return { router, wrapper };
}

type Page = Awaited<ReturnType<typeof open>>['wrapper'];
const openTab = (page: Page) => page.findAll('[role=tab]').filter(tab => tab.attributes('aria-selected') === 'true').map(tab => tab.text());
const shown = (page: Page) => page.findAll('[role=tabpanel]').filter(panel => (panel.element as HTMLElement).style.display !== 'none').map(panel => panel.attributes('id'));

describe('page tabs', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    scrolledTo.mockReset();
    Element.prototype.scrollIntoView = function () {
      scrolledTo(this.id);
    };
  });

  it('opens the first tab, or the one the page asks for', async () => {
    expect(openTab((await open('/page')).wrapper)).toEqual(['First']);
    const { wrapper } = await open('/page', 'three');
    expect(openTab(wrapper)).toEqual(['Third']);
    expect(shown(wrapper)).toEqual(['three']);
  });

  it('keeps every panel in the page', async () => {
    const { wrapper } = await open('/page');
    expect(wrapper.text()).toContain('Two');
    expect(wrapper.text()).toContain('Three');
  });

  it('opens the tab an address names, before the one the page asks for', async () => {
    const { wrapper } = await open('/page#two', 'three');
    expect(shown(wrapper)).toEqual(['two']);
    expect(scrolledTo).not.toHaveBeenCalled();
  });

  it('opens the tab around a section and goes to the section', async () => {
    const { wrapper } = await open('/page#inside-two');
    expect(shown(wrapper)).toEqual(['two']);
    expect(scrolledTo).toHaveBeenCalledWith('inside-two');
  });

  it('puts a clicked tab into the address and keeps the rest of it', async () => {
    const { router, wrapper } = await open('/page?system=ubuntu');
    await wrapper.findAll('[role=tab]')[1].trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe('/page?system=ubuntu#two');
    expect(shown(wrapper)).toEqual(['two']);
  });

  it('moves with the arrow keys, Home, and End, and goes around at the ends', async () => {
    const { wrapper } = await open('/page');
    const visited: string[] = [];
    for (const key of ['ArrowRight', 'End', 'ArrowRight', 'ArrowLeft', 'Home']) {
      await wrapper.find('[role=tablist]').trigger('keydown', { key });
      await flushPromises();
      visited.push(openTab(wrapper)[0]);
      expect(document.activeElement?.textContent?.trim()).toBe(openTab(wrapper)[0]);
    }
    expect(visited).toEqual(['Second', 'Third', 'First', 'Third', 'First']);
  });

  it('leaves key combinations to the browser', async () => {
    const { wrapper } = await open('/page');
    await wrapper.find('[role=tablist]').trigger('keydown', { key: 'ArrowRight', altKey: true });
    expect(openTab(wrapper)).toEqual(['First']);
  });

  describe('on a narrow page', () => {
    const size = (name: 'clientWidth' | 'offsetWidth', value: number) => vi.spyOn(HTMLElement.prototype, name, 'get').mockReturnValue(value);
    const rows = (page: Page) => page.findAll('[role=tab]').map(tab => tab.classes().includes('upper') ? 'upper' : 'lower');
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('keeps one row while all tabs fit', async () => {
      size('offsetWidth', 100);
      size('clientWidth', 300);
      const { wrapper } = await open('/page');
      expect(wrapper.find('[role=tablist]').classes()).not.toContain('two-rows');
      expect(rows(wrapper)).toEqual(['lower', 'lower', 'lower']);
    });

    it('takes two rows when they do not fit, with the open tab in the one on the pane', async () => {
      size('offsetWidth', 100);
      size('clientWidth', 299);
      const { wrapper } = await open('/page');
      expect(wrapper.find('[role=tablist]').classes()).toContain('two-rows');
      expect(rows(wrapper)).toEqual(['lower', 'lower', 'upper']);
      await wrapper.findAll('[role=tab]')[2].trigger('click');
      await flushPromises();
      expect(rows(wrapper)).toEqual(['upper', 'upper', 'lower']);
      expect(wrapper.findAll('[role=tab]').map(tab => tab.text())).toEqual(['First', 'Second', 'Third']);
    });

    // A 320 px phone leaves 282 px for two columns. Labels break between words only, so the longest words decide.
    // At 13 px a letter takes about 8 px, and a Chinese, Japanese, or Korean one about 14.
    it.each(readdirSync('locales').filter(file => file.endsWith('.yml')))('has room for the longest words of both pages on a 320 px phone: %s', (file) => {
      const { setup, mcp } = parse(readFileSync(`locales/${file}`, 'utf8')).pages;
      const width = (word: string) => [...word].reduce((sum, letter) => sum + (/[\u3000-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(letter) ? 14 : 8), 0);
      const column = (...labels: string[]) => 18 + Math.max(...labels.flatMap(label => label.split(/[\s\u200B]+/)).map(width));
      expect(column('Windows', setup.cliTitle) + column('Linux', setup.appsTitle)).toBeLessThanOrEqual(282);
      expect(column(mcp.tabs.install, mcp.tabs.privacy) + column(mcp.tabs.tools, mcp.tabs.architecture)).toBeLessThanOrEqual(282);
    });
  });
});
