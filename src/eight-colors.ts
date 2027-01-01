import type { KtAccentKey } from './themes';

// Themes that come in eight colors, where a color changes far more than the accent. The numbers are KillerUI's
// (Themes/Bruised.xaml, Mourning.xaml, Delirium.xaml and Sepulchre.xaml, and their folders in Themes/Accents and Themes/Panes).
// This is the only place for them: the build writes them into kt-eight-colors.css and index.html, so they are there with
// the first paint.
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
  /** The paper of the table headers, where the buttons have another one. */
  head?: string
  /** Small text in the accent on the page, where the accent itself is too dark for it. */
  accentText?: string
  /** The bars and the menus, where they have more colors of their own. */
  window?: Window
}

interface Window {
  /** Dark words on light paper. The page stays dark. */
  light: boolean
  menu: string
  menuEdge: string
  menuHover: string
  field: string
  line: string
  lineHover: string
  /** What is drawn in the accent. On light paper that is a dark ink of it. */
  accent: string
  accentText: string
  marker: string
  selection: [top: string, bottom: string, words: string]
  text: string
  barText: string
  close: string
}

/** What has the colors of Window: the bars, the sidebar, and everything that opens over the page. */
export const WINDOW = '#kt-sider, .kt-titlebar-shell, .kt-statusbar, .kt-list, .n-base-select-menu, .n-dropdown-menu, .acc-popup, .kt-tip, .n-dialog';

interface Theme {
  /** Where the browser keeps the chosen color. */
  saved: string
  /** What people get who pick the theme for the first time. */
  first: KtAccentKey
  looks: Record<KtAccentKey, Look>
}

/** A saved theme that is a color of another one now. The saved word stays until something else is picked. index.html and forward.js have this too. */
export const WAS_A_THEME: Partial<Record<string, [theme: 'bruised' | 'delirium', color: KtAccentKey]>> = {
  blood: ['bruised', 'red'],
  greed: ['bruised', 'green'],
  cyanotic: ['bruised', 'blue'],
  malaise: ['delirium', 'teal'],
  ectoplasm: ['delirium', 'purple'],
};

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

// The page is dark in every color. The bars and the menus are light with dark words, except in lavender, and the accent is a
// second color. The papers are made like Sepulchre's, the table headers' in the color of the bars.
function mourning(page: string, buttons: string, heads: string, around: string): Look {
  const [ground, cards, edge, menuHover, line, accent, accentText, pressed, bottom, onSelection, quiet, barText] = split(page);
  const [chrome, menu, menuEdge, hover, field, windowLine, windowAccent, ink, windowBottom, onWindowSelection, text, footer, close] = split(around);
  const [shades, [top, foot]] = [split(buttons), split(heads)];
  const light = text !== '#ffffff';
  // The paper in the middle, and a sixth darker at its foot
  const sample = light ? chrome : '#aea3c3';
  const sampleFoot = `#${toRgb(sample).map(part => Math.floor(part * 0.84).toString(16).padStart(2, '0')).join('')}`;
  return {
    paper: [0, 2, 4].map(at => `linear-gradient(${shades[at]}, ${shades[at + 1]})`),
    head: `linear-gradient(${top}, ${foot})`,
    swatch: `linear-gradient(${sample}, ${sampleFoot})`,
    piece: chrome,
    page: ground,
    chrome,
    edge,
    cards,
    field: cards,
    menu: cards,
    menuEdge: edge,
    menuHover,
    line,
    lineHover: accent,
    accent,
    accent2: pressed,
    accentText,
    muted: `rgba(${toRgb(accent).join(', ')}, 0.42)`,
    top: accent,
    bottom,
    onSelection,
    text: '#ffffff',
    quiet,
    barText,
    control: accentText,
    controlHover: accentText,
    controlPressed: pressed,
    window: { light, menu, menuEdge, menuHover: hover, field, line: windowLine, lineHover: windowAccent, accent: windowAccent, accentText: ink, marker: accent, selection: [accent, windowBottom, onWindowSelection], text, barText: footer, close },
  };
}

// The bars run from one color to another, and the page is a dark tone of the second. Red is Delirium as it always was, and
// teal and purple were the themes Malaise and Ectoplasm before. The fields of the others are as much darker than their page
// as red's.
function delirium(ends: string, muted: string, colors: string): Look {
  const [left, right] = split(ends);
  const [page, chrome, field, menu, menuEdge, menuHover, line, lineHover, accent, controlHover, controlPressed, top, bottom, onSelection, text, quiet, barText] = split(colors);
  return { swatch: `linear-gradient(${left}, ${right})`, piece: left, page, chrome, bars: `linear-gradient(90deg, ${left} 0%, ${right} 100%)`, edge: line, cards: page, field, menu, menuEdge, menuHover, line, lineHover, accent, accent2: controlPressed, muted, top, bottom, onSelection, text, quiet, barText, control: accent, controlHover, controlPressed };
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
  mourning: {
    saved: 'kt-mo-accent',
    first: 'purple',
    looks: {
      red: mourning('5e5455 463d3f 8c656c 764750 926b72 b0f2f2 b0f2f2 96d4d4 96d4d4 2c191c f8eff0 f7e6e9', 'ce8c97 a8727b dcbcc1 d9939f b57b85 91626a', 'e4a5af be8993', 'd197a1 d1a5ac 936870 c08891 deced0 8a6067 003e3e 003e3e 96dbdc 051d1d 2a181b 392327 a6191a'),
      orange: mourning('5d544f 453e3a 886955 714c31 8e6f5a b2dffe b2dffe 98c1de 98c1de 2a1b11 f7f0ec f5e8e0', 'd99b71 b2805d e4cab8 e3a276 c08964 9c6f51', 'eeb48d c89877', 'dba682 dbb398 9d755a cb9673 e6dad1 946c51 004365 004365 9ac8e9 0a1a25 291a10 382519 a81c1c'),
      yellow: mourning('58564e 413f38 77704f 5e5427 7c7653 dcc0fb dec2fd bea5db bea5db 231f0e f3f2ea eeecde', 'd6c473 b4a661 f0ecd8 dfcd78 c0b067 a09356', 'eddd93 c9bd7d', 'dbcd88 e1d7a4 a29863 cbbd78 f6f4e6 998e5a 663f8b 663f8b c6a9e5 1c1523 221e0d 2f2a15 a81c1c'),
      green: mourning('525851 3b413b 5e765b 3d5b3a 637b60 f7bbf0 f7bbf0 d7a0d1 d7a0d1 172316 eef4ed e5eee3', '91b28d 779374 b2daac 98ba93 809d7c 688065', 'a9c9a6 8fa98c', '9cb999 abc0a8 6d836b 8da989 d3dcd1 657a62 642560 642560 e1a4da 20131f 162214 202f1e a81c1c'),
      teal: mourning('4e5856 38413f 4c776f 205e53 527d75 fdb8b0 ffbdb6 dc9c96 dc9c96 0d2420 ebf4f2 dfefeb', '89c6ba 73a69c a6f0e2 8fcfc2 7bb1a7 65938a', 'a6e0d2 8dbeb2', '99cec2 add4cb 6e968d 89bdb2 dfefeb 658d84 842f28 842f28 e7a099 251311 0c231f 14302b a81c1c'),
      blue: mourning('50575d 3a4046 54738a 2f5874 5a7990 ffb9cf ffbad0 de9eb2 de9eb2 11212c ecf3f8 e1edf6', '90bede 789eba d1e1ec 96c6e9 80a9c6 6a8ca4', 'abd5f3 91b5cf', '9ec5e1 b0cde3 718fa4 8eb5d1 dfebf5 69869b 802848 802848 e9a2b9 241218 10202b 192c3a a81c1c'),
      purple: mourning('5f5c66 46444c 7e7494 776991 847a9a ffb199 ffddd2 db9884 db9884 211c2b f3f0f8 ede9f6', 'beb2d5 9e94b1 e0dce8 c6bade aa9fbe 8c839d', 'beb2d5 9e94b1', '69607c 574e69 9389aa 776991 46444c 847a9a ffb199 ffddd2 db9884 211c2b ffffff ede9f6 ffa4a3'),
      magenta: mourning('5c545b 443d43 836780 6b4968 886d85 aef5c6 aef5c6 94d6ab 94d6ab 271a26 f6eff5 f3e7f1', 'c493be a0799c f1b6ea ce9bc8 ad82a8 8b6987', 'daacd5 b690b1', 'c89ec3 cbacc8 8e6f8a b88fb3 dfd3dd 856681 004424 004424 95deae 0c1c12 261925 342432 a81c1c'),
    },
  },
  delirium: {
    saved: 'kt-de-accent',
    first: 'red',
    looks: {
      red: delirium('641d25 2f2853', '#cf1020', '343344 3e3c50 2b2a38 24212b 5c527d 9c630e 5c527d f29200 f29200 e29929 b47009 ea991e c67300 1e1f22 f4f4f0 d7d7cf b4b6b1'),
      orange: delirium('6e3a0c 182c52', '#aa6632', '2b3546 343e50 242c3a 1b222e 4a5b78 00625b 4a5b78 35d3c6 35d3c6 11c3b6 00998f 35d3c6 00aea2 0e1012 f4f4f0 d7d7cf c0c2bd'),
      yellow: delirium('73510a 47234f', '#ac8131', '3b3241 443b4a 312936 26202b 715777 336387 715777 8ccdff 8ccdff 7cbdee 5797c6 8ccdff 6aaada 0e1012 f4f4f0 d7d7cf cbcdc8'),
      green: delirium('0e4b31 522d16', '#377e5c', '2c3a34 35433d 24302b 1b2521 7c5f4e 7e2515 7c5f4e ff8269 ff8269 ed725a c34c36 ff8269 d85f48 0e1012 f4f4f0 d7d7cf c7c9c4'),
      teal: delirium('563343 365b58', '#365b58', '303638 3f4947 232a2b 171c1d 394742 6b705c 394742 c2b280 ffb199 ff8f6e e85e80 ffb199 d6957f 17171b f2f4f3 d8cfb5 b6ad9e'),
      blue: delirium('17326f 561430', '#3c61b0', '382f45 41384f 2e2739 241e2d 7f4d5e 83375c 7f4d5e ff93c4 ff93c4 ee83b4 c45e8f ff93c4 d971a1 0e1012 f4f4f0 d7d7cf babcb7'),
      purple: delirium('5e1764 004a4c', 'rgba(234, 217, 0, 0.42)', '293c3f 314548 223335 1c292b 526466 ead900 096366 ead900 ead900 eddf29 beb109 fff58a ceb600 1e1f22 f4f4f0 d7d7cf d4d6d1'),
      magenta: delirium('6e144c 40430f', '#ae3d7f', '373a2c 404335 2d3024 22241a 6e7250 667f00 6e7250 c6f135 c6f135 b6e010 94b700 c6f135 a5cb00 0e1012 f4f4f0 d7d7cf cdcfca'),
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

/** Whether the bars and the menus are light with dark words while the page is dark. */
export const hasLightWindow = (theme: string, accent?: KtAccentKey | '') => isEight(theme) && !!eightLook(theme, accent).window?.light;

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

const withRgb = (name: string, color: string) => `${name}: ${color}; ${name}-rgb: ${toRgb(color).join(', ')};`;

/** The colors of the page in every theme and color, for the stylesheet, and after them those of the bars and menus where they differ. */
export function eightRules() {
  return EIGHT_THEMES.flatMap(theme => Object.entries(eightColors[theme].looks as Theme['looks']).flatMap(([accent, look]) => {
    const html = `html[data-kt-theme='${theme}']${accent === eightColors[theme].first ? '' : `[data-kt-accent='${accent}']`}`;
    const { paper, head, accentText, window } = look;
    const page = `${html} { --kt-bg: ${look.page}; --kt-chrome: ${look.chrome};${look.bars ? ` --kt-chrome-bg: ${look.bars};` : ''} --kt-chrome-border: ${look.edge}; --kt-panel: ${look.cards}; --kt-modal: ${look.menu}; --kt-menu-border: ${look.menuEdge}; --kt-menu-hover: ${look.menuHover}; --kt-accent: ${look.accent}; --kt-accent-2: ${look.accent2}; --kt-accent-sel: ${look.muted}; --kt-accent-rgb: ${toRgb(look.accent).join(', ')}; --kt-rail-text: ${look.barText};${paper ? ` --kt-gray: ${paper[0]}; --kt-gray-hover: ${paper[1]}; --kt-gray-pressed: ${paper[2]};` : ''}${head ? ` --kt-head: ${head};` : ''}${accentText ? ` ${withRgb('--kt-accent-text', accentText)}` : ''} --kt-grain-img: url('/grain-a17.png'); }`;
    return window
      ? [page, `${html} :where(${WINDOW}) { --kt-modal: ${window.menu}; --kt-menu-border: ${window.menuEdge}; --kt-menu-hover: ${window.menuHover}; ${withRgb('--kt-accent', window.accent)} --kt-accent-2: ${window.accent}; ${withRgb('--kt-accent-text', window.accentText)} ${withRgb('--kt-card-text', window.accentText)} --marker-ink: ${window.marker}; --kt-rail-text: ${window.barText}; --kt-window-text: ${window.text}; --kt-window-close: ${window.close}; }`]
      : [page];
  })).join('\n');
}
