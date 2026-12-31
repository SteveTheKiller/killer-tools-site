import { describe, expect, it } from 'vitest';
import { accentText } from './accent-text';
import { accentTriple, accentVars, ktAccents } from './themes';

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(at => Number.parseInt(hex.slice(at, at + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(one: string, two: string) {
  const [light, dark] = [luminance(one), luminance(two)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

describe('small text in the accent color', () => {
  // Black's panes, its page, and its bars
  it.each(['#202020', '#161616', '#000000'])('is easy to read in red on Black, on %s', (ground) => {
    expect(contrast(accentTriple('black', 'red')!.text!, ground)).toBeGreaterThanOrEqual(4.5);
  });

  it('is lighter for red on Black and blue on Trash Polka only, and the accent stays what it was', () => {
    expect(accentTriple('black', 'red')).toMatchObject({ base: '#FF2929', text: '#FF3535' });
    expect(accentTriple('trashpolka', 'blue')).toMatchObject({ base: '#3A6FD0', text: '#5E8EE8' });
    const lighter: Record<string, string> = { 'black red': '#FF3535', 'trashpolka blue': '#5E8EE8' };
    for (const [theme, accents] of Object.entries(ktAccents)) {
      for (const accent of Object.keys(accents)) {
        const { text } = accentTriple(theme as 'black', accent as 'red')!;
        expect(text, `${theme} ${accent}`).toBe(lighter[`${theme} ${accent}`]);
      }
    }
  });

  it('leaves the page together with the accent', () => {
    expect(accentVars(accentTriple('black', 'red'))).toMatchObject({ '--kt-accent': '#FF2929', '--kt-accent-text': '#FF3535', '--kt-accent-text-rgb': '255, 53, 53' });
    expect(accentVars(accentTriple('black', 'teal'))['--kt-accent-text']).toBeUndefined();
    expect(accentVars(null)['--kt-accent-text']).toBeUndefined();
  });
});

describe('the build step for it', () => {
  it('changes the color of text, faded or not, and in a style attribute', () => {
    expect(accentText('.a { color: var(--kt-accent); }')).toBe('.a { color: var(--kt-accent-text, var(--kt-accent)); }');
    expect(accentText('.a{color:rgba(var(--kt-accent-rgb),0.5) !important}')).toBe('.a{color:rgba(var(--kt-accent-text-rgb, var(--kt-accent-rgb)),0.5) !important}');
    expect(accentText('.a { color: var(--kt-heading, var(--kt-accent)); }')).toBe('.a { color: var(--kt-heading, var(--kt-accent-text, var(--kt-accent))); }');
    expect(accentText('<a style="color: var(--kt-accent); margin: 0">')).toBe('<a style="color: var(--kt-accent-text, var(--kt-accent)); margin: 0">');
  });

  it('leaves borders, fills, and other variables alone', () => {
    const css = '.a { border-color: var(--kt-accent); background-color: var(--kt-accent); --link-color: var(--kt-accent); outline: 1px solid var(--kt-accent); color: var(--kt-accent-2); }';
    expect(accentText(css)).toBe(css);
  });

  it('changes nothing the second time', () => {
    const once = accentText('.a { color: var(--kt-accent); } .b { color: rgba(var(--kt-accent-rgb), 0.5); }');
    expect(accentText(once)).toBe(once);
  });
});
