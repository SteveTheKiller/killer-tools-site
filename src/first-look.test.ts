import { readFileSync } from 'node:fs';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { withFirstLook } from './first-look';
import { useStyleStore } from './stores/style.store';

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
});
