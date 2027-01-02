import type { KtAccentKey, KtThemeKey } from './themes';
import { eightFirstPaint } from './eight-colors';
import { accentCache } from './themes';

// What a first visit opens with. This is the only place to change it: the store reads it, and the build
// writes it into the script in index.html that paints the page before the app starts, with the page colors of the themes in eight-colors.ts.
// Exposure's orange is rust. The gray themes start with the same accent.
export const FIRST_LOOK: { theme: KtThemeKey, accent: KtAccentKey } = { theme: 'exposure', accent: 'orange' };

export function withFirstLook(html: string) {
  const { theme, accent } = FIRST_LOOK;
  return html.replace('%FIRST_THEME%', theme).replace('%FIRST_ACCENT%', accentCache(theme, accent) ?? '').replace('%EIGHT_COLORS%', eightFirstPaint());
}
