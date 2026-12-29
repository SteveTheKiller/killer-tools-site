// Sizes in a template's style="..." and the size of an <n-icon> never pass through the CSS build, so this moves them
// into a class in the component's own styles, where real-sizes.postcss.ts gives them their desktop size.
// Only plain attributes are moved. A size that is worked out in script goes through px() from px.ts.
import { createHash } from 'node:crypto';
import { parse } from '@vue/compiler-sfc';
import { DESKTOP, realSide } from './real-sizes';

// The kinds of node Vue's parser hands out
const ELEMENT = 1;
const ATTRIBUTE = 6;
const SIZE = /\d(?:px|rem|em)\b/;
const ICON = /^(?:n-icon|NIcon)$/;

function important(list: string[]) {
  return list.map(d => `${d.replace(/\s*!important$/, '')} !important;`).join(' ');
}

export function moveSizes(code: string, filename = 'component.vue'): string {
  const template = parse(code, { filename, sourceMap: false }).descriptor.template;
  if (!template?.ast || template.lang) {
    return code;
  }
  const edits: { from: number, to: number, text: string }[] = [];
  const rules = new Map<string, string>();

  const visit = (node: any) => {
    if (node.type === ELEMENT) {
      const attr = (name: string) => node.props.find((p: any) => p.type === ATTRIBUTE && p.name === name);
      const css: string[] = [];
      const desktop: string[] = [];
      const style = attr('style');
      if (style?.value && SIZE.test(style.value.content)) {
        const all: string[] = style.value.content.split(/;(?![^(]*\))/).map((d: string) => d.trim()).filter(Boolean);
        // A line height as a factor counts from the text size, so it goes along with it.
        const moves = (d: string) => SIZE.test(d) || d.startsWith('line-height:');
        const stays = all.filter(d => !moves(d));
        css.push(...all.filter(moves));
        edits.push({ from: style.loc.start.offset, to: style.loc.end.offset, text: stays.length ? `style="${stays.join('; ')}"` : '' });
      }
      const size = ICON.test(node.tag) && attr('size');
      if (size?.value && /^\d+$/.test(size.value.content)) {
        css.push(`font-size: ${size.value.content}PX`);
        desktop.push(`font-size: ${realSide(Number(size.value.content))}PX`);
      }
      if (css.length) {
        const name = `kt-s-${createHash('sha256').update(css.join(';')).digest('hex').slice(0, 8)}`;
        rules.set(name, `.${name} { ${important(css)} }${desktop.length ? `\n@media (min-width: ${DESKTOP}px) { .${name} { ${important(desktop)} } }` : ''}`);
        const own = attr('class')?.value;
        const at = own ? own.loc.end.offset - (/["']$/.test(own.loc.source) ? 1 : 0) : node.loc.start.offset + 1 + node.tag.length;
        edits.push({ from: at, to: at, text: own ? ` ${name}` : ` class="${name}"` });
      }
    }
    for (const child of node.children ?? []) {
      visit(child);
    }
  };
  visit(template.ast);
  if (!rules.size) {
    return code;
  }
  const moved = edits.sort((a, b) => b.from - a.from).reduce((text, e) => text.slice(0, e.from) + e.text + text.slice(e.to), code);
  return `${moved}\n<style>\n${[...rules.values()].join('\n')}\n</style>\n`;
}

export const realSizesInTemplates = {
  name: 'kt-real-sizes-in-templates',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    return id.endsWith('.vue') && !id.includes('/node_modules/') ? { code: moveSizes(code, id), map: null } : undefined;
  },
};
