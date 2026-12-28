// Text in the accent color asks for --kt-accent-text first. themes.ts sets that where the accent itself is too dark
// to read when it is small. Elsewhere it isn't set, and text gets the accent.
// The build runs this over every style sheet and template, so a style just says color: var(--kt-accent).
// Borders and fills keep the accent. So does large text, which App.vue lists in one rule.
export function accentText(code: string) {
  return code.replace(/(?<![-\w])color:[^;{}"'`<>]*/g, declaration => declaration
    .replace(/(?<!--kt-accent-text, )var\(--kt-accent\)/g, 'var(--kt-accent-text, var(--kt-accent))')
    .replace(/(?<!--kt-accent-text-rgb, )var\(--kt-accent-rgb\)/g, 'var(--kt-accent-text-rgb, var(--kt-accent-rgb))'));
}

export const accentTextPlugin = {
  name: 'accent-text',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    return /\.(?:vue|css)(?:$|\?)/.test(id) && code.includes('--kt-accent') ? { code: accentText(code), map: null } : undefined;
  },
};
