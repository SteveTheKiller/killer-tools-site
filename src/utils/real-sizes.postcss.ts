// Writes the desktop sizes of real-sizes.ts into the CSS. Each rule with a size gets a copy right behind it that
// counts from 766px up, with whole pixels. The rule itself stays, for phones. Rules for phones only are left alone.
// 30PX, in capitals, is the size itself, for the few spots that need another pixel than SCALE gives.
import { DESKTOP, realFont, realGap, realLine, realSide, SCALE } from './real-sizes';

const SIDES = /^(?:(?:min-|max-)?(?:width|height|inline-size|block-size)|flex-basis|flex|grid-template(?:-columns|-rows)?|grid-auto-(?:rows|columns)|background-size|mask-size)$/;
// Sizes of ink and of the space between letters. They never move a box off a pixel.
const EXACT = /^(?:letter-spacing|word-spacing|-webkit-text-stroke(?:-width)?|text-underline-offset|stroke-width)$/;
const SKIP = /^(?:src|content|unicode-range|size-adjust)$/;

const trim = (n: number) => String(Math.round(n * 1000) / 1000);
// Strings and url(...) hold no sizes.
function outsideStrings(value: string, change: (part: string) => string) {
  return value.split(/(url\([^)]*\)|"[^"]*"|'[^']*')/).map((part, i) => i % 2 ? part : change(part)).join('');
}

export function realValue(prop: string, value: string): string {
  if (SKIP.test(prop) || !/\d(?:px|rem|em)\b/.test(value)) {
    return value;
  }
  const isFont = prop === 'font-size' || (prop.startsWith('--') && /font-?size/i.test(prop));
  const size = (n: number) => {
    if (EXACT.test(prop)) {
      return Math.round(n * SCALE * 100) / 100;
    }
    return isFont ? realFont(n) : SIDES.test(prop) ? realSide(n) : realGap(n);
  };
  return outsideStrings(value, part => part
    // The grain is a picture of 256 x 256 pixels and stays one.
    .replace(/\b256px 256px\b/g, '\u0001')
    .replace(/(?<![\w.#-])(-?(?:\d+(?:\.\d+)?|\.\d+))(px|rem)\b/g, (_, n, unit) => `${trim(size(Number(n) * (unit === 'rem' ? 16 : 1)))}px`)
    // A size in em counts from the text size, which is already the real one. Only its fraction has to go.
    .replace(/(?<![\w.#-])(-?(?:\d+(?:\.\d+)?|\.\d+))em\b/g, (all, n) => EXACT.test(prop) || /shadow|filter|align/.test(prop) || Number(n) === 0
      ? all
      : `round(${n}em, ${isFont ? '0.5px' : '1px'})`)
    .split('\u0001')
    .join('256px 256px'));
}

function realFontShorthand(value: string): string {
  return value.replace(/(\d+(?:\.\d+)?|\.\d+)(px|rem)(?:\s*\/\s*(\d+(?:\.\d+)?|\.\d+)(px)?)?/, (_, n, unit, line, linePx) => {
    const font = realFont(Number(n) * (unit === 'rem' ? 16 : 1));
    return `${trim(font)}px${line ? `/${linePx ? `${realGap(Number(line))}px` : realLine(Number(line), font)}` : ''}`;
  });
}

function widths(params: string, side: 'min' | 'max') {
  return params.split(',').map(part => Number(part.match(new RegExp(`\\(${side}-width:\\s*([\\d.]+)px\\)`))?.[1] ?? Number.NaN));
}

/** Which screens a rule is for. Font files and the steps of an animation are no rules of their own. */
function screensOf(node: any): 'phones' | 'desktop' | 'both' | 'none' {
  let found: 'both' | 'desktop' = 'both';
  for (let p = node.parent; p && p.type !== 'root'; p = p.parent) {
    if (p.type !== 'atrule') {
      continue;
    }
    if (p.name === 'font-face' || p.name.endsWith('keyframes') || p.isReal) {
      return 'none';
    }
    if (p.name === 'media') {
      if (widths(p.params, 'max').every(w => w < DESKTOP)) {
        return 'phones';
      }
      if (widths(p.params, 'min').every(w => w >= DESKTOP)) {
        found = 'desktop';
      }
    }
  }
  return found;
}

/** Gives every size in a rule its desktop value, and says whether that changed anything. */
function convert(rule: any): boolean {
  let changed = false;
  let font = 0;
  rule.walkDecls((decl: any) => {
    const before = decl.value;
    decl.value = decl.prop === 'font' ? realFontShorthand(before) : realValue(decl.prop, before);
    const own = decl.prop === 'font-size' ? decl.value.match(/^([\d.]+)px$/) : decl.prop === 'font' ? decl.value.match(/([\d.]+)px/) : null;
    font = own ? Number(own[1]) : font;
    changed ||= decl.value !== before;
  });
  rule.walkDecls('line-height', (decl: any) => {
    if (font && /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(decl.value) && Number(decl.value) > 0) {
      const line = String(realLine(Number(decl.value), font));
      changed ||= line !== decl.value;
      decl.value = line;
    }
  });
  return changed;
}

function all(root: any, walk: string, ...filter: any[]): any[] {
  const found: any[] = [];
  root[walk](...filter, (node: any) => {
    found.push(node);
  });
  return found;
}

/** The PostCSS plugin. Vite hands its own PostCSS in, so there's no package to add. */
export function realSizesPlugin() {
  return {
    postcssPlugin: 'kt-real-sizes',
    OnceExit(root: any, { AtRule }: any) {
      const media = (params: string, inside: any, source: any) => {
        const rule = new AtRule({ name: 'media', params, source });
        rule.append(inside);
        return rule;
      };
      const behind = (rule: any, copy: any) => rule.after(media(`(min-width:${DESKTOP}px)`, copy, rule.source));

      // What is in a container is smaller on desktop pages, so its rules count from a width as much smaller there.
      for (const rule of all(root, 'walkAtRules', 'container')) {
        if (screensOf(rule) !== 'phones') {
          const copy = rule.clone({ params: rule.params.replace(/(\d+(?:\.\d+)?)px/g, (_: string, n: string) => `${Math.round(Number(n) * SCALE)}px`) });
          convert(copy);
          behind(rule, copy);
          const phones = rule.clone();
          copy.isReal = phones.isReal = true;
          rule.replaceWith(media(`not all and (min-width:${DESKTOP}px)`, phones, rule.source));
        }
      }
      for (const rule of all(root, 'walkRules')) {
        const screens = screensOf(rule);
        if (screens === 'desktop') {
          convert(rule);
        }
        else if (screens === 'both') {
          const copy = rule.clone();
          if (convert(copy)) {
            behind(rule, copy);
          }
        }
      }
      for (const rule of all(root, 'walkAtRules', /keyframes$/)) {
        const screens = screensOf(rule);
        const copy = rule.clone();
        if (screens !== 'phones' && convert(copy)) {
          screens === 'desktop' ? rule.replaceWith(copy) : behind(rule, copy);
        }
      }
      root.walkDecls((decl: any) => {
        if (/\dPX\b/.test(decl.value)) {
          decl.value = decl.value.replace(/(\d)PX\b/g, '$1px');
        }
      });
    },
  };
}
realSizesPlugin.postcss = true;
