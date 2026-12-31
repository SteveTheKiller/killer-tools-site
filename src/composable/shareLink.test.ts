import type { Ref } from 'vue';
import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';
import { createMemoryHistory, createRouter, RouterView } from 'vue-router';
import { shared, useShareLink } from './shareLink';

/** A tool with a search button: the search and its range wait for it, and the order is live. */
async function open(address: string) {
  const arrived = vi.fn();
  let fields!: Record<'q' | 'range' | 'sort', Ref<string>>;
  let push!: () => void;
  const own = ref<Record<string, string>>();
  const Tool = defineComponent({
    setup() {
      fields = { q: ref(''), range: ref('2y'), sort: ref('newest') };
      ({ push } = useShareLink(fields, { fits: { range: ['1y', '2y', 'all'], sort: value => value.startsWith('o') || value === 'newest' }, live: ['sort'], onArrive: arrived, onlyByButton: own }));
      return () => h('div');
    },
  });
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/tool', component: Tool }, { path: '/other', component: { render: () => h('div') } }] });
  await router.push(address);
  mount({ render: () => h(RouterView) }, { global: { plugins: [router] } });
  await vi.runAllTimersAsync();
  const at = () => router.currentRoute.value.fullPath;
  const wait = () => vi.runAllTimersAsync();
  return { arrived, fields, push: () => push(), own, router, at, wait };
}

describe('useShareLink', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('searches for what a link says', async () => {
    const { fields, arrived } = await open('/tool?q=log4shell&range=all');
    expect([fields.q.value, fields.range.value, fields.sort.value]).toEqual(['log4shell', 'all', 'newest']);
    expect(arrived).toHaveBeenCalledOnce();
    expect(shared.value!.title.value).toBe('log4shell');
  });

  it('does nothing on a page without a search', async () => {
    const { arrived } = await open('/tool');
    expect(arrived).not.toHaveBeenCalled();
    expect(shared.value!.query.value).toEqual({});
  });

  it('leaves out what a field cannot be, what is given twice, and names it does not know', async () => {
    const { fields } = await open(`/tool?q=${'x'.repeat(500)}&range=nonsense&sort=oldest&sort=newest&evil=1`);
    expect([fields.q.value.length, fields.range.value, fields.sort.value]).toEqual([200, '2y', 'newest']);
    expect(shared.value!.query.value).not.toHaveProperty('evil');
  });

  it('waits for the search button, and leaves out what is as it starts', async () => {
    const { fields, push, at, wait } = await open('/tool');
    fields.q.value = ' 7-zip ';
    await wait();
    expect(at()).toBe('/tool');
    push();
    await wait();
    expect(at()).toBe('/tool?q=7-zip');
  });

  it('writes a live field without an entry in the history, and never what is only half typed', async () => {
    const { fields, push, at, wait, router } = await open('/tool');
    fields.q.value = 'putty';
    push();
    await wait();
    fields.q.value = 'putty and mo';
    fields.sort.value = 'oldest';
    await wait();
    expect(at()).toBe('/tool?q=putty&sort=oldest');
    expect(fields.q.value).toBe('putty and mo');
    router.back();
    await wait();
    expect(at()).toBe('/tool');
  });

  it('searches again for Back and Forward, and once each', async () => {
    const { fields, push, wait, router, arrived } = await open('/tool');
    for (const q of ['first', 'second']) {
      fields.q.value = q;
      push();
      await wait();
    }
    expect(arrived).not.toHaveBeenCalled();
    router.back();
    await wait();
    expect(fields.q.value).toBe('first');
    router.back();
    await wait();
    expect(fields.q.value).toBe('');
    router.forward();
    await wait();
    expect(fields.q.value).toBe('first');
    expect(arrived.mock.calls).toEqual([[false], [true], [false]]);
  });

  it('keeps what is only for the button out of the address and the title', async () => {
    const { own, at, wait } = await open('/tool');
    own.value = { q: '203.0.113.7' };
    await wait();
    expect(at()).toBe('/tool');
    expect(shared.value!.query.value).toEqual({ q: '203.0.113.7' });
    expect(shared.value!.title.value).toBe('');
  });

  it('writes nothing after the tool is closed', async () => {
    const { fields, at, wait, router } = await open('/tool');
    fields.sort.value = 'oldest';
    await router.push('/other');
    await wait();
    expect(at()).toBe('/other');
    expect(shared.value).toBeUndefined();
  });
});
