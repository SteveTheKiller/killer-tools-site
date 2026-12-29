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
  beforeEach(() => {
    localStorage.clear();
    // jsdom has no player.
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads the film only when it comes into view', async () => {
    const frame = await open();
    expect(frame.find('img').attributes('alt')).toBe('pages.setup.filmAlt');
    expect(frame.find('video').exists()).toBe(false);
    enter();
    await nextTick();
    expect(frame.find('video').exists()).toBe(true);
  });

  it.each([false, true])('plays by itself, with animations turned off in the system: %s', async (reducedMotion) => {
    const frame = await openInView(reducedMotion);
    expect(frame.find('video').attributes('autoplay')).toBeDefined();
    expect(frame.find('button').exists()).toBe(true);
  });

  it('remembers that a visitor paused it, until they play it again', async () => {
    const first = await openInView();
    await first.find('video').trigger('playing');
    await first.find('button').trigger('click');
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalledOnce();

    const second = await openInView();
    expect(second.find('video').attributes('autoplay')).toBeUndefined();
    await second.find('button').trigger('click');
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();

    expect((await openInView()).find('video').attributes('autoplay')).toBeDefined();
  });

  it('names the button after what it does', async () => {
    const frame = await openInView();
    expect(frame.find('button').attributes('aria-label')).toBe('pages.setup.filmPlay');
    await frame.find('video').trigger('playing');
    expect(frame.find('button').attributes('aria-label')).toBe('pages.setup.filmPause');
  });

  it('hides its symbol while the film starts and plays, and shows it when paused', async () => {
    const frame = await openInView();
    const button = frame.find('button');
    expect(button.classes()).toEqual(['starting']);
    await frame.find('video').trigger('playing');
    expect(button.classes()).toEqual(['playing']);
    await button.trigger('click');
    await frame.find('video').trigger('pause');
    expect(button.classes()).toEqual([]);

    expect((await openInView()).find('button').classes()).toEqual([]);
  });

  it('stays a still picture when the film is missing', async () => {
    const frame = await openInView();
    await frame.findAll('source')[1].trigger('error');
    expect(frame.find('video').exists()).toBe(false);
    expect(frame.find('button').exists()).toBe(false);
    expect(frame.find('img').exists()).toBe(true);
  });
});
