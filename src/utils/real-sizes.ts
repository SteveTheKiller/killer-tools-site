// The one place for the size of the desktop pages.
//
// Sizes in this repository are written as phones show them. From 766px up everything is 85% of that, and the
// finished page gets those sizes as real whole pixels, so letters, lines and icons sit on the screen's own pixels:
// real-sizes.postcss.ts writes them into the CSS, real-sizes.template.ts brings it the sizes in templates, and px()
// and realTheme() give them to scripts and Naive UI.
// Never use zoom or a transform to size the page. The browser then draws every line and letter between pixels.

export const DESKTOP = 766;
export const SCALE = 0.85;

/** Gaps, margins, corners: a whole pixel. Lines of 1px and less stay as they are. */
export function realGap(size: number): number {
  const v = Math.abs(size);
  return v <= 1 ? size : Math.sign(size) * Math.max(1, Math.round(v * SCALE));
}

/** Widths, heights and icons: a whole pixel. Whole columns get an even number, so their halves are whole as well. */
export function realSide(size: number): number {
  const v = Math.abs(size);
  return v < 300 ? realGap(size) : Math.sign(size) * Math.round(v * SCALE / 2) * 2;
}

/** Text: a whole pixel, or a half one where a whole one would be more than 2% off and could wrap a line anew. */
export function realFont(size: number): number {
  const exact = size * SCALE;
  const whole = Math.round(exact);
  return Math.abs(whole - exact) / exact <= 0.02 ? whole : Math.round(exact * 2) / 2;
}

/** A line height written as a factor, so that it comes out as whole pixels for this text size. */
export function realLine(factor: number, realFontSize: number): number {
  return Math.round(Math.round(factor * realFontSize) / realFontSize * 10000) / 10000;
}

export type SizeKind = 'gap' | 'side' | 'font';
const byKind = { gap: realGap, side: realSide, font: realFont };

/** One size for scripts, in the kind that fits. */
export function realSize(size: number, kind: SizeKind = 'side'): number {
  return byKind[kind](size);
}

/** A value of one or more pixel sizes and nothing else, like "0 12px". */
export const ONLY_SIZES = /^-?[\d.]+px(?: -?[\d.]+(?:px)?)*$/;

function kindOfKey(key: string): SizeKind {
  if (/font/i.test(key)) {
    return 'font';
  }
  return /height|width|size/i.test(key) && !/line|border|padding|margin/i.test(key) ? 'side' : 'gap';
}

/** Every pixel size in a Naive UI theme or one of the site's component themes. Colors, borders and shadows stay. */
export function realTheme<T>(theme: T, key = ''): T {
  if (typeof theme === 'string') {
    return (ONLY_SIZES.test(theme)
      ? theme.replace(/(-?[\d.]+)px/g, (_, n) => `${realSize(Number(n), kindOfKey(key))}px`)
      : theme) as T;
  }
  if (theme && typeof theme === 'object' && !Array.isArray(theme)) {
    return Object.fromEntries(Object.entries(theme).map(([k, v]) => [k, realTheme(v, k)])) as T;
  }
  return theme;
}
