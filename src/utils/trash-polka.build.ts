// Writes the tiny versions of Trash Polka's ink into kt-trash-polka.css, so they are there with the first paint.
// The file with them is only for this, so the finished site doesn't have it.
import { readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const FILE = 'brand/tp-tiny.json';

export function tinyInk(css: string) {
  const tiny: Record<'page' | 'chrome', Record<string, string>> = JSON.parse(readFileSync(resolve('public', FILE), 'utf8'));
  const rules = Object.keys(tiny.page).map(accent => `html[data-kt-theme='trashpolka']${accent === 'red' ? '' : `[data-kt-accent='${accent}']`} {
  --kt-tp-page: url('${tiny.page[accent]}');
  --kt-tp-chrome: url('${tiny.chrome[accent]}');
}`);
  return css.replace('/* %TINY_INK% */', rules.join('\n'));
}

let out = '';
export const tinyInkPlugin = {
  name: 'trash-polka-tiny-ink',
  enforce: 'pre' as const,
  configResolved(config: { root: string, build: { outDir: string } }) {
    out = resolve(config.root, config.build.outDir);
  },
  transform(code: string, id: string) {
    return /kt-trash-polka\.css(?:$|\?)/.test(id) ? { code: tinyInk(code), map: null } : undefined;
  },
  closeBundle() {
    rmSync(resolve(out, FILE), { force: true });
  },
};
