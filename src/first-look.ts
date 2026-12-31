import type { KtAccentKey, KtThemeKey } from './themes';
import { accentCache } from './themes';

// What a first visit opens with. This is the only place to change it: the store reads it, and the build
// writes it into the script in index.html that paints the page before the app starts.
export const FIRST_LOOK: { theme: KtThemeKey, accent: KtAccentKey } = { theme: 'dark', accent: 'orange' };

export function withFirstLook(html: string) {
  const { theme, accent } = FIRST_LOOK;
  return html.replace('%FIRST_THEME%', theme).replace('%FIRST_ACCENT%', accentCache(theme, accent) ?? '');
}
