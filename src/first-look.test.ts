import { readFileSync } from 'node:fs';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { withFirstLook } from './first-look';
import { useStyleStore } from './stores/style.store';
import { buildOverridesFor, selectionVars } from './themes';

const page = withFirstLook(readFileSync('index.html', 'utf8'));
const root = document.documentElement;

// The script in the head of index.html, which paints the page before the app starts.
function firstPaint() {
  const script = page.match(/<script>\s*(\/\* First paint[\s\S]*?)<\/script>/)![1];
  // eslint-disable-next-line no-new-func
  new Function(script)();
  return [root.dataset.ktTheme, root.style.getPropertyValue('--kt-accent')];
}

async function app() {
  setActivePinia(createPinia());
  const store = useStyleStore();
  await nextTick();
  return [store.ktTheme, store.activeAccent, root.style.getPropertyValue('--kt-accent')];
}

describe('what the site looks like on arrival', () => {
  beforeEach(() => {
    localStorage.clear();
    root.removeAttribute('style');
    root.removeAttribute('data-kt-accent');
    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  });

  it('is Exposure in rust on a first visit, from the first paint on', async () => {
    expect(firstPaint()).toEqual(['exposure', '#f26727']);
    expect(root.dataset.ktAccent).toBe('orange');
    const painted = root.style.backgroundColor;
    root.style.backgroundColor = '#1d120e';
    expect(painted).toBe(root.style.backgroundColor);
    expect(await app()).toEqual(['exposure', 'orange', '#f26727']);
    expect(root.dataset).toMatchObject({ ktTheme: 'exposure', ktAccent: 'orange' });
    // Dark has the same orange for somebody new as before
    useStyleStore().setTheme('dark');
    await nextTick();
    expect(useStyleStore().activeAccent).toBe('orange');
  });

  // Dark with orange was what a first visit got before, and the site saves that for everybody
  it.each([
    ['dark', 'kt-accent', 'orange', '#E8962C|#ba7823|232, 150, 44|#5E3B16', '#E8962C'],
    ['exposure', 'kt-ex-accent', 'blue', '#50a2eb|#4082bc|80, 162, 235|#0b366e|#10151c', '#50a2eb'],
  ] as const)('keeps a saved %s and its color', async (theme, key, color, cache, accent) => {
    localStorage.setItem('kt-theme', theme);
    localStorage.setItem(key, color);
    localStorage.setItem('kt-av', cache);
    expect(firstPaint()).toEqual([theme, accent]);
    expect(await app()).toEqual([theme, color, accent]);
    expect([localStorage.getItem('kt-theme'), localStorage.getItem(key)]).toEqual([theme, color]);
  });

  it('stays Black with red for somebody who has that', async () => {
    localStorage.setItem('kt-theme', 'black');
    localStorage.setItem('kt-accent', 'red');
    localStorage.setItem('kt-av', '#FF2929|#cc2121|255, 41, 41|#380000');
    expect(firstPaint()).toEqual(['black', '#FF2929']);
    expect(await app()).toEqual(['black', 'red', '#FF2929']);
  });

  it('gives a saved theme without an accent its own accent, and a saved accent the first theme', async () => {
    localStorage.setItem('kt-theme', 'black');
    firstPaint();
    expect(await app()).toEqual(['black', '', '#0AFFE7']);
    localStorage.clear();
    localStorage.setItem('kt-accent', 'teal');
    firstPaint();
    // That accent is the gray themes' one
    expect(await app()).toEqual(['exposure', 'orange', '#f26727']);
    useStyleStore().setTheme('dark');
    await nextTick();
    expect(useStyleStore().activeAccent).toBe('teal');
  });

  it('stays what a returning visitor had', async () => {
    localStorage.setItem('kt-theme', 'dark');
    localStorage.setItem('kt-accent', 'teal');
    localStorage.setItem('kt-av', '#1FB8A8|#199386|31, 184, 168|#1C5E5C');
    expect(firstPaint()).toEqual(['dark', '#1FB8A8']);
    expect(await app()).toEqual(['dark', 'teal', '#1FB8A8']);
  });

  it('does not put the first visit\'s red on a saved theme', () => {
    localStorage.setItem('kt-theme', 'dark');
    expect(firstPaint()).toEqual(['dark', '']);
  });

  // Blood, Greed and Cyanotic are three colors of Bruised now, and Malaise and Ectoplasm two of Delirium. Whoever had one
  // of them keeps it, and the saved word stays as it is until something else is picked, so an older copy of the site still
  // understands it.
  describe.each([
    ['blood', 'bruised', 'red', 'purple', '#4c2328'],
    ['greed', 'bruised', 'green', 'purple', '#00462d'],
    ['cyanotic', 'bruised', 'blue', 'purple', '#003a5a'],
    ['malaise', 'delirium', 'teal', 'orange', '#303638'],
    ['ectoplasm', 'delirium', 'purple', 'orange', '#293c3f'],
  ] as const)('with %s saved', (old, theme, color, other, pageColor) => {
    beforeEach(() => {
      localStorage.setItem('kt-theme', old);
      // What Dark left behind before that theme was picked
      localStorage.setItem('kt-accent', 'orange');
      localStorage.setItem('kt-av', '#E8962C|#ba7823|232, 150, 44|#5E3B16');
    });

    it(`is ${theme} in ${color} from the first paint on`, async () => {
      expect(firstPaint()).toEqual([theme, '']);
      expect(root.dataset.ktAccent).toBe(color);
      const painted = root.style.backgroundColor;
      root.style.backgroundColor = pageColor;
      expect(painted).toBe(root.style.backgroundColor);
      expect(await app()).toEqual([theme, color, '']);
      expect(root.dataset).toMatchObject({ ktTheme: theme, ktAccent: color });
      expect(buildOverridesFor(theme, color).common!.bodyColor).toBe(pageColor);
      expect(localStorage.getItem('kt-theme')).toBe(old);
    });

    it('leaves the accent of the gray themes alone, and comes back in the same color', async () => {
      await app();
      const store = useStyleStore();
      store.setTheme('dark');
      await nextTick();
      expect([store.ktTheme, store.activeAccent]).toEqual(['dark', 'orange']);
      expect(localStorage.getItem('kt-theme')).toBe('dark');
      store.setTheme(theme);
      await nextTick();
      expect([store.ktTheme, store.activeAccent]).toEqual([theme, color]);
    });

    it('takes another color, which the next visit has too', async () => {
      await app();
      useStyleStore().setAccent(other);
      await nextTick();
      expect(root.dataset).toMatchObject({ ktTheme: theme, ktAccent: other });
      expect([localStorage.getItem('kt-theme'), localStorage.getItem('kt-accent')]).toEqual([theme, 'orange']);
      root.removeAttribute('style');
      expect(firstPaint()).toEqual([theme, '']);
      expect(root.dataset.ktAccent).toBe(other);
      expect(await app()).toEqual([theme, other, '']);
    });

    it('understands the old word when another tab saves it later', async () => {
      localStorage.setItem('kt-theme', 'dark');
      await app();
      localStorage.setItem('kt-theme', old);
      window.dispatchEvent(new StorageEvent('storage', { key: 'kt-theme', newValue: old, storageArea: localStorage }));
      await nextTick();
      expect(root.dataset).toMatchObject({ ktTheme: theme, ktAccent: color });
    });
  });

  it('is red for somebody who picks Bruised for the first time', async () => {
    await app();
    useStyleStore().setTheme('bruised');
    await nextTick();
    expect(root.dataset).toMatchObject({ ktTheme: 'bruised', ktAccent: 'red' });
  });

  // Sepulchre was one color before, so whoever has it saved stays in teal, whatever the gray themes have
  it('keeps a saved Sepulchre teal, and its color apart from the other themes\'', async () => {
    localStorage.setItem('kt-theme', 'sepulchre');
    localStorage.setItem('kt-accent', 'orange');
    localStorage.setItem('kt-br-accent', 'purple');
    localStorage.setItem('kt-av', '#E8962C|#ba7823|232, 150, 44|#5E3B16');
    expect(firstPaint()).toEqual(['sepulchre', '']);
    expect(root.dataset.ktAccent).toBe('teal');
    expect(await app()).toEqual(['sepulchre', 'teal', '']);

    const store = useStyleStore();
    store.setAccent('magenta');
    await nextTick();
    expect(root.dataset).toMatchObject({ ktTheme: 'sepulchre', ktAccent: 'magenta' });
    store.setTheme('bruised');
    await nextTick();
    expect(store.activeAccent).toBe('purple');
    store.setTheme('dark');
    await nextTick();
    expect(store.activeAccent).toBe('orange');
    store.setTheme('sepulchre');
    await nextTick();
    root.removeAttribute('style');
    root.removeAttribute('data-kt-accent');
    expect(firstPaint()).toEqual(['sepulchre', '']);
    expect(root.dataset.ktAccent).toBe('magenta');
    expect(await app()).toEqual(['sepulchre', 'magenta', '']);
  });

  // Delirium was one color before, and that is its red
  it('keeps a saved Delirium red, also when Bruised has another color', async () => {
    localStorage.setItem('kt-theme', 'delirium');
    localStorage.setItem('kt-br-accent', 'purple');
    expect(firstPaint()).toEqual(['delirium', '']);
    expect(root.dataset.ktAccent).toBe('red');
    expect(await app()).toEqual(['delirium', 'red', '']);
  });

  it('gives Sepulchre\'s controls and selected rows its color, and today\'s look in teal', () => {
    expect(buildOverridesFor('sepulchre', 'teal').common).toMatchObject({ primaryColor: '#8ccac8FF', primaryColorHover: '#6bb8b6FF', primaryColorPressed: '#458d8cFF', bodyColor: '#3a352f' });
    expect(selectionVars('sepulchre', 'teal')['--kt-selection']).toBe('linear-gradient(#487074, #204a4d)');
    expect(buildOverridesFor('sepulchre', 'yellow').common).toMatchObject({ primaryColor: '#efd55fFF', bodyColor: '#3a352f' });
    expect(selectionVars('sepulchre', 'yellow')).toMatchObject({ '--kt-selection': 'linear-gradient(#edd14d, #cead26)', '--kt-selection-text': '#242729' });
  });
});
