import type { GlobalThemeOverrides } from 'naive-ui';
import { darkTheme } from 'naive-ui';
import { ONLY_SIZES, realTheme } from './real-sizes';

function sizesOf(vars: object) {
  return Object.fromEntries(Object.entries(vars).filter(([, value]) => typeof value === 'string' && ONLY_SIZES.test(value)));
}

function merge(under: any, over: any): any {
  const all = { ...under };
  for (const [key, value] of Object.entries(over ?? {})) {
    all[key] = value && typeof value === 'object' && !Array.isArray(value) ? merge(all[key] ?? {}, value) : value;
  }
  return all;
}

// Naive UI's own sizes are the same in its light and dark themes. They're read from it, so an update of
// Naive UI brings its new sizes along.
const { common, name: _name, ...components } = darkTheme as Record<string, any>;
const ownSizes: Record<string, any> = { common: realTheme(sizesOf(common)) };
for (const [name, theme] of Object.entries(components)) {
  const self = theme?.self?.(common);
  if (self) {
    ownSizes[name] = realTheme(sizesOf(self));
  }
}

/** The site's Naive UI theme with every size as desktop pages show it. */
export function realNaive(theme: GlobalThemeOverrides): GlobalThemeOverrides {
  return merge(ownSizes, realTheme(theme));
}
