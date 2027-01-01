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

  it('is Dark with orange on a first visit, from the first paint on', async () => {
    expect(firstPaint()).toEqual(['dark', '#E8962C']);
    expect(await app()).toEqual(['dark', 'orange', '#E8962C']);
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
    expect(await app()).toEqual(['dark', 'teal', '#1FB8A8']);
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

  // Blood, Greed and Cyanotic are three colors of Bruised now. Whoever had one of them keeps it, and the saved word
  // stays as it is until something else is picked, so an older copy of the site still understands it.
  describe.each([
    ['blood', 'red', '#4c2328'],
    ['greed', 'green', '#00462d'],
    ['cyanotic', 'blue', '#003a5a'],
  ] as const)('with %s saved', (old, color, pageColor) => {
    beforeEach(() => {
      localStorage.setItem('kt-theme', old);
      // What Dark left behind before that theme was picked
      localStorage.setItem('kt-accent', 'orange');
      localStorage.setItem('kt-av', '#E8962C|#ba7823|232, 150, 44|#5E3B16');
    });

    it(`is Bruised in ${color} from the first paint on`, async () => {
      expect(firstPaint()).toEqual(['bruised', '']);
      expect(root.dataset.ktAccent).toBe(color);
      const painted = root.style.backgroundColor;
      root.style.backgroundColor = pageColor;
      expect(painted).toBe(root.style.backgroundColor);
      expect(await app()).toEqual(['bruised', color, '']);
      expect(root.dataset).toMatchObject({ ktTheme: 'bruised', ktAccent: color });
      expect(buildOverridesFor('bruised', color).common!.bodyColor).toBe(pageColor);
      expect(localStorage.getItem('kt-theme')).toBe(old);
    });

    it('leaves the accent of the gray themes alone, and comes back in the same color', async () => {
      await app();
      const store = useStyleStore();
      store.setTheme('dark');
      await nextTick();
      expect([store.ktTheme, store.activeAccent]).toEqual(['dark', 'orange']);
      expect(localStorage.getItem('kt-theme')).toBe('dark');
      store.setTheme('bruised');
      await nextTick();
      expect([store.ktTheme, store.activeAccent]).toEqual(['bruised', color]);
    });

    it('takes another color, which the next visit has too', async () => {
      await app();
      useStyleStore().setAccent('purple');
      await nextTick();
      expect(root.dataset).toMatchObject({ ktTheme: 'bruised', ktAccent: 'purple' });
      expect([localStorage.getItem('kt-theme'), localStorage.getItem('kt-accent')]).toEqual(['bruised', 'orange']);
      root.removeAttribute('style');
      expect(firstPaint()).toEqual(['bruised', '']);
      expect(root.dataset.ktAccent).toBe('purple');
      expect(await app()).toEqual(['bruised', 'purple', '']);
    });

    it('understands the old word when another tab saves it later', async () => {
      localStorage.setItem('kt-theme', 'dark');
      await app();
      localStorage.setItem('kt-theme', old);
      window.dispatchEvent(new StorageEvent('storage', { key: 'kt-theme', newValue: old, storageArea: localStorage }));
      await nextTick();
      expect(root.dataset).toMatchObject({ ktTheme: 'bruised', ktAccent: color });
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

  it('gives Sepulchre\'s controls and selected rows its color, and today\'s look in teal', () => {
    expect(buildOverridesFor('sepulchre', 'teal').common).toMatchObject({ primaryColor: '#8ccac8FF', primaryColorHover: '#6bb8b6FF', primaryColorPressed: '#458d8cFF', bodyColor: '#3a352f' });
    expect(selectionVars('sepulchre', 'teal')['--kt-selection']).toBe('linear-gradient(#487074, #204a4d)');
    expect(buildOverridesFor('sepulchre', 'yellow').common).toMatchObject({ primaryColor: '#efd55fFF', bodyColor: '#3a352f' });
    expect(selectionVars('sepulchre', 'yellow')).toMatchObject({ '--kt-selection': 'linear-gradient(#edd14d, #cead26)', '--kt-selection-text': '#242729' });
  });
});
