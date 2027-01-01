import type { KtAccentKey } from './themes';

// Themes that come in eight colors, where a color changes far more than the accent. The numbers are KillerUI's
// (Themes/Bruised.xaml, Themes/Sepulchre.xaml and their folders in Themes/Accents). This is the only place for them: the
// build writes them into kt-eight-colors.css and index.html, so they are there with the first paint.
//
// Another theme is one more entry in eightColors, and its row leaves App.vue. Only the download page can't read this file:
// forward.js has the saved names and forward.css the colors, and a test compares them.

interface Look {
  /** The color in the accent bar, and the theme's piece in the menu. */
  swatch: string
  piece: string
  page: string
  chrome: string
  /** What the bars show instead of their plain color. */
  bars?: string
  edge: string
  cards: string
  field: string
  menu: string
  menuEdge: string
  menuHover: string
  line: string
  lineHover: string
  accent: string
  accent2: string
  /** The muted accent, for tab stripes and the filled part of sliders. */
  muted: string
  /** The selected row and the main buttons. */
  top: string
  bottom: string
  onSelection: string
  text: string
  quiet: string
  barText: string
  control: string
  controlHover: string
  controlPressed: string
  /** The paper of the gray buttons and the table headers, where it isn't gray: at rest, under the pointer, pressed. */
  paper?: string[]
}

interface Theme {
  /** Where the browser keeps the chosen color. */
  saved: string
  /** What people get who pick the theme for the first time. */
  first: KtAccentKey
  looks: Record<KtAccentKey, Look>
}

/** A saved theme that is a color of Bruised now. The saved word stays until something else is picked. index.html and forward.js have this too. */
export const WAS_A_THEME: Partial<Record<string, KtAccentKey>> = { blood: 'red', greed: 'green', cyanotic: 'blue' };

const split = (colors: string) => colors.split(' ').map(color => `#${color}`);

// One dark color over the whole page with warm, pale letters. Red, green and blue were themes of their own before, and
// keep the green and gold of their controls.
function bruised(colors: string): Look {
  const [swatch, piece, page, chrome, edge, cards, menu, menuEdge, menuHover, line, lineHover, accent, bottom, quiet, control, controlHover, controlPressed] = split(colors);
  const text = '#fffde8';
  return { swatch, piece, page, chrome, edge, cards, field: chrome, menu, menuEdge, menuHover, line, lineHover, accent, accent2: text, muted: 'rgba(255, 255, 255, 0.27)', top: accent, bottom, onSelection: cards, text, quiet, barText: quiet, control, controlHover, controlPressed };
}

// The same stone in every color. The accent, the selection, the end of the bars and the paper change. The papers are the
// app's SecondaryGrayBrush in the shades it gets there (Controls/ButtonColors.cs): top and bottom of each of the three.
function sepulchre(colors: string, papers: string): Look {
  const [accent, controlHover, controlPressed, barsEnd, menuHover, top, bottom, onSelection] = split(colors);
  const shades = split(papers);
  return {
    paper: [0, 2, 4].map(at => `linear-gradient(${shades[at]}, ${shades[at + 1]})`),
    swatch: `linear-gradient(${top}, ${bottom})`,
    piece: '#3a352f',
    page: '#3a352f',
    chrome: '#454039',
    bars: `linear-gradient(90deg, #25282b 0%, ${barsEnd} 100%)`,
    edge: '#4d3d2b',
    cards: '#3a352f',
    field: '#302c26',
    menu: '#242729',
    menuEdge: '#4d3d2b',
    menuHover,
    line: '#4d3d2b',
    lineHover: accent,
    accent,
    accent2: controlPressed,
    muted: `rgba(${toRgb(accent).join(', ')}, 0.42)`,
    top,
    bottom,
    onSelection,
    text: '#f4f4f0',
    quiet: '#d7d7cf',
    barText: '#b4b6b1',
    control: accent,
    controlHover,
    controlPressed,
  };
}

export const eightColors = {
  bruised: {
    saved: 'kt-br-accent',
    first: 'red',
    looks: {
      red: bruised('cc1a2b 73000e 4c2328 240c0d 401d1d 2c1012 160607 633030 54201f 633030 a8434f f8c99e d0a884 b09e9c 1ea54c 2ebd5e 178a3f'),
      orange: bruised('e3701d 642500 642500 310e00 662907 421600 1d0802 4e1b00 7b3000 662907 a8551d f8c99e d0a884 b6a7a1 f8c99e f8c99e f8c99e'),
      yellow: bruised('edd22e 483a00 483a00 211a00 4b3d00 2e2500 140f00 382c00 594900 4b3d00 907e00 f0dc78 cab965 a8a598 f0dc78 f0dc78 f0dc78'),
      green: bruised('138a42 004d32 00462d 002115 0f4a30 002e1c 00140c 07371f 00593a 0f4a30 2a7a52 e0d49a bcb281 a6a99a e6b800 f2ca1f c19b00'),
      teal: bruised('1a8888 004143 004143 001e1f 004144 002a2c 001213 003638 00585b 004144 007979 e0d49a bcb281 98a8a9 e0d49a e0d49a e0d49a'),
      blue: bruised('1a7db0 003450 003a5a 001a28 183450 00263a 000f1a 093250 0a5478 183450 2f6f9c e0d49a bcb281 9ba3ac 1ea54c 2ebd5e 178a3f'),
      purple: bruised('991fe8 452566 452566 200f31 442861 2d1744 130720 3a1e56 5c3584 442861 7c53a3 e0d49a bcb281 a7a2ae e0d49a e0d49a e0d49a'),
      magenta: bruised('c63288 5e1844 5e1844 2d091f 5a1f43 3e0f2c 1d0413 4f1439 7b275b 5a1f43 9e4674 f8c99e d0a884 b4a6ad f8c99e f8c99e f8c99e'),
    },
  },
  sepulchre: {
    saved: 'kt-se-accent',
    first: 'teal',
    looks: {
      red: sepulchre('fea9a5 f48f8d c26866 713a39 a45553 8f5654 662f2f ffffff', 'c49b99 a07f7d f1bfbc cea3a1 ad8987 8b6e6c'),
      orange: sepulchre('ffac76 fd8f3f ca6711 783900 ab5400 9d5113 693100 ffffff', 'c49c85 a0806d f1c0a4 cea48c ad8a75 8c6f5f'),
      yellow: sepulchre('efd55f dfbf00 ae9500 5f4900 8a6b00 edd14d cead26 242729', 'b0a576 908760 d9cb91 b9ad7c 9c9268 7d7553'),
      green: sepulchre('97cd9c 7abb81 54905b 355538 4d7c52 507153 2a4b2e ffffff', '93ab95 788c7a b4d2b7 9ab39c 819683 687969'),
      teal: sepulchre('8ccac8 6bb8b6 458d8c 2c5458 407b7b 487074 204a4d ffffff', '8fa9a8 768b8a b0d1cf 96b2b1 7e9594 657877'),
      blue: sepulchre('9bc2f6 80aeec 5a84bb 334e71 4a71a5 4e6a8f 284367 ffffff', '94a6be 79889c b7cdea 9baec7 8392a8 697687'),
      purple: sepulchre('cbb5f5 ba9feb 8e76ba 53436e 7962a0 6e5f8c 493964 ffffff', 'aaa0be 8b839c d1c4e9 b2a7c7 968da8 787186'),
      magenta: sepulchre('f3a9d3 e790c3 b66998 683c56 97577e 865772 5e314c ffffff', 'bd9bae 9b7f8e e9bfd6 c7a3b6 a8899a 866e7b'),
    },
  },
} satisfies Record<string, Theme>;

export type EightTheme = keyof typeof eightColors;

export const EIGHT_THEMES = Object.keys(eightColors) as EightTheme[];

export const isEight = (theme: string): theme is EightTheme => theme in eightColors;

export const eightLook = (theme: EightTheme, accent?: KtAccentKey | ''): Look => eightColors[theme].looks[accent || eightColors[theme].first];

/** The same thing for each of these themes, by its name. */
export function forEachEight<T>(make: (theme: Theme, key: EightTheme) => T) {
  return Object.fromEntries(EIGHT_THEMES.map(key => [key, make(eightColors[key], key)])) as Record<EightTheme, T>;
}

/** One thing of a look, by color. */
export function byColor<T>({ looks }: Theme, pick: (look: Look) => T) {
  return Object.fromEntries(Object.entries(looks).map(([accent, look]) => [accent, pick(look)])) as Record<KtAccentKey, T>;
}

export function toRgb(hex: string) {
  return [1, 3, 5].map(at => Number.parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];
}

/** What index.html needs to paint the page before the app starts. */
export const eightFirstPaint = () => JSON.stringify(forEachEight(theme => ({ saved: theme.saved, first: theme.first, pages: byColor(theme, look => look.page) })));

/** The colors of the page in every theme and color, for the stylesheet. */
export function eightRules() {
  return EIGHT_THEMES.flatMap(theme => Object.entries(eightColors[theme].looks as Theme['looks']).map(([accent, look]) =>
    `html[data-kt-theme='${theme}']${accent === eightColors[theme].first ? '' : `[data-kt-accent='${accent}']`} { --kt-bg: ${look.page}; --kt-chrome: ${look.chrome};${look.bars ? ` --kt-chrome-bg: ${look.bars};` : ''} --kt-chrome-border: ${look.edge}; --kt-panel: ${look.cards}; --kt-modal: ${look.menu}; --kt-menu-border: ${look.menuEdge}; --kt-menu-hover: ${look.menuHover}; --kt-accent: ${look.accent}; --kt-accent-2: ${look.accent2}; --kt-accent-sel: ${look.muted}; --kt-accent-rgb: ${toRgb(look.accent).join(', ')}; --kt-rail-text: ${look.barText};${look.paper ? ` --kt-gray: ${look.paper[0]}; --kt-gray-hover: ${look.paper[1]}; --kt-gray-pressed: ${look.paper[2]};` : ''} --kt-grain-img: url('/grain-a17.png'); }`)).join('\n');
}
