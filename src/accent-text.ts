// Text that is easy to read. The build runs both of these over every style sheet and template, so a new tool gets it
// without doing anything.

// Text in the accent color asks for --kt-accent-text first. themes.ts sets that where the accent itself is too dark
// to read when it is small. Elsewhere it isn't set, and text gets the accent. So a style just says color: var(--kt-accent).
// Borders and fills keep the accent. So does large text, which App.vue lists in one rule.
const TEXT = /(?<![-\w])color:[^;{}"'`<>]*/g;

export function accentText(code: string) {
  return code.replace(TEXT, declaration => declaration
    .replace(/(?<!--kt-accent-text, )var\(--kt-accent\)/g, 'var(--kt-accent-text, var(--kt-accent))')
    .replace(/(?<!--kt-accent-text-rgb, )var\(--kt-accent-rgb\)/g, 'var(--kt-accent-text-rgb, var(--kt-accent-rgb))'));
}

/** How strong faded white text is at least. It has 4.5 to 1 with this on every paper in every dark theme. */
const WHITE = 0.78;
/** All the gray text in Light, the same as in the apps. It has 10 to 1 on the page and 12 to 1 on a card. */
const LIGHT_GRAY = '#2b2b2b';

// Faded text is written as white, black or the accent with a low alpha. The accent isn't faded at all, because it is only
// just readable at full strength. What is locked or only a hint in an empty field
// stays as faint as it is written.
export function readableText(code: string) {
  return code.replace(TEXT, (declaration, at: number) => {
    const open = code.lastIndexOf('{', at);
    const selector = code.slice(0, open).match(/[^{};]*$/)?.[0] ?? '';
    if (/::placeholder|disabled/.test(selector)) {
      return declaration;
    }
    return declaration
      .replace(/rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*([\d.]+)\s*\)/g, (color, alpha) => Number(alpha) < WHITE ? `rgba(255, 255, 255, ${WHITE})` : color)
      .replace(/rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*([\d.]+)\s*\)/g, (color, alpha) => Number(alpha) < 0.85 ? LIGHT_GRAY : color)
      .replace(/(var\(--kt-accent-(?:text-)?rgb(?:, var\(--kt-accent-rgb\))?\)\s*,\s*)[\d.]+/g, '$11');
  });
}

export const accentTextPlugin = {
  name: 'accent-text',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    return /\.(?:vue|css)(?:$|\?)/.test(id) && code.includes('color:') ? { code: readableText(accentText(code)), map: null } : undefined;
  },
};
