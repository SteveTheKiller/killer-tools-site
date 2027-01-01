import type { GlobalThemeOverrides } from 'naive-ui';
import type { EightTheme } from './eight-colors';
import { byColor, EIGHT_THEMES, eightLook, forEachEight, isEight, toRgb } from './eight-colors';
import { exposure, EXPOSURE_ACCENT, EXPOSURE_IS_OUT, EXPOSURE_ON_FILL, EXPOSURE_QUIET, EXPOSURE_TEXT } from './exposure';
import { lineVars } from './utils/cut-fields';

// ── KillerTools Grunge theme engine: six family themes + per-theme accents,
// ported from the apps/landing pages. What a first visit gets is in first-look.ts.
// Neutral themes (Dark, Light, Black) support eight accent colors; Bruised, Mourning and Sepulchre
// have eight colors of their own (eight-colors.ts), and the other grunge themes have fixed palettes.

export type KtThemeKey = 'dark' | 'light' | 'black' | EightTheme
  | 'ectoplasm' | 'decay' | 'malaise' | 'delirium' | 'trashpolka' | 'exposure';
export type KtAccentKey = 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'purple' | 'magenta';
export type KtAccentFamily = 'dark' | 'light' | 'black' | 'trashpolka' | 'exposure' | EightTheme;
type KtInkFamily = Exclude<KtAccentFamily, EightTheme>;

export const NEUTRAL_THEMES: KtThemeKey[] = ['dark', 'light', 'black'];

// Themes with an accent picker: the neutral three plus Trash Polka, Exposure and the ones in eight-colors.ts,
// which keep their own accent choices (KillerUI stores them per family)
export const ACCENT_THEMES: KtThemeKey[] = [...NEUTRAL_THEMES, 'trashpolka', 'exposure', ...EIGHT_THEMES];

export function accentFamilyOf(theme: KtThemeKey): KtAccentFamily | null {
  return ACCENT_THEMES.includes(theme) ? theme as KtAccentFamily : null;
}

function fromExposure<T>(pick: (look: typeof exposure.red) => T) {
  return Object.fromEntries(Object.entries(exposure).map(([accent, look]) => [accent, pick(look)])) as Record<KtAccentKey, T>;
}

// Per-family accent palette, copied from the app (kf.js ACCENTS). Trash Polka
// comes from KillerUI Themes/TrashPolka.xaml and Themes/Accents/TrashPolka.
// Light's accents are the family's highlighter inks: they fill things and never
// color text or outlines (see accentTriple).
export const ktAccents: Record<KtAccentFamily, Record<KtAccentKey, string>> = {
  trashpolka: { red: '#D7263D', orange: '#EE7B22', yellow: '#EED500', green: '#7A9A3A', teal: '#1E9A96', blue: '#3A6FD0', purple: '#8A4CC2', magenta: '#E4588E' },
  dark: { red: '#E25A55', orange: '#E8962C', yellow: '#EAD900', green: '#22BB56', teal: '#1FB8A8', blue: '#50AEE8', purple: '#C08FE6', magenta: '#FF6CD1' },
  light: { red: '#FF6F61', orange: '#FF9F33', yellow: '#FFE81A', green: '#6BE45C', teal: '#38DCCB', blue: '#5CC4FF', purple: '#BB80FF', magenta: '#FF7AD0' },
  black: { red: '#FF2929', orange: '#FF910A', yellow: '#FFEB00', green: '#00FF66', teal: '#0AFFE7', blue: '#298DFF', purple: '#BD37FF', magenta: '#FF2BBD' },
  exposure: fromExposure(look => look.bright),
  ...forEachEight(theme => byColor(theme, look => look.swatch)),
};

/** The color of an accent in the menu. Exposure shows the dark one that fills things, and keeps the bright one for what is small. */
export function accentSwatch(family: KtAccentFamily, accent: KtAccentKey) {
  return family === 'exposure' ? exposure[accent].fill : ktAccents[family][accent];
}

// Theme default accents (used when the user has not picked one)
export const THEME_DEFAULT_ACCENT: Partial<Record<KtThemeKey, KtAccentKey>> = {
  dark: 'blue',
  light: 'blue',
  black: 'teal',
  trashpolka: 'red',
  exposure: EXPOSURE_ACCENT,
  ...forEachEight(({ first }) => first),
};

// The muted accent per family and accent, one flat color each, for tab stripes and
// the filled part of sliders. Selected rows have their own table, ACCENT_SELECTION.
const ktAccentSel: Record<KtInkFamily, Record<KtAccentKey, string>> = {
  trashpolka: { red: '#4A1218', orange: '#55300E', yellow: '#EED500', green: '#303A1D', teal: '#153A39', blue: '#1D2D4A', purple: '#352346', magenta: '#502636' },
  dark: { red: '#5E1C1C', orange: '#5E3B16', yellow: '#2A2908', green: '#1C5E38', teal: '#1C5E5C', blue: '#1C3B5E', purple: '#411C5E', magenta: '#2A0D24' },
  black: { red: '#380000', orange: '#4E2900', yellow: '#2E2B00', green: '#003314', teal: '#003832', blue: '#0A2C50', purple: '#250038', magenta: '#2E0022' },
  light: ktAccents.light,
  exposure: fromExposure(look => look.marker),
};

// What Light draws in place of the accent wherever something is thin, and the words on its inks
const LIGHT_THIN = '#24231C';

// The lightest paper that small text in the accent lies on: a card with an output box in it, and the page
const TEXT_GROUNDS: Record<Exclude<KtInkFamily, 'light' | 'exposure'>, [card: string, page: string]> = {
  dark: ['#262626', '#333333'],
  black: ['#383838', '#202020'],
  trashpolka: ['#2a2a2a', '#333333'],
};

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [Number.parseInt(h.slice(0, 2), 16), Number.parseInt(h.slice(2, 4), 16), Number.parseInt(h.slice(4, 6), 16)];
}

function rgbToHex(rgb: [number, number, number]): string {
  return `#${rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
}

// f > 0 mixes toward white, f < 0 toward black
function shade(hex: string, f: number): string {
  const rgb = hexToRgb(hex);
  return rgbToHex(rgb.map(v => (f >= 0 ? v + (255 - v) * f : v * (1 + f))) as [number, number, number]);
}

export interface AccentTriple {
  base: string
  hover: string
  pressed: string
  sel: string
  rgb: [number, number, number]
  // Small text on a card and on the page, where the base is too dark for it (accent-text.ts)
  text?: string
  pageText?: string
}

// The accent, or as little lighter as it takes to read small text on this ground
function readableOn(ground: string, accent: string): string | undefined {
  for (let light = 0; light < 1; light += 0.01) {
    const color = shade(accent, light);
    if (contrast(color, ground) >= 4.7) {
      return light === 0 ? undefined : color;
    }
  }
  return '#ffffff';
}

export function accentTriple(theme: KtThemeKey, accent?: KtAccentKey | ''): AccentTriple | null {
  const fam = accentFamilyOf(theme);
  if (!fam || isEight(fam)) {
    return null; // the stylesheet has the colors
  }
  const name: KtAccentKey = (accent && ktAccents[fam][accent]) ? accent as KtAccentKey : THEME_DEFAULT_ACCENT[theme]!;
  const base = ktAccents[fam][name];
  const sel = ktAccentSel[fam][name];
  if (fam === 'light') {
    // Text, icons and outlines are dark; sel is the ink that fills things
    return { base: LIGHT_THIN, hover: LIGHT_THIN, pressed: LIGHT_THIN, sel, rgb: hexToRgb(LIGHT_THIN) };
  }
  const grounds = fam === 'exposure' ? [exposure[name].surface, exposure[name].page] : TEXT_GROUNDS[fam];
  const [text, pageText] = grounds.map(ground => readableOn(ground, base));
  if (fam === 'exposure') {
    const { hover, pressed } = exposure[name];
    return { base, hover, pressed, sel, rgb: hexToRgb(base), text, pageText };
  }
  if (fam === 'trashpolka') {
    // KillerUI Trash Polka: hover and pressed are the base ink itself
    return { base, hover: base, pressed: base, sel, rgb: hexToRgb(base), text, pageText };
  }
  return { base, hover: shade(base, 0.18), pressed: shade(base, -0.2), sel, rgb: hexToRgb(base), text, pageText };
}

// The CSS variables of an accent. An undefined one is taken off the page.
export function accentVars(t: AccentTriple | null): Record<string, string | undefined> {
  return {
    '--kt-accent': t?.base,
    '--kt-accent-2': t?.pressed,
    '--kt-accent-sel': t?.sel,
    '--kt-accent-rgb': t?.rgb.join(', '),
    '--kt-accent-text': t?.pageText,
    '--kt-accent-text-rgb': t?.pageText && hexToRgb(t.pageText).join(', '),
    '--kt-card-text': t?.text,
    '--kt-card-text-rgb': t?.text && hexToRgb(t.text).join(', '),
  };
}

// What a selected row looks like, KillerUI's SelectionBg and SelectionFg: the color at the top, the one at the
// bottom, and the words on it.
type SelectionLook = [top: string, bottom: string, text: string];
const ACCENT_SELECTION: Record<KtAccentFamily, Record<KtAccentKey, SelectionLook>> = {
  light: {
    red: ['#ff6f61', '#e06255', LIGHT_THIN],
    orange: ['#ff9f33', '#db892c', LIGHT_THIN],
    yellow: ['#ffe81a', '#ffd000', LIGHT_THIN],
    green: ['#6be45c', '#5cc44f', LIGHT_THIN],
    teal: ['#38dccb', '#30bdaf', LIGHT_THIN],
    blue: ['#5cc4ff', '#4fa9db', LIGHT_THIN],
    purple: ['#bb80ff', '#a571e0', LIGHT_THIN],
    magenta: ['#ff7ad0', '#db69b3', LIGHT_THIN],
  },
  dark: {
    red: ['#753838', '#4e1010', '#ffffff'],
    orange: ['#fead44', '#d8861b', '#1e1f22'],
    yellow: ['#fff8a3', '#d9c000', '#1e1f22'],
    green: ['#387552', '#104e2b', '#ffffff'],
    teal: ['#387573', '#104e4c', '#ffffff'],
    blue: ['#385575', '#102d4e', '#ffffff'],
    purple: ['#5a3875', '#33104e', '#ffffff'],
    magenta: ['#ff96e4', '#ee32b2', '#1e1f22'],
  },
  black: {
    red: ['#712020', '#510707', '#ffffff'],
    orange: ['#ffa428', '#e67e00', '#1e1f22'],
    yellow: ['#fff58a', '#e4c000', '#1e1f22'],
    green: ['#286b40', '#0d4826', '#ffffff'],
    teal: ['#1a7168', '#025148', '#ffffff'],
    blue: ['#285483', '#073363', '#ffffff'],
    purple: ['#562071', '#360751', '#ffffff'],
    magenta: ['#ff48ce', '#f31fb1', '#17171b'],
  },
  trashpolka: {
    red: ['#d7263d', '#b92134', '#ffffff'],
    orange: ['#ee7b22', '#cd6a1d', '#111111'],
    yellow: ['#eed500', '#f5c800', '#111111'],
    green: ['#7a9a3a', '#6a8632', '#111111'],
    teal: ['#1e9a96', '#1b8b87', '#111111'],
    blue: ['#3a6fd0', '#325fb3', '#ffffff'],
    purple: ['#8a4cc2', '#7741a7', '#ffffff'],
    magenta: ['#e4588e', '#cd4f80', '#111111'],
  },
  exposure: fromExposure(look => [look.top, look.bottom, EXPOSURE_ON_FILL]),
  ...forEachEight(theme => byColor(theme, ({ top, bottom, onSelection }): SelectionLook => [top, bottom, onSelection])),
};
const THEME_SELECTION: Record<Exclude<KtThemeKey, KtAccentFamily>, SelectionLook> = {
  ectoplasm: ['#fff58a', '#ceb600', '#1e1f22'],
  decay: ['#6c6f60', '#5a5e4b', '#f2f4f3'],
  malaise: ['#ffb199', '#d6957f', '#17171b'],
  delirium: ['#ea991e', '#c67300', '#1e1f22'],
};

function selectionLook(theme: KtThemeKey, accent?: KtAccentKey | ''): SelectionLook {
  const family = accentFamilyOf(theme);
  if (!family) {
    return THEME_SELECTION[theme as keyof typeof THEME_SELECTION];
  }
  return ACCENT_SELECTION[family][accent || THEME_DEFAULT_ACCENT[theme]!];
}

function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map(value => value / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// What lies over a selected row under the pointer. It is lighter, except where white words would get hard to read or the
// row is so light already that nobody would see it. Light's inks never get darker.
function selectionTint(theme: KtThemeKey, [top, bottom]: SelectionLook, darkWords: boolean) {
  if (theme === 'light') {
    return '#ffffff40';
  }
  return (darkWords ? luminance(bottom) > 0.35 : luminance(top) > 0.12) ? '#0000001f' : '#ffffff21';
}

export function selectionVars(theme: KtThemeKey, accent?: KtAccentKey | '', look = selectionLook(theme, accent)): Record<string, string> {
  const [top, bottom, text] = look;
  const darkWords = hexToRgb(text)[0] < 128;
  return {
    '--kt-selection': `linear-gradient(${top}, ${bottom})`,
    '--kt-selection-hover': selectionTint(theme, look, darkWords),
    '--kt-selection-text': text,
    '--kt-selection-shadow': darkWords ? 'none' : '0 1px 2px rgba(0, 0, 0, 0.5)',
  };
}

/** The selected rows and the fields on the bars and in the menus, where a theme has other colors there (kt-eight-colors.css). */
export function windowVars(theme: KtThemeKey, accent?: KtAccentKey | ''): Record<string, string> {
  const look = isEight(theme) ? eightLook(theme, accent).window : undefined;
  if (!look) {
    return {};
  }
  const vars = { ...selectionVars(theme, accent, look.selection), ...lineVars(look.field, look.line, look.lineHover, look.accent) };
  return Object.fromEntries(Object.entries(vars).map(([name, value]) => [name.replace(/^--(?:kt-)?/, '--window-'), value]));
}

const lightness = (hex: string) => 116 * Math.cbrt(luminance(hex)) - 16;

function contrast(one: string, two: string) {
  const [dark, light] = [luminance(one), luminance(two)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

// The lightest veil of white or black that moves every fill this many steps of lightness while the words stay easy to
// read, or the strongest one there is. The first color goes first.
function veil(fills: string[], words: string, steps: number, colors: ('#ffffff' | '#000000')[]) {
  let best = { shown: 0, tint: '#ffffff40' };
  for (const color of colors) {
    for (let part = 0.08; part <= 0.6; part += 0.01) {
      const lit = fills.map(fill => shade(fill, color === '#ffffff' ? part : -part));
      if (lit.some(fill => contrast(words, fill) < 4.55)) {
        break;
      }
      const shown = Math.min(...lit.map((fill, i) => Math.abs(lightness(fill) - lightness(fills[i]))));
      const tint = `${color}${Math.round(part * 255).toString(16).padStart(2, '0')}`;
      if (shown >= steps) {
        return tint;
      }
      if (shown > best.shown) {
        best = { shown, tint };
      }
    }
  }
  return best.tint;
}

// The accent the way the first-paint script in index.html reads it
export function accentCache(theme: KtThemeKey, accent?: KtAccentKey | ''): string | null {
  const triple = accentTriple(theme, accent);
  // Exposure's accents color the page as well
  const page = theme === 'exposure' ? [exposure[accent || EXPOSURE_ACCENT].page] : [];
  return triple && [triple.base, triple.pressed, triple.rgb.join(', '), triple.sel, ...page].join('|');
}

// An empty check box looks like an empty text field (utils/cut-fields.ts)
const EMPTY_CHECK = { color: 'var(--kt-input)', border: '1px solid var(--kt-field-line)' };

interface DarkPalette {
  bg: string
  chrome: string
  chromeBorder: string
  panel: string
  panelBorder: string
  input: string
  popup: string
  tableTd: string
  tableTh: string
  notif: string
  /* App InputHoverBrush: full-strength hover border on inputs/selects
     (Malaise sand #c2b280). Falls back to accent at 45% alpha. */
  inputHover?: string
  accent: [number, number, number]
  accentHex: string
  accentHover: string
  accentPressed: string
  accentSmall: string
  text?: string
  text2?: string
  /* Warm cream text accent on colored themes (menu hover, highlights) */
  textAccent?: string
}

// The site's one corner (--kt-corner in kt-cut-paper.css), for what Naive UI draws
const CORNERS = { borderRadius: '0', borderRadiusSmall: '0' };

// The selected row of the side menu. Its fill can be a gradient, which Naive UI can't draw, so App.vue does.
const SELECTED_ITEM = {
  itemColorActive: 'transparent',
  itemColorActiveHover: 'transparent',
  itemTextColorActive: 'var(--kt-selection-text)',
  itemIconColorActive: 'var(--kt-selection-text)',
  itemTextColorActiveHover: 'var(--kt-selection-text)',
  itemIconColorActiveHover: 'var(--kt-selection-text)',
};

function a(rgb: [number, number, number], alpha: number) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

function buildDarkOverrides(p: DarkPalette): GlobalThemeOverrides {
  const text = p.text ?? 'rgba(255, 255, 255, 0.85)';
  return {
    common: {
      ...CORNERS,
      primaryColor: `${p.accentHex}FF`,
      primaryColorHover: `${p.accentHover}FF`,
      primaryColorPressed: `${p.accentPressed}FF`,
      primaryColorSuppl: `${p.accentHover}FF`,
      bodyColor: p.bg,
      ...(p.text ? { textColorBase: p.text, textColor1: p.text, textColor2: p.text2, textColor3: p.text2 } : {}),
    },

    Notification: {
      color: p.notif,
    },

    // Checks and radios follow the theme accent (the apps' RadioAccent), not
    // primaryColor: Bruised in red, green and blue keeps the install-button green
    // or gold as primary, which would otherwise color every check box
    // Naive UI's red for code is a little too dark
    Code: { 'hue-5': '#ef8a92' },

    Checkbox: {
      ...EMPTY_CHECK,
      colorChecked: 'var(--kt-accent)',
      borderChecked: '1px solid var(--kt-accent)',
      borderFocus: '1px solid var(--kt-accent)',
      boxShadowFocus: '0 0 0 2px rgba(var(--kt-accent-rgb), 0.3)',
      checkMarkColor: '#111111',
    },

    Radio: {
      dotColorActive: 'var(--kt-accent)',
      boxShadowActive: 'inset 0 0 0 1px var(--kt-accent)',
      boxShadowFocus: 'inset 0 0 0 1px var(--kt-accent), 0 0 0 2px rgba(var(--kt-accent-rgb), 0.3)',
      boxShadowHover: 'inset 0 0 0 1px var(--kt-accent)',
    },

    AutoComplete: {
      peers: {
        InternalSelectMenu: { height: '500px', color: p.popup },
      },
    },

    Select: {
      peers: {
        // Trigger (InternalSelection): solid bg so grain doesn't bleed through
        InternalSelection: {
          color: p.input,
          colorActive: p.input,
          border: `1px solid ${a(p.accent, 0.22)}`,
          borderHover: `1px solid ${p.inputHover ?? a(p.accent, 0.45)}`,
          borderActive: `1px solid ${a(p.accent, 0.65)}`,
          borderFocus: `1px solid ${a(p.accent, 0.65)}`,
          textColor: text,
          placeholderColor: 'rgba(255, 255, 255, 0.25)',
          arrowColor: a(p.accent, 0.6),
          arrowColorDisabled: 'rgba(255, 255, 255, 0.2)',
        },
        // Dropdown popup: solid near-chrome with accent theming
        InternalSelectMenu: {
          color: p.popup,
          optionTextColor: 'rgba(255, 255, 255, 0.75)',
          optionTextColorActive: p.accentSmall,
          optionColorActive: a(p.accent, 0.10),
          optionColorActivePending: a(p.accent, 0.18),
          groupHeaderTextColor: a(hexToRgb(p.accentSmall), 0.60),
        },
      },
    },

    Menu: {
      itemHeight: '32px',
      color: 'transparent',
      ...SELECTED_ITEM,
      /* Text accent, NOT the button color: Bruised uses warm cream
         lettering while some of its controls are green or gold */
      itemTextColorChildActive: p.textAccent ?? p.text ?? p.accentSmall,
      itemIconColorChildActive: p.textAccent ?? p.text ?? p.accentHex,
      itemColorHover: 'rgba(255, 255, 255, 0.07)',
      /* Hover: accent lettering on the gray bar (stroke added in CSS) */
      itemTextColorHover: p.textAccent ?? p.text ?? p.accentSmall,
      itemIconColorHover: p.textAccent ?? p.text ?? p.accentHex,
    },

    Layout: {
      color: p.bg, // content pane
      siderColor: p.chrome, // chrome: matches the titlebar/statusbar rails
      siderBorderColor: p.chromeBorder,
    },

    Card: {
      color: p.panel,
      borderColor: p.panelBorder,
    },

    Button: {
      color: 'rgba(0, 0, 0, 0.35)',
      colorHover: a(p.accent, 0.08),
      colorPressed: 'rgba(0, 0, 0, 0.50)',
      colorFocus: a(p.accent, 0.08),
      border: '1px solid rgba(255, 255, 255, 0.12)',
      borderHover: `1px solid ${a(p.accent, 0.45)}`,
      borderPressed: `1px solid ${a(p.accent, 0.65)}`,
      borderFocus: `1px solid ${a(p.accent, 0.45)}`,
      textColor: 'rgba(255, 255, 255, 0.6)',
      textColorHover: p.accentSmall,
      textColorPressed: p.accentHover,
      textColorFocus: p.accentSmall,
      fontWeight: '500',
    },

    Input: {
      color: p.input,
      colorFocus: p.input,
      border: `1px solid ${a(p.accent, 0.22)}`,
      borderHover: `1px solid ${p.inputHover ?? a(p.accent, 0.45)}`,
      borderFocus: `1px solid ${a(p.accent, 0.65)}`,
      textColor: text,
      textColorDisabled: 'rgba(255, 255, 255, 0.3)',
      placeholderColor: 'rgba(255, 255, 255, 0.2)',
      caretColor: p.accentHex,
      boxShadowFocus: `0 0 0 2px ${a(p.accent, 0.12)}`,
    },

    Table: {
      tdColor: p.tableTd,
      thColor: p.tableTh,
    },

    Popover: {
      color: p.popup,
    },
  };
}

// What Naive UI draws on the bars and over the page, where a theme has other colors there
function buildWindowOverrides({ menu, text, barText }: NonNullable<ReturnType<typeof eightLook>['window']>, { Menu }: GlobalThemeOverrides): GlobalThemeOverrides {
  return {
    Menu: { ...Menu, itemTextColor: text, itemIconColor: text, itemTextColorHover: text, itemIconColorHover: text, itemTextColorChildActive: text, itemIconColorChildActive: text },
    Popover: { color: menu, textColor: text },
    Dropdown: { color: menu, optionTextColor: text, optionTextColorHover: text },
    Dialog: { color: menu, textColor: text, titleTextColor: text, closeIconColor: barText, closeIconColorHover: text, closeIconColorPressed: text },
  };
}

function buildLightOverrides(t: AccentTriple): GlobalThemeOverrides {
  const paler = shade(t.sel, 0.3);
  const edge = `1px solid ${LIGHT_THIN}`;
  return {
    // Filled controls: flat ink with dark words, paler with a dark edge under the mouse
    Button: {
      colorPrimary: t.sel,
      colorHoverPrimary: paler,
      colorFocusPrimary: t.sel,
      colorPressedPrimary: t.sel,
      textColorPrimary: LIGHT_THIN,
      textColorHoverPrimary: LIGHT_THIN,
      textColorFocusPrimary: LIGHT_THIN,
      textColorPressedPrimary: LIGHT_THIN,
      borderPrimary: `1px solid ${t.sel}`,
      borderHoverPrimary: edge,
      borderFocusPrimary: edge,
      borderPressedPrimary: edge,
    },
    // Naive UI's own colors for code, darkened until they have 7 to 1 on a field
    Code: { 'mono-3': '#4a4a4d', 'hue-1': '#014f70', 'hue-2': '#26478f', 'hue-3': '#7e1d7d', 'hue-4': '#295228', 'hue-5': '#803029', 'hue-5-2': '#950d32', 'hue-6': '#634401', 'hue-6-2': '#624301' },
    Checkbox: { ...EMPTY_CHECK, colorChecked: t.sel, checkMarkColor: LIGHT_THIN, borderChecked: edge },
    Switch: { railColorActive: t.sel },
    Slider: { fillColor: t.sel, fillColorHover: t.sel },
    Progress: { fillColor: t.sel },

    common: {
      ...CORNERS,
      primaryColor: `${t.base}FF`,
      primaryColorHover: `${t.hover}FF`,
      primaryColorPressed: `${t.pressed}FF`,
      primaryColorSuppl: `${t.hover}FF`,
      bodyColor: '#e0e0e0',
      textColorBase: '#1a1e22',
      textColor1: '#1a1e22',
      textColor2: '#2b2b2b',
      textColor3: '#2b2b2b',
      placeholderColor: '#6a7280',
    },

    Menu: {
      itemHeight: '32px',
      color: 'transparent',
      itemTextColor: '#1e2022',
      ...SELECTED_ITEM,
      itemTextColorHover: t.base,
    },

    Layout: {
      color: '#e0e0e0',
      siderColor: '#cccccc',
      siderBorderColor: '#b0b0b0',
    },

    Card: {
      color: '#e6e6e6',
      borderColor: '#c0c0c0',
    },

    Input: { color: '#f2f2f2', colorFocus: '#f2f2f2' },

    AutoComplete: {
      peers: {
        InternalSelectMenu: { height: '500px', color: '#d6d6d6', optionTextColor: 'rgba(0,0,0,0.75)', optionTextColorActive: t.base },
      },
    },

    Popover: {
      color: '#d6d6d6',
      textColor: '#1a1e22',
    },

    Select: {
      peers: {
        InternalSelection: { color: '#f2f2f2', colorActive: '#f2f2f2' },
        InternalSelectMenu: { color: '#d6d6d6', optionTextColor: 'rgba(0,0,0,0.75)', optionTextColorActive: t.base, optionColorActive: a(t.rgb, 0.10), optionColorActivePending: a(t.rgb, 0.15) },
      },
    },
  };
}

// Surface palettes for the dark-family themes (accent fields injected per call)
type Surfaces = Omit<DarkPalette, 'accent' | 'accentHex' | 'accentHover' | 'accentPressed' | 'accentSmall'>;
const SURFACES: Record<Exclude<KtThemeKey, 'light' | 'exposure' | EightTheme>, Surfaces> = {
  black: { bg: '#161616', chrome: '#000000', chromeBorder: '#1f1f1f', panel: '#000000', panelBorder: '#2a2a2a', input: '#000000', popup: '#202020', tableTd: '#161616', tableTh: '#161616', notif: '#202020' },
  dark: { bg: '#333333', chrome: '#1c1c1c', chromeBorder: '#3f3f3f', panel: '#3a3a3a', panelBorder: '#3f3f3f', input: '#2b2b2b', popup: '#141414', tableTd: '#2f2f2f', tableTh: '#262626', notif: '#141414' },
  // The grunge themes, ported from the landing pages (kp.css/kd.css). Unlike
  // Bruised these carry a REAL accent of their own, so textAccent is
  // that accent rather than a warm cream.
  ectoplasm: { bg: '#293c3f', chrome: '#314548', chromeBorder: '#096366', panel: '#293c3f', panelBorder: '#096366', input: '#223335', popup: '#1c292b', tableTd: '#293c3f', tableTh: '#096366', notif: '#1c292b', text: '#f4f4f0', text2: '#d7d7cf', textAccent: '#ead900' },
  decay: { bg: '#403f3b', chrome: '#514e48', chromeBorder: '#5c554c', panel: '#403f3b', panelBorder: '#5c554c', input: '#35342f', popup: '#2b2d32', tableTd: '#403f3b', tableTh: '#5c554c', notif: '#2b2d32', text: '#f2f4f3', text2: '#d8cfb5', textAccent: '#d1c8aa' },
  malaise: { bg: '#303638', chrome: '#3f4947', chromeBorder: '#394742', panel: '#303638', panelBorder: '#394742', input: '#232a2b', popup: '#171c1d', tableTd: '#303638', tableTh: '#394742', notif: '#171c1d', text: '#f2f4f3', text2: '#d8cfb5', textAccent: '#ffb199' },
  delirium: { bg: '#343344', chrome: '#3e3c50', chromeBorder: '#5c527d', panel: '#343344', panelBorder: '#5c527d', input: '#2b2a38', popup: '#24212b', tableTd: '#343344', tableTh: '#5c527d', notif: '#24212b', text: '#f4f4f0', text2: '#d7d7cf', textAccent: '#f29200' },
  // KillerUI Themes/TrashPolka.xaml: Surface #333 pane, black chrome, Pane #3a3a3a cards
  trashpolka: { bg: '#333333', chrome: '#000000', chromeBorder: '#3f3f3f', panel: '#3a3a3a', panelBorder: '#4a4a4a', input: '#000000', popup: '#121212', tableTd: '#3a3a3a', tableTh: '#2e2e2e', notif: '#121212', text: '#f2f2f2', text2: '#bdbdbd' },
};

function surfacesOf(theme: Exclude<KtThemeKey, 'light'>, accent?: KtAccentKey | ''): Surfaces {
  if (isEight(theme)) {
    const look = eightLook(theme, accent);
    return { bg: look.page, chrome: look.chrome, chromeBorder: look.edge, panel: look.cards, panelBorder: look.edge, input: look.field, popup: look.menu, tableTd: look.cards, tableTh: look.edge, notif: look.menu, text: look.text, text2: look.quiet, textAccent: look.accent };
  }
  if (theme !== 'exposure') {
    return SURFACES[theme];
  }
  const { page, bars, edge, surface, field, menu, lineHover } = exposure[accent || EXPOSURE_ACCENT];
  return { bg: page, chrome: bars, chromeBorder: edge, panel: surface, panelBorder: edge, input: field, popup: menu, tableTd: page, tableTh: surface, notif: menu, inputHover: lineHover, text: EXPOSURE_TEXT, text2: EXPOSURE_QUIET };
}

// Fixed button/control colors for the themes whose accents are in the CSS var table
const FIXED_ACCENTS: Partial<Record<KtThemeKey, AccentTriple>> = {
  // Grunge themes: base = the theme's own accent; sel = the landing tab-edge.
  // Primary/hover/pressed trios match KillerUI Themes/*.xaml (audited 2026-11-23).
  // Malaise: peach primary, mint tab edge in App.vue.
  ectoplasm: { base: '#ead900', hover: '#eddf29', pressed: '#beb109', sel: 'rgba(234, 217, 0, 0.42)', rgb: [234, 217, 0] },
  decay: { base: '#d1c8aa', hover: '#c2b280', pressed: '#9a8f68', sel: '#8a8a78', rgb: [209, 200, 170] },
  malaise: { base: '#ffb199', hover: '#ff8f6e', pressed: '#e85e80', sel: '#365b58', rgb: [255, 177, 153] },
  delirium: { base: '#f29200', hover: '#e29929', pressed: '#b47009', sel: '#cf1020', rgb: [242, 146, 0] },
};

function eightControls(theme: EightTheme, accent?: KtAccentKey | ''): AccentTriple {
  const { control, controlHover, controlPressed, muted } = eightLook(theme, accent);
  return { base: control, hover: controlHover, pressed: controlPressed, sel: muted, rgb: toRgb(control) };
}

export function buildOverridesFor(theme: KtThemeKey, accent?: KtAccentKey | ''): GlobalThemeOverrides {
  const t = accentTriple(theme, accent) ?? (isEight(theme) ? eightControls(theme, accent) : FIXED_ACCENTS[theme]!);
  if (theme === 'light') {
    return buildLightOverrides(t);
  }
  const s = surfacesOf(theme, accent);
  const own = buildDarkOverrides({ ...s, accent: t.rgb, accentHex: t.base, accentHover: t.hover, accentPressed: t.pressed, accentSmall: t.text ?? t.base });
  const around = isEight(theme) ? eightLook(theme, accent).window : undefined;
  return around ? { ...own, ...buildWindowOverrides(around, own) } : own;
}

// ── Back-compat exports (default accents) ──
export const lightThemeOverrides: GlobalThemeOverrides = buildOverridesFor('light');
export const darkThemeOverrides: GlobalThemeOverrides = buildOverridesFor('black');

export interface KtThemeDef {
  key: KtThemeKey
  label: string
  isDark: boolean
  swatchBg: string
  swatchAccent: string
}

const eightPiece = (key: EightTheme, label: string): KtThemeDef => ({ key, label, isDark: true, swatchBg: eightLook(key).piece, swatchAccent: eightLook(key).accent });

// The menu's order, the same as in the apps: the themes with accents first
export const ktThemes: KtThemeDef[] = [
  { key: 'dark', label: 'Dark', isDark: true, swatchBg: '#2b2b2b', swatchAccent: '#50AEE8' },
  { key: 'light', label: 'Light', isDark: false, swatchBg: '#e8e8e8', swatchAccent: '#5CC4FF' },
  { key: 'black', label: 'Black', isDark: true, swatchBg: '#000000', swatchAccent: '#0AFFE7' },
  { key: 'trashpolka', label: 'Trash Polka', isDark: true, swatchBg: '#000000', swatchAccent: '#D7263D' },
  ...(EXPOSURE_IS_OUT ? [{ key: 'exposure', label: 'Exposure', isDark: true, swatchBg: exposure.orange.page, swatchAccent: exposure.orange.fill } as const] : []),
  eightPiece('bruised', 'Bruised'),
  eightPiece('mourning', 'Mourning'),
  eightPiece('sepulchre', 'Sepulchre'),
  { key: 'ectoplasm', label: 'Ectoplasm', isDark: true, swatchBg: '#5e1764', swatchAccent: '#ead900' },
  { key: 'decay', label: 'Decay', isDark: true, swatchBg: '#403f3b', swatchAccent: '#d1c8aa' },
  { key: 'malaise', label: 'Malaise', isDark: true, swatchBg: '#563343', swatchAccent: '#ffb199' },
  { key: 'delirium', label: 'Delirium', isDark: true, swatchBg: '#641d25', swatchAccent: '#f29200' },
];

export const ktThemeByKey = Object.fromEntries(ktThemes.map(t => [t.key, t])) as Record<KtThemeKey, KtThemeDef>;

// The page's main buttons have the selection's gradient, as in the apps, and this is what lies over it under the pointer
// and when it is pressed. Trash Polka's are see-through and get the gradient under the pointer.
export function mainButtonVars(theme: KtThemeKey, accent?: KtAccentKey | ''): Record<string, string> {
  const [top, bottom, words] = selectionLook(theme, accent);
  const fills = [top, bottom];
  // Yellow is so light already that only its color can go paler
  const inks = theme === 'light';
  return {
    '--kt-main': `linear-gradient(${top}, ${bottom})`,
    '--kt-main-text': words,
    '--kt-main-hover': inks ? '#ffffff94' : veil(fills, words, 14, ['#ffffff', '#000000']),
    '--kt-main-pressed': inks ? '#ffffff38' : veil(fills, words, 6, ['#000000', '#ffffff']),
  };
}

// Field (text input) fill for a colored theme; neutral themes return null and
// keep their tuned CSS field tones
export function themeInputColor(theme: KtThemeKey, accent?: KtAccentKey | ''): string | null {
  if (NEUTRAL_THEMES.includes(theme)) {
    return null;
  }
  return surfacesOf(theme as Exclude<KtThemeKey, 'light'>, accent)?.input ?? null;
}
