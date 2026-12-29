import { describe, expect, it } from 'vitest';
import { ktAccents, ktThemes, selectionVars } from './themes';

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(at => Number.parseInt(hex.slice(at, at + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(one: string, two: string) {
  const [light, dark] = [luminance(one), luminance(two)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

const looks = ktThemes.flatMap(({ key }) => Object.keys(ktAccents[key as 'dark'] ?? { '': '' }).map(accent => [key, accent as 'red'] as const));

describe('a selected row', () => {
  it.each(looks)('is easy to read in %s %s, and dark words on it have no shadow', (theme, accent) => {
    const row = selectionVars(theme, accent);
    const fills = row['--kt-selection'].match(/#[0-9a-f]{6}/gi)!;
    expect(fills.length).toBeGreaterThan(0);
    for (const fill of fills) {
      expect(contrast(row['--kt-selection-text'], fill), fill).toBeGreaterThanOrEqual(4.5);
    }
    expect(row['--kt-selection-shadow'] === 'none').toBe(luminance(row['--kt-selection-text']) < 0.5);
  });

  it('gets lighter at the top in Dark, and is one flat color in Trash Polka', () => {
    expect(selectionVars('dark', 'blue')['--kt-selection']).toBe('linear-gradient(#385575, #102d4e)');
    expect(selectionVars('trashpolka', 'red')['--kt-selection']).toBe('#d7263d');
  });

  it('has the theme\'s own accent when none is picked', () => {
    expect(selectionVars('dark', '')).toEqual(selectionVars('dark', 'blue'));
  });
});
