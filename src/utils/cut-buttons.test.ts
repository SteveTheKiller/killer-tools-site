import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Buttons that are something else: fields that open a list, rows of a list, tabs, the words of a switch, cells of a table,
// steps on a dial and swatches. Also codes that a click copies: they're a heading on its stroke, or a line on dark paper.
const NO_BUTTONS = /"kt-copy-heading"|"(?:lookup-copy|cve-vector) kt-cut-tag"|-trigger\b|\bkt-switch-word\b|\bkt-quad-button\b|-option\b|-item\b|-tab\b|"acc"|\b(?:kt-field|kt-list-row|bit-sq|ch-checkbox|swatch)\b/;
// The menu's two buttons have the bar's own quiet piece, which is plain kt-cut
const ROLES = /\bkt-cut-(?:main|gray|bare|choice)\b|"sider-collapse kt-cut /;

const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter(file => file.endsWith('.vue') && !file.includes('demo'))
  .map(file => join('src', file));

function buttonsOf(file: string) {
  const template = readFileSync(file, 'utf8').match(/<template>[\s\S]*<\/template>/)?.[0] ?? '';
  return [...template.matchAll(/<button\b(?:[^>"]|"[^"]*")*>/g)].map(match => match[0].replace(/\s+/g, ' '));
}

describe('every button of the site', () => {
  it('is cut from paper in one of the four kinds', () => {
    const plain = files.flatMap(file => buttonsOf(file).filter(tag => !NO_BUTTONS.test(tag) && !ROLES.test(tag)).map(tag => `${file}: ${tag.slice(0, 120)}`));
    expect(plain).toEqual([]);
  });

  it('tells a screen reader whether a choice is on, or what it opens is open', () => {
    const silent = files.flatMap(file => buttonsOf(file).filter(tag => tag.includes('kt-cut-choice') && !/aria-(?:pressed|expanded)/.test(tag)).map(tag => `${file}: ${tag.slice(0, 120)}`));
    expect(silent).toEqual([]);
  });

  it('has no component library\'s button among them', () => {
    expect(files.filter(file => /<(?:n-button|NButton)\b/.test(readFileSync(file, 'utf8')))).toEqual([]);
  });
});
