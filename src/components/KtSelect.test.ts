import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { createI18n } from 'vue-i18n';
import KtSelect from './KtSelect.vue';

const FRUIT = [
  { label: 'Apple', value: 'a' },
  { label: 'Banana', value: 'b', disabled: true },
  { label: 'Cherry', value: 'c' },
];

let wrapper: ReturnType<typeof mount>;

function select(props: Record<string, unknown>) {
  wrapper = mount(KtSelect as any, {
    attachTo: document.body,
    props: { options: FRUIT, value: 'a', ...props },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { 'icon-mdi-chevron-down': true, 'icon-mdi-close': true },
    },
  });
  return wrapper.get('[role=combobox]');
}

const rows = () => [...document.querySelectorAll<HTMLElement>('[role=option]')];
const names = () => rows().map(row => row.textContent!.trim());
const picks = () => wrapper.emitted('update:value')?.flat();

async function press(target: Element, ...keys: string[]) {
  for (const key of keys) {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    await nextTick();
  }
}

describe('dropdown', () => {
  beforeEach(() => document.body.replaceChildren());
  afterEach(() => wrapper.unmount());

  it('shows what is picked, opens on a click and closes after a pick', async () => {
    const field = select({});
    expect(field.text()).toContain('Apple');
    await field.trigger('click');
    expect(rows().map(row => row.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    rows()[2].click();
    await nextTick();
    expect(picks()).toEqual(['c']);
    expect(rows()).toHaveLength(0);
  });

  it('tells a screen reader its name and what is picked', async () => {
    const field = select({ label: 'Fruit' });
    expect(field.attributes('aria-label')).toBe('Fruit: Apple');
    await wrapper.setProps({ value: null, placeholder: 'Any fruit' });
    expect(field.attributes('aria-label')).toBe('Fruit: Any fruit');
    await wrapper.setProps({ label: 'Any fruit' });
    expect(field.attributes('aria-label')).toBe('Any fruit');
  });

  it('moves over the rows with the arrows and takes one only with Enter', async () => {
    const field = select({});
    await press(field.element, 'Enter', 'ArrowDown');
    expect(picks()).toBeUndefined();
    await press(field.element, 'Enter');
    expect(picks()).toEqual(['c']);
  });

  it('keeps what was picked on Escape', async () => {
    const field = select({});
    await press(field.element, ' ', 'ArrowDown', 'Escape');
    expect(picks()).toBeUndefined();
    expect(rows()).toHaveLength(0);
  });

  it('steps over a row that can not be picked while it is closed', async () => {
    const field = select({});
    await press(field.element, 'ArrowDown');
    expect(picks()).toEqual(['c']);
  });

  it('leaves the wheel to the page unless it is asked to take it', async () => {
    let field = select({});
    await field.trigger('wheel', { deltaY: 10 });
    expect(picks()).toBeUndefined();
    wrapper.unmount();
    field = select({ wheel: true });
    await field.trigger('wheel', { deltaY: 10 });
    expect(picks()).toEqual(['c']);
  });

  it('finds rows by a part of their name and drops groups without one', async () => {
    const field = select({
      searchable: true,
      options: [{ type: 'group', label: 'Fruit', children: FRUIT }, { type: 'group', label: 'Roots', children: [{ label: 'Carrot', value: 'r' }] }],
    });
    await field.trigger('click');
    await nextTick();
    const search = document.querySelector<HTMLInputElement>('.kt-list input')!;
    search.value = 'CARR';
    search.dispatchEvent(new Event('input'));
    await nextTick();
    expect(names()).toEqual(['Carrot']);
    expect(document.querySelector('.kt-list')!.textContent).not.toContain('Fruit');
    await press(search, 'Enter');
    expect(picks()).toEqual(['r']);
  });

  it('can be emptied when it is allowed to be', async () => {
    select({ clearable: true });
    await wrapper.get('.kt-select-clear').trigger('click');
    expect(wrapper.emitted('clear')).toHaveLength(1);
    await wrapper.setProps({ value: '' });
    expect(wrapper.find('.kt-select-clear').exists()).toBe(false);
  });
});
