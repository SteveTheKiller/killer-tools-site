import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { createI18n } from 'vue-i18n';
import SetupFilm from './SetupFilm.vue';

let enter: () => void;

async function open(reducedMotion = false) {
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

async function openInView(reducedMotion = false) {
  const frame = await open(reducedMotion);
  enter();
  await nextTick();
  return frame;
}

describe('setup film', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('loads the film only when it comes into view', async () => {
    const frame = await open();
    expect(frame.find('img').attributes('alt')).toBe('pages.setup.filmAlt');
    expect(frame.find('video').exists()).toBe(false);
    enter();
    await nextTick();
    expect(frame.find('video').exists()).toBe(true);
  });

  it.each([false, true])('loops by itself without a button, with animations turned off in the system: %s', async (reducedMotion) => {
    const frame = await openInView(reducedMotion);
    expect(frame.find('video').attributes()).toHaveProperty('autoplay');
    expect(frame.find('video').attributes()).toHaveProperty('loop');
    expect(frame.find('button').exists()).toBe(false);
  });

  // The film had a pause button once, and the browser may still have its setting.
  it('plays for a visitor who paused it before', async () => {
    localStorage.setItem('kt-setup-film', 'false');
    expect((await openInView()).find('video').attributes()).toHaveProperty('autoplay');
  });

  // Browsers keep these files for hours, and an old still under a new film shows two different windows.
  it('asks for the still and the films of the same version, in the size of the window', async () => {
    const frame = await openInView();
    const files = [frame.find('img'), ...frame.findAll('source')].map(file => file.attributes('src')!);
    expect(files.map(file => file.split('?')[1])).toEqual(['v=3', 'v=3', 'v=3']);
    expect(frame.find('img').attributes('width')).toBe('1720');
    expect(frame.find('img').attributes('height')).toBe('1512');
  });

  it('covers the still picture only once it plays', async () => {
    const film = (await openInView()).find('video');
    expect(film.classes()).toEqual([]);
    await film.trigger('playing');
    expect(film.classes()).toEqual(['started']);
  });

  it('stays a still picture when the film is missing', async () => {
    const frame = await openInView();
    await frame.findAll('source')[1].trigger('error');
    expect(frame.find('video').exists()).toBe(false);
    expect(frame.find('img').exists()).toBe(true);
  });
});
