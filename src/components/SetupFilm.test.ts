import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { createI18n } from 'vue-i18n';
import SetupFilm from './SetupFilm.vue';

let enter: () => void;

async function open(reducedMotion: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reducedMotion && query.includes('reduce'), addEventListener: () => {}, removeEventListener: () => {} }));
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      enter = () => callback([{ isIntersecting: true }]);
    }

    observe() {}
    disconnect() {}
  });
  const frame = mount(SetupFilm, { global: { plugins: [createPinia(), createI18n({ legacy: false, locale: 'en', missingWarn: false, fallbackWarn: false })] } });
  await nextTick();
  return frame;
}

describe('setup film', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('loads the film only when it comes into view', async () => {
    const frame = await open(false);
    expect(frame.find('img').attributes('alt')).toBe('pages.setup.filmAlt');
    expect(frame.find('video').exists()).toBe(false);
    enter();
    await nextTick();
    expect(frame.find('video').exists()).toBe(true);
  });

  it('names the button after what it does', async () => {
    const frame = await open(false);
    enter();
    await nextTick();
    expect(frame.find('button').attributes('aria-label')).toBe('pages.setup.filmPlay');
    await frame.find('video').trigger('playing');
    expect(frame.find('button').attributes('aria-label')).toBe('pages.setup.filmPause');
  });

  it('stays a still picture for visitors who turned animations off, and when the film is missing', async () => {
    const still = await open(true);
    enter();
    await nextTick();
    expect(still.find('video').exists()).toBe(false);
    const missing = await open(false);
    enter();
    await nextTick();
    await missing.findAll('source')[1].trigger('error');
    expect(missing.find('video').exists()).toBe(false);
    expect(missing.find('img').exists()).toBe(true);
  });
});
