// @vitest-environment node
import { existsSync, globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from '@vue/compiler-sfc';
import { preprocessCSS, resolveConfig } from 'vite';
import { beforeAll, describe, expect, it } from 'vitest';
import { realFont, realGap, realSide } from './real-sizes';
import { realSizesPlugin } from './real-sizes.postcss';
import { moveSizes } from './real-sizes.template';

const root = resolve(import.meta.dirname, '../..');
let config: Awaited<ReturnType<typeof resolveConfig>>;
beforeAll(async () => {
  config = await resolveConfig({ configFile: false, root, logLevel: 'silent', css: { postcss: { plugins: [realSizesPlugin()] } } }, 'build');
});
const built = async (css: string, name = 'a.css') => (await preprocessCSS(css, resolve(root, 'src', name), config)).code;
const flat = (css: string) => css.replace(/\s+/g, ' ').replace(/ ?([{}]) ?/g, '$1').trim();

describe('desktop sizes', () => {
  it('are whole pixels, and text may use half ones', () => {
    expect([1, 2, 5, 16, 25, 34].map(realGap)).toEqual([1, 2, 5, 14, 23, 31]);
    expect([44, 260, 1124].map(realSide)).toEqual([40, 234, 1012]);
    expect([11, 12, 13, 14, 16, 32].map(realFont)).toEqual([10, 11, 11.5, 12.5, 14.5, 29]);
  });

  it('stand behind each rule and leave the phone sizes alone', async () => {
    expect(flat(await built('.a { padding: 10px 1px; color: red; }')))
      .toBe('.a{padding: 10px 1px; color: red;}@media (min-width:766px){.a{padding: 9px 1px; color: red;}}');
    expect(flat(await built('@media (max-width: 765px) { .a { gap: 10px; } }'))).toBe('@media (max-width: 765px){.a{gap: 10px;}}');
    expect(flat(await built('@media (min-width: 900px) { .a { gap: 10px; } }'))).toBe('@media (min-width: 900px){.a{gap: 9px;}}');
  });

  it('count a container from its desktop width', async () => {
    expect(flat(await built('@container (max-width: 600px) { .a { gap: 10px; } }')))
      .toBe('@media not all and (min-width:766px){@container (max-width: 600px){.a{gap: 10px;}}}@media (min-width:766px){@container (max-width: 540px){.a{gap: 9px;}}}');
  });

  it('reach the sizes in a template', () => {
    const vue = moveSizes('<template>\n  <n-icon size="25" /><p class="b" style="color: red; width: 130px">x</p>\n</template>\n');
    expect(vue).toMatch(/<n-icon class="kt-s-\w+" size="25" \/><p class="b kt-s-\w+" style="color: red">/);
    expect(vue).toMatch(/\{ width: 130px !important; \}/);
    expect(vue).toMatch(/@media \(min-width: 766px\) \{ \.kt-s-\w+ \{ font-size: 23PX !important; \} \}/);
  });
});

const files = globSync(['src/**/*.vue', 'src/**/*.css', 'src/**/*.less', 'index.html'], { cwd: root }).map(f => f.replace(/\\/g, '/'));
const read = (file: string) => readFileSync(resolve(root, file), 'utf8');
// These move no box and no line, so they may end between two pixels.
const FREE = /^(?:letter-spacing|word-spacing|text-shadow|-webkit-text-stroke(?:-width)?|text-underline-offset|stroke-width|filter|transform|box-shadow|vertical-align)$/;

/** Every size with a fraction in the blocks that start at 766px or more. */
function desktopFractions(css: string) {
  const wrong: string[] = [];
  const stack: string[] = [];
  for (const [, text, end] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]*)([{};])/g)) {
    if (end === '{') {
      stack.push(text.trim());
      continue;
    }
    const [, prop, value] = text.trim().match(/^([\w-]+)\s*:([\s\S]+)$/) ?? [];
    const desktop = stack.some(s => Number(s.match(/^@media.*\(min-width:\s*([\d.]+)px\)/)?.[1]) >= 766 && !s.includes('not all'));
    if (prop && desktop && !FREE.test(prop)) {
      const steps = /^font(?:-size)?$/.test(prop) ? 2 : 1;
      for (const [size, n] of value.replace(/url\([^)]*\)|round\([^)]*\)/g, '').matchAll(/(-?(?:\d+(?:\.\d+)?|\.\d+))px\b/g)) {
        if (Math.abs(Number(n)) > 1 && Number(n) * steps % 1 !== 0) {
          wrong.push(`${stack[stack.length - 1]} { ${prop}: ${size} }`);
        }
      }
    }
    if (end === '}') {
      stack.pop();
    }
  }
  return wrong;
}

describe('every page', () => {
  it('has whole pixels on desktop screens', async () => {
    const wrong: string[] = [];
    for (const file of files.filter(f => !f.endsWith('.html'))) {
      const styles = file.endsWith('.vue')
        ? parse(moveSizes(read(file), file), { filename: file, sourceMap: false }).descriptor.styles.map(s => ({ css: s.content, lang: s.lang ?? 'css' }))
        : [{ css: read(file), lang: file.split('.').pop()! }];
      for (const { css, lang } of styles) {
        const code = await built(css.replace(/v-bind\([^)]*\)/g, 'var(--bound)'), `${file.slice(4)}.${lang}`);
        wrong.push(...desktopFractions(code).map(w => `${file}: ${w}`));
      }
    }
    expect(wrong).toEqual([]);
  }, 60_000);

  it('is never sized with zoom, and no size gets past the build', () => {
    const wrong: string[] = [];
    for (const file of files) {
      const code = read(file).replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '');
      const found = [
        /(?<![-\w.])zoom\s*:[^;]*/g,
        /--ui-scale/g,
        // Sizes and numbers from script go through px()
        /:style="[^"]*?[\s:`']\d+(?:\.\d+)?px[^"]*"/g,
        /:(?:size|width|height|indent|icon-size|collapsed-icon-size|collapsed-width|x-gap|y-gap)="[1-9]\d*"/g,
      ].flatMap(rule => [...code.matchAll(rule)]);
      wrong.push(...found.map(([text]) => `${file}: ${text.slice(0, 90)}`));
    }
    expect(wrong).toEqual([]);
  });

  it('has a file for each small picture', () => {
    const missing: string[] = [];
    for (const file of files) {
      for (const [, name, size, by = 'w'] of read(file).matchAll(/picture\('\/([\w/-]+)\.png[^']*', ([\d.]+)(?:, '(h)')?\)/g)) {
        const real = realSide(Number(size));
        missing.push(...[real, real * 2].map(n => `public/${name}-${n}${by}.png`).filter(f => !existsSync(resolve(root, f))));
      }
    }
    expect(missing).toEqual([]);
  });

  it('has the small pictures of every app in the lists of the menu, the cards and the search', () => {
    const missing: string[] = [];
    for (const file of ['src/components/ToolCard.vue', 'src/components/CollapsibleToolMenu.vue', 'src/modules/command-palette/components/command-palette-option.vue']) {
      const code = read(file);
      const sizes = (picture: RegExp) => [...new Set([...code.matchAll(picture)].map(m => realSide(Number(m[1]))))].flatMap(n => [n, n * 2]);
      const icons = sizes(/picture\(brand\.icon, ([\d.]+)\)/g);
      const names = sizes(/wordmark-(?:dark|light)\.png`, ([\d.]+), 'h'\)/g);
      const brands = [...code.matchAll(/icon: '\/brand\/([\w-]+)\.png[^']*', wm: '(\w+)'/g)];
      expect([brands.length >= 7, names.length]).toEqual([true, 2]);
      missing.push(...brands.flatMap(([, icon, wm]) => [
        ...icons.map(n => `${icon}-${n}w.png`),
        ...names.flatMap(n => [`${wm}-wordmark-dark-${n}h.png`, `${wm}-wordmark-light-${n}h.png`]),
      ]).filter(f => !existsSync(resolve(root, 'public/brand', f))));
    }
    expect(missing).toEqual([]);
  });

  it('has the sidebar logo as wide as its pictures', async () => {
    const { template, styles } = parse(read('src/layouts/base.layout.vue')).descriptor;
    const css = flat(await built(styles[0].content.replace(/v-bind\([^)]*\)/g, 'var(--bound)'), 'layouts/base.layout.less'));
    const shown = (part: string) => Number([...css.matchAll(new RegExp(`\\.sider-logo \\.${part}\\{[^}]*?(?<![-\\w])width: (\\d+)px`, 'g'))].pop()![1]);
    const asked = (part: string) => realSide(Number(template!.content.match(new RegExp(`class="${part}" v-bind="picture\\([^,]+, (\\d+)\\)`))![1]));
    expect([shown('wm-bg'), shown('wm')]).toEqual([83, 158]);
    expect([asked('wm-bg'), asked('wm')]).toEqual([83, 158]);

    // A PNG has its width in the four bytes from the 16th on.
    const wide = (file: string) => existsSync(resolve(root, 'public', file)) && readFileSync(resolve(root, 'public', file)).readUInt32BE(16);
    expect([1, 2].flatMap(n => [`app-icon-512-${83 * n}w`, `brand/killertools-wordmark-stacked-dark-${158 * n}w`, `brand/killertools-wordmark-stacked-light-${158 * n}w`].map(f => wide(`${f}.png`))))
      .toEqual([83, 158, 158, 166, 316, 316]);
  });
});
