import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import KtIcon from '@/components/KtIcon.vue';
import { runnerMarkup, silverIcons } from '.';
import icons from './killer-icons.json';

// The apps have their own icon, which goes with their name (APP_BRAND)
const APPS = ['/killendar', '/killer-bench', '/killer-notes', '/killer-pdf', '/killer-scan', '/killer-shell', '/killer-shot'];
// The arrow that folds the sidebar, Reddit's logo and the small check mark that says a permission is on
const PLAIN = ['layouts/base.layout.vue @vicons/tabler', 'components/MenuLayout.vue @tabler/icons-vue', 'tools/chmod-calculator/chmod-calculator.vue icon-mdi-check'];
const src = resolve(__dirname, '..');
const read = (file: string) => readFileSync(join(src, file), 'utf8');

// Read from the files, because the tools bring every language with them
const tools = readdirSync(join(src, 'tools'), { withFileTypes: true })
  .filter(entry => entry.isDirectory() && existsSync(join(src, 'tools', entry.name, 'index.ts')))
  .map(({ name }) => read(`tools/${name}/index.ts`))
  .map(code => ({ path: code.match(/^ {2}path: '([^']+)',$/m)?.[1], icon: code.match(/^ {2}icon: '([^']+)',$/m)?.[1] }));

describe('the Killer icons', () => {
  it('has one for every tool, and the apps keep theirs', () => {
    expect(tools.length).toBeGreaterThan(70);
    expect(tools.filter(({ icon }) => !icon || !(icon in icons)).map(({ path }) => path).sort()).toEqual(APPS);
  });

  it('has a different one for every tool', () => {
    const used = tools.flatMap(({ icon }) => icon ?? []);
    expect(used.filter((icon, n) => used.indexOf(icon) !== n)).toEqual([]);
  });

  it('are the only ones, apart from small arrows, the close X and the logos of others', () => {
    const plain = /^(?:icon-|~icons\/)mdi[-/](?:chevron-(?:right|down)|triangle-down|github|close)$/;
    const others = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter(file => /\.(?:vue|ts)$/.test(file) && !/(?:\.test|\.d|real-sizes\.template)\.ts$/.test(file))
      .flatMap(file => [...read(file).matchAll(/(?:icon-mdi-|~icons\/)[\w/-]+|@vicons\/\w+|@tabler\/[\w-]+/g)].map(([use]) => ({ where: `${file.replace(/\\/g, '/')} ${use}`, use })))
      .filter(({ where, use }) => !plain.test(use) && !PLAIN.includes(where))
      .map(({ where }) => where);
    expect(others).toEqual([]);
  });

  it('is a picture of the drawing as it came', () => {
    const image = mount(KtIcon, { props: { name: 'copy' } }).element as HTMLImageElement;
    const [kind, drawing] = image.src.split(',');
    expect(kind).toBe('data:image/svg+xml');
    const svg = new DOMParser().parseFromString(decodeURIComponent(drawing), 'image/svg+xml').documentElement;
    expect([svg.tagName, svg.getAttribute('viewBox')]).toEqual(['svg', '-2 -2 20 20']);
    expect(decodeURIComponent(drawing)).toContain(icons.copy);
  });

  it('has silver edges in the dark themes, from top to bottom, and its own white ones in Light', async () => {
    const copy = mount(KtIcon, { props: { name: 'copy' } });
    const bug = mount(KtIcon, { props: { name: 'bug-search', alive: true } });
    const drawings = () => [decodeURIComponent((copy.element as HTMLImageElement).src), bug.html()];
    const colors = (drawing: string) => [...new Set(drawing.match(/#[\da-f]{6}/g))].sort();

    silverIcons.value = true;
    await nextTick();
    for (const drawing of drawings()) {
      expect(colors(drawing)).toEqual(['#070707', '#808080', '#b8b8b8', '#c0c0c0']);
      expect(drawing).toMatch(/x1="0" y1="0" x2="0" y2="16"/);
    }

    silverIcons.value = false;
    await nextTick();
    for (const drawing of drawings()) {
      expect(colors(drawing)).toEqual(['#070707', '#b4b4b4', '#f1f1f1', '#ffffff']);
    }
  });

  it('draws two running bugs with color names of their own', () => {
    const names = (id: string) => [...runnerMarkup(id).matchAll(/ id="([^"]+)"/g)].map(([, name]) => name);
    expect(names('a').length).toBeGreaterThan(0);
    expect(names('a').filter(name => names('b').includes(name))).toEqual([]);
    expect([...runnerMarkup('a').matchAll(/url\(#([^)]+)\)/g)].filter(([, name]) => !names('a').includes(name))).toEqual([]);
  });

  it('gives running legs to the one bug that is asked for them, and to no other icon', () => {
    const legs = (name: 'bug-search' | 'copy', alive: boolean) => mount(KtIcon, { props: { name, alive } }).html().includes('bug-search-legs');
    expect([legs('bug-search', true), legs('bug-search', false), legs('copy', true)]).toEqual([true, false, false]);
  });
});
