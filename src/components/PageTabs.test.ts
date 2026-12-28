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
    const list = (page: Page) => page.find<HTMLSelectElement>('select');
    async function narrow(address = '/page', initial?: string) {
      size('offsetWidth', 100);
      size('clientWidth', 299);
      return open(address, initial);
    }
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('keeps the tabs while all of them fit', async () => {
      size('offsetWidth', 100);
      size('clientWidth', 300);
      const { wrapper } = await open('/page');
      expect(list(wrapper).exists()).toBe(false);
      expect(wrapper.find('[role=tablist]').classes()).not.toContain('unseen');
    });

    it('shows a named dropdown when they do not fit, with every tab and the open one picked', async () => {
      const { wrapper } = await narrow('/page#two', 'three');
      expect(wrapper.find('[role=tablist]').classes()).toContain('unseen');
      expect(list(wrapper).attributes('aria-label')).toBe('Page');
      expect(list(wrapper).findAll('option').map(option => option.text())).toEqual(['First', 'Second', 'Third']);
      expect(list(wrapper).element.value).toBe('two');
    });

    it('opens the picked tab and puts it into the address', async () => {
      const { router, wrapper } = await narrow('/page?system=ubuntu');
      await list(wrapper).setValue('three');
      await flushPromises();
      expect(shown(wrapper)).toEqual(['three']);
      expect(router.currentRoute.value.fullPath).toBe('/page?system=ubuntu#three');
    });

    it('follows a link to a section inside another tab', async () => {
      const { router, wrapper } = await narrow();
      await router.push('/page#inside-two');
      await flushPromises();
      expect(list(wrapper).element.value).toBe('two');
      expect(shown(wrapper)).toEqual(['two']);
    });

    it('goes back to tabs once new labels fit', async () => {
      const { wrapper } = await narrow();
      size('offsetWidth', 90);
      await wrapper.setProps({ tabs: [{ id: 'one', label: '1' }, { id: 'two', label: '2' }, { id: 'three', label: '3' }] });
      await flushPromises();
      expect(list(wrapper).exists()).toBe(false);
    });

    // On a 320 px phone the dropdown is 282 px wide, and its edges and arrow take 56 of that.
    // At 16 px a letter takes about 9.4 px, and a Chinese, Japanese, or Korean one 16.
    it.each(readdirSync('locales').filter(file => file.endsWith('.yml')))('has room for every tab of both pages on a 320 px phone: %s', (file) => {
      const { setup, mcp } = parse(readFileSync(`locales/${file}`, 'utf8')).pages;
      const width = (label: string) => [...label].reduce((sum, letter) => sum + (/[\u3000-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(letter) ? 16 : 9.4), 0);
      for (const label of [setup.cliTitle, setup.appsTitle, ...Object.values<string>(mcp.tabs)]) {
        expect(width(label), label).toBeLessThanOrEqual(226);
      }
    });
  });
});
