import { describe, expect, it } from 'vitest';
import { exposure, EXPOSURE_ON_FILL, EXPOSURE_QUIET, EXPOSURE_TEXT, exposureRules } from './exposure';
import { accentTriple, buildOverridesFor, ktAccents, selectionVars } from './themes';
import { filmMask } from './utils/exposure-film';
import { pencilRing } from './utils/marker-stroke';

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
    const { page, bars, surface, field, menu, menuHover, fill, top, bottom } = exposure[accent];
    for (const ground of [page, bars, surface, field, menu, menuHover]) {
      expect(contrast(EXPOSURE_TEXT, ground), ground).toBeGreaterThanOrEqual(4.5);
      expect(contrast(EXPOSURE_QUIET, ground), ground).toBeGreaterThanOrEqual(4.5);
    }
    for (const ground of [fill, top, bottom]) {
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

  it('shows the film only where a bar has nothing to read or to click, and fades it out before that', () => {
    // A button at the left, two at the right that overlap, and a bar that is 1000 wide
    expect(filmMask(1000, [[900, 960], [10, 40], [940, 990]])).toBe('linear-gradient(to right, transparent 0, transparent 52px, #000 112px, #000 828px, transparent 888px, transparent 100%)');
    // No room for it
    expect(filmMask(400, [[10, 180], [240, 390]])).toBe('linear-gradient(to right, transparent 0, transparent 100%)');
  });

  it('rings a heading in one line that stays inside its room and is the same on every visit', () => {
    const path = pencilRing(200, 40, 'Newest tools');
    const points = [...path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
    expect(Math.min(...points.map(([x]) => x))).toBeGreaterThanOrEqual(-0.5);
    expect(Math.max(...points.map(([x]) => x))).toBeLessThanOrEqual(200.5);
    expect(Math.min(...points.map(([, y]) => y))).toBeGreaterThanOrEqual(-0.5);
    expect(Math.max(...points.map(([, y]) => y))).toBeLessThanOrEqual(40.5);
    expect(pencilRing(200, 40, 'Newest tools')).toBe(path);
    expect(pencilRing(200, 40, 'All the tools')).not.toBe(path);
  });
});
