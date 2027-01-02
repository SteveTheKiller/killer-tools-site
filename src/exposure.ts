import type { KtAccentKey } from './themes';

// Exposure, the theme that looks like a damaged strip of film. Its accent colors the whole window, so every accent has
// its own surfaces. The numbers are KillerUI's (Themes/Exposure.xaml and Themes/Accents/Exposure). This is the only
// place for them: the build writes them into kt-exposure.css, so they are there with the first paint.

export const EXPOSURE_TEXT = '#f6ead8';
export const EXPOSURE_QUIET = '#c9b698';
/** The words on everything that is filled with an accent. */
export const EXPOSURE_ON_FILL = '#f6ead6';

const COLUMNS = ['bright', 'hover', 'pressed', 'fill', 'marker', 'top', 'bottom', 'page', 'bars', 'surface', 'field', 'menu', 'edge', 'menuHover', 'line', 'lineHover'] as const;
type Look = Record<typeof COLUMNS[number], string>;

const row = (colors: string) => Object.fromEntries(colors.split(' ').map((color, i) => [COLUMNS[i], `#${color.toLowerCase()}`])) as Look;

export const exposure: Record<KtAccentKey, Look> = {
  // Oxblood
  red: row('E64843 F36E69 B83A35 57070A 75090D 5A070A 520709 1D0E0F 150A0A 261313 100707 1A0C0C 422021 421F1F 592C2C A94C4D'),
  // Rust
  orange: row('F26727 FF8A54 C2531F 662108 8A2D0B 6A2308 612008 1D120E 150D0A 261812 100907 1A100C 42291F 42281E 59372B A9644A'),
  // Dark amber
  yellow: row('F2A218 FFBC47 C28213 5C3605 7C4906 5F3805 573304 1D170E 15100A 261E11 100C07 1A130B 42331F 42321D 59442A A97E47'),
  // Bottle green
  green: row('46B855 62C36F 389344 0B381A 0F4C23 0C3A1B 0B3519 111C15 0B140F 16261B 08100B 0F1912 26412D 25412D 33583E 5AA770'),
  // Deep teal
  teal: row('39BDB8 58C8C4 2D9793 053C40 075156 053E42 05393D 0F1B1C 0B1414 132526 070F0F 0D1819 213F41 203F40 2D5557 4EA0A4'),
  // Prussian blue
  blue: row('50A2EB 75BBF9 4082BC 082852 0B366E 082A55 08264E 10151C 0B0F14 131B26 070B0F 0D1219 222F41 212F40 2D4057 5075A4'),
  // Aubergine
  purple: row('B770E0 CB8FEE 935AB4 3C154C 511D67 3E1650 391449 1A121C 120C14 221726 0E090F 160F19 3B2741 3A2640 4F3657 9360A4'),
  // Wine
  magenta: row('EB50A2 F975BB BC4082 540A2D 720E3C 580B2E 500A2A 1D0F16 150B0F 26141B 10070B 1A0D13 422230 42212F 592E41 A95076'),
};

/** Rust is what people get who pick Exposure for the first time. */
export const EXPOSURE_ACCENT: KtAccentKey = 'orange';

/** The light edge of the pane: gray with a touch of the accent, and as bright in every accent as the gray alone. */
export function paneEdge(accent: KtAccentKey) {
  const [GRAY, TOUCH, STRONG] = [187, 0.38, 0.35];
  const [r, g, b] = [1, 3, 5].map(at => Number.parseInt(exposure[accent].bright.slice(at, at + 2), 16));
  const bright = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return `rgb(${[r, g, b].map(value => Math.round(GRAY + TOUCH * (value - bright))).join(' ')} / ${STRONG * 100}%)`;
}

/** The colors of the page in every accent, for the stylesheet. */
export function exposureRules() {
  return Object.entries(exposure).map(([accent, { bright, pressed, marker, page, bars, surface, menu, edge, menuHover }]) => {
    const rgb = [1, 3, 5].map(at => Number.parseInt(bright.slice(at, at + 2), 16)).join(', ');
    return `html[data-kt-theme='exposure']${accent === EXPOSURE_ACCENT ? '' : `[data-kt-accent='${accent}']`} {
  --kt-bg: ${page};
  --kt-chrome: ${bars};
  --kt-chrome-border: ${edge};
  --kt-panel: ${surface};
  --kt-modal: ${menu};
  --kt-menu-border: ${edge};
  --kt-menu-hover: ${menuHover};
  --kt-accent: ${bright};
  --kt-accent-2: ${pressed};
  --kt-accent-sel: ${marker};
  --kt-accent-rgb: ${rgb};
  --kt-ex-pane-edge: ${paneEdge(accent as KtAccentKey)};
}`;
  }).join('\n');
}
