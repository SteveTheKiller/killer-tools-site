import type { Ref } from 'vue';
import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { useQueryParamOrStorage } from './queryParams';

async function setup(url: string, options: { persistQuery?: boolean } = {}) {
  let value!: Ref<string>;
  const Probe = defineComponent({
    setup() {
      value = useQueryParamOrStorage({ name: 'q', storageName: 'probe:q', defaultValue: '', ...options });
      return () => h('div');
    },
  });
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/probe', component: Probe }] });
  await router.push(url);
  await router.isReady();
  mount({ render: () => h(Probe) }, { global: { plugins: [router] } });
  await nextTick();
  await nextTick();
  return () => value;
}

describe('useQueryParamOrStorage', () => {
  beforeEach(() => localStorage.clear());

  it('saves a query value by default', async () => {
    const value = await setup('/probe?q=from-link');
    expect(value().value).toBe('from-link');
    expect(localStorage.getItem('probe:q')).toBe('from-link');
  });

  it('with persistQuery false, uses a query value without saving it', async () => {
    localStorage.setItem('probe:q', 'mine');
    const value = await setup('/probe?q=from-link', { persistQuery: false });
    expect(value().value).toBe('from-link');
    expect(localStorage.getItem('probe:q')).toBe('mine');
  });

  it('with persistQuery false, saves once the user edits the value', async () => {
    const value = await setup('/probe?q=from-link', { persistQuery: false });
    value().value = 'edited';
    await nextTick();
    expect(localStorage.getItem('probe:q')).toBe('edited');
  });

  it('with persistQuery false, still loads and saves the stored value without a query', async () => {
    localStorage.setItem('probe:q', 'mine');
    const value = await setup('/probe', { persistQuery: false });
    expect(value().value).toBe('mine');
    value().value = 'next';
    await nextTick();
    expect(localStorage.getItem('probe:q')).toBe('next');
  });
});
