import type { Ref } from 'vue';
import type { KtAccentKey, KtThemeKey } from '@/themes';
import { useMediaQuery, useStorage } from '@vueuse/core';
import { defineStore } from 'pinia';
import { computed, nextTick, watch, watchEffect } from 'vue';
import { EIGHT_THEMES, forEachEight, hasLightWindow, WAS_A_THEME } from '@/eight-colors';
import { EXPOSURE_ACCENT, EXPOSURE_IS_OUT } from '@/exposure';
import { FIRST_LOOK } from '@/first-look';
import { silverIcons, whiteOnWindow } from '@/icons';
import { accentCache, accentTriple, accentVars, mainButtonVars, selectionVars, themeInputColor, windowVars } from '@/themes';
import { fieldVars } from '@/utils/cut-fields';
import { applyExposure, clearExposure } from '@/utils/exposure-film';
import { grainTileUrl, parseColor } from '@/utils/grain-tile';
import { whiteNames } from '@/utils/px';
import { applyTrashPolka, clearTrashPolka } from '@/utils/trash-polka-layers';

const VALID_THEMES: KtThemeKey[] = ['dark', 'light', 'black', ...EIGHT_THEMES, 'ectoplasm', 'decay', 'malaise', 'delirium', 'trashpolka', ...(EXPOSURE_IS_OUT ? ['exposure' as const] : [])];
const VALID_ACCENTS: (KtAccentKey | '')[] = ['', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'magenta'];

export const useStyleStore = defineStore('style', {
  state: () => {
    // A saved choice wins over the first look. A saved theme without an accent has the theme's own one, because the
    // first look's accent belongs to its theme.
    let firstAccent: KtAccentKey | '' = FIRST_LOOK.accent;
    try {
      firstAccent = localStorage.getItem('kt-theme') ? '' : FIRST_LOOK.accent;
    }
    catch {}
    const savedTheme = useStorage<string>('kt-theme', FIRST_LOOK.theme);
    if (!WAS_A_THEME[savedTheme.value] && !VALID_THEMES.includes(savedTheme.value as KtThemeKey)) {
      savedTheme.value = FIRST_LOOK.theme;
    }

    // Each theme with eight colors keeps its own one
    const savedColors = forEachEight(({ saved, first }) => {
      const color = useStorage(saved, first) as Ref<KtAccentKey | ''>;
      if (!VALID_ACCENTS.includes(color.value)) {
        color.value = first;
      }
      return color;
    });

    // Blood, Greed and Cyanotic are three colors of Bruised now, and their saved word is read as that, here and not only
    // at the start, because a tab with an older copy of the site can still save one. It stays until something else is
    // picked, so the older copy doesn't lose it, and then the color goes to Bruised's own one.
    const savedBruised = savedColors.bruised;
    const ktTheme = computed<KtThemeKey>({
      get: () => (WAS_A_THEME[savedTheme.value] ? 'bruised' : savedTheme.value as KtThemeKey),
      set: (theme) => {
        savedBruised.value = WAS_A_THEME[savedTheme.value] ?? savedBruised.value;
        savedTheme.value = theme;
      },
    });
    const ktBrAccent = computed<KtAccentKey | ''>({
      get: () => WAS_A_THEME[savedTheme.value] ?? savedBruised.value,
      set: (accent) => {
        ktTheme.value = 'bruised';
        savedBruised.value = accent;
      },
    });

    // Accent override for the neutral themes (Dark/Light/Black).
    // Empty string = the theme's own default accent.
    const ktAccent = useStorage('kt-accent', firstAccent) as Ref<KtAccentKey | ''>;
    if (!VALID_ACCENTS.includes(ktAccent.value)) {
      ktAccent.value = '';
    }

    // Trash Polka keeps its own accent (KillerUI stores accents per family), Red by default
    const ktTpAccent = useStorage('kt-tp-accent', 'red') as Ref<KtAccentKey | ''>;
    if (!VALID_ACCENTS.includes(ktTpAccent.value)) {
      ktTpAccent.value = 'red';
    }
    // So does Exposure, in rust by default
    const ktExAccent = useStorage('kt-ex-accent', EXPOSURE_ACCENT) as Ref<KtAccentKey | ''>;
    if (!VALID_ACCENTS.includes(ktExAccent.value)) {
      ktExAccent.value = EXPOSURE_ACCENT;
    }
    const ownAccents: Partial<Record<KtThemeKey, Ref<KtAccentKey | ''>>> = { trashpolka: ktTpAccent, exposure: ktExAccent, ...savedColors, bruised: ktBrAccent };
    const accentFor = (theme: KtThemeKey) => ownAccents[theme] ?? ktAccent;
    const activeAccent = computed(() => accentFor(ktTheme.value).value);

    // Film Grain switch from the theme flyout, on by default (family app
    // behavior). Off clears --kt-grain-img so every grained surface goes flat.
    const ktGrain = useStorage('kt-grain', true) as Ref<boolean>;

    const isDarkTheme = computed(() => ktTheme.value !== 'light');
    // Ends where the desktop sizes of utils/real-sizes.ts start, so a small screen always has the full ones.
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
      whiteNames.value = ktTheme.value === 'exposure';
      silverIcons.value = ktTheme.value !== 'light';

      // Bars and menus with other colors than the page (kt-eight-colors.css)
      const around = windowVars(ktTheme.value, activeAccent.value);
      const lightWindow = whiteOnWindow.value = hasLightWindow(ktTheme.value, activeAccent.value);
      if (Object.keys(around).length) {
        d.setAttribute('data-kt-window', lightWindow ? 'light' : 'dark');
      }
      else {
        d.removeAttribute('data-kt-window');
      }
      for (const [name, value] of Object.entries(around)) {
        d.style.setProperty(name, value);
      }

      const t = accentTriple(ktTheme.value, activeAccent.value);
      // A colored theme has none of these and falls back to the static per-theme CSS table
      for (const [name, value] of Object.entries(accentVars(t))) {
        if (value) {
          d.style.setProperty(name, value);
        }
        else {
          d.style.removeProperty(name);
        }
      }
      // Every theme has its own selected rows and main buttons
      for (const [name, value] of Object.entries({ ...selectionVars(ktTheme.value, activeAccent.value), ...mainButtonVars(ktTheme.value, activeAccent.value) })) {
        d.style.setProperty(name, value);
      }
      if (t) {
        // First-paint cache (read by the index.html inline script)
        try {
          localStorage.setItem('kt-av', accentCache(ktTheme.value, activeAccent.value)!);
        }
        catch {}
      }

      const css = getComputedStyle(d);

      // Text boxes and dropdowns. The one in use has the accent's line, which is dark in Light.
      for (const [name, value] of Object.entries(fieldVars(ktTheme.value, css.getPropertyValue('--kt-accent').trim(), themeInputColor(ktTheme.value, activeAccent.value), activeAccent.value))) {
        d.style.setProperty(name, value);
      }

      // Family film grain (KillerUI GrainTexture port): one tile for every
      // grained surface, leaning toward the accent's complement, at the
      // theme's GrainOpacity (Black 0.18 highlights only, Light 0.20, Exposure 0.13, others 0.24).
      const accent = parseColor(css.getPropertyValue('--kt-accent'));
      const bg = parseColor(css.getPropertyValue('--kt-bg'));
      if (accent && bg) {
        const black = ktTheme.value === 'black';
        const opacity = black ? 0.18 : ktTheme.value === 'light' ? 0.20 : ktTheme.value === 'exposure' ? 0.13 : 0.24;
        const url = grainTileUrl(accent, bg, opacity, black);
        if (url) {
          d.style.setProperty('--kt-grain-img', `url('${url}')`);
        }
        const bars = parseColor(css.getPropertyValue('--kt-chrome'));
        if (bars && Object.keys(around).length) {
          d.style.setProperty('--window-grain', `url('${grainTileUrl(accent, bars, lightWindow ? 0.20 : 0.24, false)}')`);
        }
      }

      // Trash Polka's ink in the chosen accent
      if (ktTheme.value === 'trashpolka') {
        applyTrashPolka(activeAccent.value || 'red');
      }
      else {
        clearTrashPolka();
      }
      if (ktTheme.value === 'exposure') {
        applyExposure(activeAccent.value || EXPOSURE_ACCENT);
      }
      else {
        clearExposure();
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
      applyThemed(() => (accentFor(ktTheme.value).value = name));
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
      accentFor,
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
