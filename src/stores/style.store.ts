import type { Ref } from 'vue';
import type { KtAccentKey, KtThemeKey } from '@/themes';
import { useMediaQuery, useStorage } from '@vueuse/core';
import { defineStore } from 'pinia';
import { computed, nextTick, watch, watchEffect } from 'vue';
import { FIRST_LOOK } from '@/first-look';
import { accentCache, accentTriple, themeInputColor } from '@/themes';
import { grainTileUrl, parseColor } from '@/utils/grain-tile';
import { applyTrashPolka, clearTrashPolka } from '@/utils/trash-polka-layers';
import { uiScale } from '@/utils/ui-scale';

const VALID_THEMES: KtThemeKey[] = ['dark', 'light', 'black', 'blood', 'greed', 'cyanotic', 'ectoplasm', 'decay', 'malaise', 'sepulchre', 'delirium', 'mourning', 'trashpolka'];
const VALID_ACCENTS: (KtAccentKey | '')[] = ['', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'magenta'];

export const useStyleStore = defineStore('style', {
  state: () => {
    // Six-theme engine (Grunge port). A saved choice wins over the first look.
    const ktTheme = useStorage('kt-theme', FIRST_LOOK.theme) as Ref<KtThemeKey>;
    if (!VALID_THEMES.includes(ktTheme.value)) {
      ktTheme.value = FIRST_LOOK.theme;
    }

    // Accent override for the neutral themes (Dark/Light/Black).
    // Empty string = the theme's own default accent.
    const ktAccent = useStorage('kt-accent', FIRST_LOOK.accent) as Ref<KtAccentKey | ''>;
    if (!VALID_ACCENTS.includes(ktAccent.value)) {
      ktAccent.value = '';
    }

    // Trash Polka keeps its own accent (KillerUI stores accents per family), Red by default
    const ktTpAccent = useStorage('kt-tp-accent', 'red') as Ref<KtAccentKey | ''>;
    if (!VALID_ACCENTS.includes(ktTpAccent.value)) {
      ktTpAccent.value = 'red';
    }
    const activeAccent = computed(() => (ktTheme.value === 'trashpolka' ? ktTpAccent.value : ktAccent.value));

    // Film Grain switch from the theme flyout, on by default (family app
    // behavior). Off clears --kt-grain-img so every grained surface goes flat.
    const ktGrain = useStorage('kt-grain', true) as Ref<boolean>;

    const isDarkTheme = computed(() => ktTheme.value !== 'light');
    // Ends where App.vue starts the 85% page scale, so a small screen is always at full size.
    const isSmallScreen = useMediaQuery('(max-width: 765px)');
    const isMenuCollapsed = useStorage('isMenuCollapsed', isSmallScreen.value) as Ref<boolean>;

    watch(isSmallScreen, v => (isMenuCollapsed.value = v));

    // Reflect theme + accent onto <html>: the legacy .dark class, data-kt-theme
    // (carries the CSS variable table), and inline accent vars when a neutral
    // theme is active (inline wins over the static table).
    watchEffect(() => {
      const d = document.documentElement;
      d.classList.toggle('dark', ktTheme.value !== 'light');
      d.classList.toggle('light', ktTheme.value === 'light');
      d.setAttribute('data-kt-theme', ktTheme.value);
      d.setAttribute('data-kt-accent', activeAccent.value);
      d.setAttribute('data-kt-grain', ktGrain.value ? 'on' : 'off');
      // landing-ink.js, shared with the apps' sites, draws its marker strokes while this is set
      d.toggleAttribute('data-yellow-outline', ktTheme.value === 'light');

      const t = accentTriple(ktTheme.value, activeAccent.value);
      if (t) {
        d.style.setProperty('--kt-accent', t.base);
        d.style.setProperty('--kt-accent-2', t.pressed);
        d.style.setProperty('--kt-accent-sel', t.sel);
        d.style.setProperty('--kt-accent-rgb', t.rgb.join(', '));
        // First-paint cache (read by the index.html inline script)
        try {
          localStorage.setItem('kt-av', accentCache(ktTheme.value, activeAccent.value)!);
        }
        catch {}
      }
      else {
        // Colored theme: fall back to the static per-theme CSS table
        d.style.removeProperty('--kt-accent');
        d.style.removeProperty('--kt-accent-2');
        d.style.removeProperty('--kt-accent-sel');
        d.style.removeProperty('--kt-accent-rgb');
      }

      // Raw tool fields follow the theme's own input fill (Naive inputs already do)
      const field = themeInputColor(ktTheme.value);
      if (field) {
        d.style.setProperty('--kt-input', field);
      }
      else {
        d.style.removeProperty('--kt-input');
      }

      // Family film grain (KillerUI GrainTexture port): one tile for every
      // grained surface, leaning toward the accent's complement, at the
      // theme's GrainOpacity (Black 0.18 highlights only, Light 0.30, others 0.24).
      const css = getComputedStyle(d);
      const accent = parseColor(css.getPropertyValue('--kt-accent'));
      const bg = parseColor(css.getPropertyValue('--kt-bg'));
      if (accent && bg) {
        const black = ktTheme.value === 'black';
        const opacity = black ? 0.18 : ktTheme.value === 'light' ? 0.30 : 0.24;
        const url = grainTileUrl(accent, bg, opacity, black);
        if (url) {
          d.style.setProperty('--kt-grain-img', `url('${url}')`);
        }
      }

      // Trash Polka ink, drawn in the chosen accent (KillerUI TrashPolkaInk port)
      if (ktTheme.value === 'trashpolka' && t) {
        void applyTrashPolka(t.base, isSmallScreen.value ? 1 : uiScale());
      }
      else {
        clearTrashPolka();
      }
    });

    // Smooth theme swap: while kt-theme-fade is on <html>, a global rule
    // transitions colors everywhere, so the CSS-var chrome and the JS-themed
    // NaiveUI content fade together instead of flipping in two parts.
    let fadeTimer: ReturnType<typeof setTimeout> | undefined;
    const themeFade = () => {
      const d = document.documentElement;
      d.classList.add('kt-theme-fade');
      if (fadeTimer) {
        clearTimeout(fadeTimer);
      }
      fadeTimer = setTimeout(() => d.classList.remove('kt-theme-fade'), 400);
    };

    // One-shot page cross-fade: the View Transitions API snapshots the page,
    // applies the swap (CSS-var chrome AND the NaiveUI re-render together,
    // thanks to the awaited tick), and composites a single smooth fade.
    // Browsers without it get the kt-theme-fade CSS fallback.
    const applyThemed = (mutate: () => void) => {
      const doc = document as Document & {
        startViewTransition?: (cb: () => Promise<void>) => {
          ready?: Promise<void>
          finished?: Promise<void>
          updateCallbackDone?: Promise<void>
        }
      };
      if (typeof doc.startViewTransition === 'function') {
        try {
          const vt = doc.startViewTransition(async () => {
            mutate();
            await nextTick();
          });
          // Rapid re-clicks abort the in-flight transition; that's fine,
          // swallow the rejections so they don't surface as exceptions
          vt?.ready?.catch(() => {});
          vt?.finished?.catch(() => {});
          vt?.updateCallbackDone?.catch(() => {});
        }
        catch {
          themeFade();
          mutate();
        }
      }
      else {
        themeFade();
        mutate();
      }
    };

    const setTheme = (t: KtThemeKey) => {
      applyThemed(() => (ktTheme.value = t));
    };

    const setAccent = (name: KtAccentKey | '') => {
      applyThemed(() => {
        if (ktTheme.value === 'trashpolka') {
          ktTpAccent.value = name;
        }
        else {
          ktAccent.value = name;
        }
      });
    };

    const setGrain = (on: boolean) => {
      applyThemed(() => (ktGrain.value = on));
    };

    const toggleGrain = () => setGrain(!ktGrain.value);

    // Back-compat: the old sun/moon toggle and command palette action
    const toggleDark = () => {
      applyThemed(() => (ktTheme.value = ktTheme.value === 'light' ? 'dark' : 'light'));
    };

    return {
      ktTheme,
      ktAccent,
      ktTpAccent,
      activeAccent,
      ktGrain,
      isDarkTheme,
      setTheme,
      setAccent,
      setGrain,
      toggleGrain,
      toggleDark,
      isMenuCollapsed,
      isSmallScreen,
    };
  },
});
