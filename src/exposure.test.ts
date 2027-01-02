import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exposure, EXPOSURE_ON_FILL, EXPOSURE_QUIET, EXPOSURE_TEXT, exposureRules, paneEdge } from './exposure';
import { accentTriple, buildOverridesFor, ktAccents, selectionVars } from './themes';
import { edgePrint } from './utils/exposure-print';
import { TITLE_INKS, TITLE_WORDS } from './utils/title-colors';

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(at => Number.parseInt(hex.slice(at, at + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(one: string, two: string) {
  const [light, dark] = [luminance(one), luminance(two)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

const accents = Object.keys(ktAccents.dark) as (keyof typeof exposure)[];

describe('exposure', () => {
  it.each(accents)('is easy to read in %s, on every surface and on what is filled', (accent) => {
    const { page, bars, surface, field, menu, menuHover, fill, marker, top, bottom } = exposure[accent];
    for (const ground of [page, bars, surface, field, menu, menuHover]) {
      expect(contrast(EXPOSURE_TEXT, ground), ground).toBeGreaterThanOrEqual(4.5);
      expect(contrast(EXPOSURE_QUIET, ground), ground).toBeGreaterThanOrEqual(4.5);
    }
    for (const ground of [fill, marker, top, bottom]) {
      expect(contrast(EXPOSURE_ON_FILL, ground), ground).toBeGreaterThanOrEqual(4.5);
    }
    const { base, text, pageText } = accentTriple('exposure', accent)!;
    expect(contrast(text ?? base, surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(pageText ?? base, page)).toBeGreaterThanOrEqual(4.5);
  });

  it('colors the whole page with the accent, and opens in rust', () => {
    expect(buildOverridesFor('exposure', 'blue').common!.bodyColor).toBe('#10151c');
    expect(buildOverridesFor('exposure', '').common!.bodyColor).toBe('#1d120e');
    expect(selectionVars('exposure', 'blue')['--kt-selection']).toBe('linear-gradient(#082a55, #08264e)');
    const rules = exposureRules();
    expect(rules).toContain(`html[data-kt-theme='exposure'] {\n  --kt-bg: #1d120e;`);
    expect(rules).toContain(`html[data-kt-theme='exposure'][data-kt-accent='blue'] {\n  --kt-bg: #10151c;`);
  });

  it('has a pane edge with a touch of the accent, as bright in every accent as a gray one', () => {
    const edges = accents.map(accent => paneEdge(accent).match(/\d+/g)!.slice(0, 3).map(Number));
    for (const [r, g, b] of edges) {
      expect(Math.abs(0.2126 * r + 0.7152 * g + 0.0722 * b - 187)).toBeLessThan(1);
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeGreaterThan(15);
    }
    const [r, g, b] = paneEdge('orange').match(/\d+/g)!.map(Number);
    expect(r > g && g > b).toBe(true);
    expect(exposureRules()).toContain(`--kt-ex-pane-edge: ${paneEdge('orange')};`);
  });

  it('prints the film\'s name first in a bar, and leaves out the barcode and the number where there is no room', () => {
    const pieces = (free: number) => {
      const print = edgePrint('orange', 400 + free, 34, 17, [[0, 200], [200 + free, 400 + free]]);
      return [...print.matchAll(/KILLER 400|>\d+A?<|v11\.2h/g)].map(([piece]) => piece.startsWith('K') ? 'name' : piece.startsWith('>') ? 'number' : 'bar').filter((piece, i, all) => piece !== all[i - 1]);
    };
    expect(pieces(110)).toEqual([]);
    expect(pieces(150)).toEqual(['name']);
    expect(pieces(200)).toEqual(['name', 'number']);
    expect(pieces(330)).toEqual(['name', 'number', 'bar']);
    for (let free = 0; free < 900; free += 7) {
      expect(pieces(free)[0] ?? 'name', `${free}`).toBe('name');
    }
  });

  it('has its headings in light letters on a marker stroke in the accent\'s dark tone', () => {
    const style = readFileSync('src/assets/kt-exposure.css', 'utf8');
    expect(style).toContain(`html[data-kt-theme='exposure'] { --marker-ink: var(--kt-accent-sel); }`);
    expect(style).toMatch(/\[data-marker\] \{ color: var\(--marker-words, #f6ead6\) !important;/);
  });

  it('leaves the titles of the scripts and modules alone, whose light letters are easy to read on every stroke', () => {
    for (const [name, ink] of Object.entries(TITLE_INKS)) {
      expect(contrast(TITLE_WORDS, ink), name).toBeGreaterThanOrEqual(4.5);
    }
    // No rule colors the letters on a stroke without asking for the title's own color
    const rules = ['kt-cut-paper', 'kt-exposure', 'kt-eight-colors', 'kt-trash-polka', 'kt-terminal'].flatMap(file => readFileSync(`src/assets/${file}.css`, 'utf8').match(/\[data-marker\] \{[^}]*\}/g) ?? []).filter(rule => /[\s{;]color:/.test(rule));
    expect(rules.length).toBeGreaterThanOrEqual(3);
    for (const rule of rules) {
      expect(rule).toMatch(/[\s{;]color: var\(--marker-words, /);
    }
  });
});
