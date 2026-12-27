import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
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
    Element.prototype.scrollBy = () => {};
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
});
