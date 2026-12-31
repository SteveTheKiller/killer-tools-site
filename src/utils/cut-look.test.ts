import type { SFCTemplateBlock } from 'vue/compiler-sfc';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'vue/compiler-sfc';

type Child = NonNullable<SFCTemplateBlock['ast']>['children'][number];
type ElementNode = Extract<Child, { tag: string }>;

const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .map(file => `src/${file.replace(/\\/g, '/')}`)
  .filter(file => /\.(?:vue|css)$/.test(file) && !file.includes('demo'));
const pages = files.filter(file => file.endsWith('.vue'));

// A path such as './locales/*.json' starts no comment
const sourceOf = (file: string) => readFileSync(file, 'utf8').replace(/(?<![\w'"*])\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '');
const typed = (tag: ElementNode) => tag.props.find(prop => prop.name === 'type')?.loc.source ?? '';
const startOf = (tag: ElementNode) => tag.loc.source.slice(0, (tag.children[0]?.loc.start.offset ?? tag.loc.end.offset) - tag.loc.start.offset);

/** Every element of a page with the ones around it. */
function elementsOf(file: string) {
  const found: { tag: ElementNode, around: ElementNode[] }[] = [];
  const walk = (nodes: Child[], around: ElementNode[]) => nodes.forEach((node) => {
    if ('tag' in node) {
      found.push({ tag: node, around });
      walk(node.children, [...around, node]);
    }
  });
  walk(parse(readFileSync(file, 'utf8')).descriptor.template?.ast?.children ?? [], []);
  return found;
}

// The sizes that a dot, a ring or the handle of a slider needs to be round, and the one corner of the site
const CORNERS = /^(?:0(?:px)?|50%|inherit|(?:0 )*var\(--kt-corner\)(?: 0| var\(--kt-corner\))*)(?: !important)?$/;
// The drops that run down the page stay round, and the corners of a card are its cut
const ROUND = /\.kt-drip|\.kt-cut-card|:is\(\.kt-card, \.kt-terminal\)/;
// The browser draws these itself, and a hidden one opens the file picker
const NO_FIELDS = /range|checkbox|radio|color|file|hidden/;

describe('the cut paper look in every file', () => {
  it('has square corners, which are the one variable at zero', () => {
    expect(sourceOf('src/assets/kt-cut-paper.css')).toContain('--kt-corner: 0PX;');
    const round = files.flatMap((file) => {
      const source = sourceOf(file);
      const ruleOf = (at: number) => source.slice(0, source.lastIndexOf('{', at)).split(/[;{}]/).pop()!;
      return [...source.matchAll(/border(?:-[a-z]+)*-radius:\s*([^;}"]+)/g)]
        .filter(match => !CORNERS.test(match[1].trim()) && !ROUND.test(ruleOf(match.index)))
        .map(match => `${file}: ${match[0]}`);
    });
    expect(round).toEqual([]);
  });

  it('has no rounding from a utility class', () => {
    const round = pages.flatMap(file => elementsOf(file).filter(({ tag }) => /[\s"]!?rounded(?:-(?!none|full)[a-z0-9]+)?[\s"=]/.test(startOf(tag))).map(({ tag }) => `${file}: ${startOf(tag).slice(0, 90)}`));
    expect(round).toEqual([]);
  });

  it('has a cut field around everything that takes text', () => {
    const plain = pages.flatMap(file => elementsOf(file)
      .filter(({ tag, around }) => ['input', 'textarea'].includes(tag.tag) && !NO_FIELDS.test(typed(tag)) && ![tag, ...around].some(one => /\bkt-field\b/.test(startOf(one))))
      .map(({ tag }) => `${file}: ${startOf(tag).replace(/\s+/g, ' ').slice(0, 90)}`));
    expect(plain).toEqual([]);
  });

  it('has one dropdown, KtSelect, and no list of the browser', () => {
    const own = pages.flatMap(file => elementsOf(file)
      .filter(({ tag }) => tag.tag === 'select' || /class="[^"]*-(?:dropdown-trigger|dropdown-item|dd-option|fmt-option|enc-option)\b|class="cv-item\b/.test(startOf(tag)))
      .map(({ tag }) => `${file}: ${startOf(tag).replace(/\s+/g, ' ').slice(0, 90)}`));
    expect(own).toEqual([]);
  });
});
