import type { KtAccentKey } from './themes';

// Bruised, one dark color over the whole page with warm, pale letters. Red, green and blue were themes of their own
// before: Blood, Greed and Cyanotic. The numbers are KillerUI's (Themes/Bruised.xaml and Themes/Accents/Bruised). This is
// the only place for them: the build writes them into kt-bruised.css and index.html, so they are there with the first
// paint. public/setup/forward.css has a copy that a test compares.

/** A saved theme that is a color of Bruised now. The saved word stays until something else is picked. index.html and forward.js have this too. */
export const WAS_A_THEME: Partial<Record<string, KtAccentKey>> = { blood: 'red', greed: 'green', cyanotic: 'blue' };

/** What people get who pick Bruised for the first time. */
export const BRUISED_ACCENT: KtAccentKey = 'red';

export const BRUISED_TEXT = '#fffde8';

const COLUMNS = ['swatch', 'piece', 'page', 'bars', 'edge', 'cards', 'menu', 'menuEdge', 'menuHover', 'line', 'lineHover', 'warm', 'bottom', 'quiet', 'control', 'controlHover', 'controlPressed'] as const;
type Look = Record<typeof COLUMNS[number], string>;

const row = (colors: string) => Object.fromEntries(colors.split(' ').map((color, i) => [COLUMNS[i], `#${color}`])) as Look;

export const bruised: Record<KtAccentKey, Look> = {
  red: row('cc1a2b 73000e 4c2328 240c0d 401d1d 2c1012 160607 633030 54201f 633030 a8434f f8c99e d0a884 b09e9c 1ea54c 2ebd5e 178a3f'),
  orange: row('e3701d 642500 642500 310e00 662907 421600 1d0802 4e1b00 7b3000 662907 a8551d f8c99e d0a884 b6a7a1 f8c99e f8c99e f8c99e'),
  yellow: row('edd22e 483a00 483a00 211a00 4b3d00 2e2500 140f00 382c00 594900 4b3d00 907e00 f0dc78 cab965 a8a598 f0dc78 f0dc78 f0dc78'),
  green: row('138a42 004d32 00462d 002115 0f4a30 002e1c 00140c 07371f 00593a 0f4a30 2a7a52 e0d49a bcb281 a6a99a e6b800 f2ca1f c19b00'),
  teal: row('1a8888 004143 004143 001e1f 004144 002a2c 001213 003638 00585b 004144 007979 e0d49a bcb281 98a8a9 e0d49a e0d49a e0d49a'),
  blue: row('1a7db0 003450 003a5a 001a28 183450 00263a 000f1a 093250 0a5478 183450 2f6f9c e0d49a bcb281 9ba3ac 1ea54c 2ebd5e 178a3f'),
  purple: row('991fe8 452566 452566 200f31 442861 2d1744 130720 3a1e56 5c3584 442861 7c53a3 e0d49a bcb281 a7a2ae e0d49a e0d49a e0d49a'),
  magenta: row('c63288 5e1844 5e1844 2d091f 5a1f43 3e0f2c 1d0413 4f1439 7b275b 5a1f43 9e4674 f8c99e d0a884 b4a6ad f8c99e f8c99e f8c99e'),
};

export const bruisedLook = (accent?: KtAccentKey | '') => bruised[accent || BRUISED_ACCENT];

export const toRgb = (hex: string) => [1, 3, 5].map(at => Number.parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];

/** One column of the table, by color. */
export function bruisedColumn(name: typeof COLUMNS[number]) {
  return Object.fromEntries(Object.entries(bruised).map(([accent, look]) => [accent, look[name]])) as Record<KtAccentKey, string>;
}

/** The colors of the page in every color, for the stylesheet. */
export function bruisedRules() {
  return Object.entries(bruised).map(([accent, { page, bars, edge, cards, menu, menuEdge, menuHover, warm, quiet }]) =>
    `html[data-kt-theme='bruised']${accent === BRUISED_ACCENT ? '' : `[data-kt-accent='${accent}']`} { --kt-bg: ${page}; --kt-chrome: ${bars}; --kt-chrome-border: ${edge}; --kt-panel: ${cards}; --kt-modal: ${menu}; --kt-menu-border: ${menuEdge}; --kt-menu-hover: ${menuHover}; --kt-accent: ${warm}; --kt-accent-2: ${BRUISED_TEXT}; --kt-accent-sel: rgba(255, 255, 255, 0.27); --kt-accent-rgb: ${toRgb(warm).join(', ')}; --kt-rail-text: ${quiet}; --kt-grain-img: url('/grain-a17.png'); }`).join('\n');
}
