import type { KtAccentKey, KtThemeKey } from './themes';
import { describe, expect, it } from 'vitest';
import { accentText, readableText } from './accent-text';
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
  // A card and the page, as App.vue has them
  const grounds = { black: ['#2c2c2c', '#161616'], dark: ['#141414', '#333333'], trashpolka: ['#121212', '#333333'] };
  const looks = Object.entries(grounds).flatMap(([theme, papers]) => Object.keys(ktAccents[theme as 'dark']).map(accent => [theme as KtThemeKey, accent as KtAccentKey, papers] as const));

  it.each(looks)('is easy to read in %s %s on a card and on the page', (theme, accent, [card, page]) => {
    const { base, text, pageText } = accentTriple(theme, accent)!;
    expect(contrast(text ?? base, card)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(pageText ?? base, page)).toBeGreaterThanOrEqual(4.5);
  });

  it('is the accent itself where that is easy to read', () => {
    expect(accentTriple('black', 'teal')).toMatchObject({ base: '#0AFFE7', text: undefined, pageText: undefined });
    expect(accentTriple('light', 'blue')).toMatchObject({ base: '#24231C' });
  });

  it('leaves the page together with the accent', () => {
    expect(accentVars(accentTriple('trashpolka', 'red'))).toMatchObject({ '--kt-accent': '#D7263D', '--kt-accent-text': expect.stringMatching(/^#/), '--kt-card-text': expect.stringMatching(/^#/) });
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

describe('the build step for faded text', () => {
  it('raises white, the accent, and Light\'s black to what is easy to read', () => {
    expect(readableText('.a { color: rgba(255, 255, 255, 0.35); }')).toBe('.a { color: rgba(255, 255, 255, 0.78); }');
    expect(readableText('html:not(.dark) .a{color:rgba(0,0,0,.45) !important}')).toBe('html:not(.dark) .a{color:#2b2b2b !important}');
    expect(readableText(accentText('.a { color: rgba(var(--kt-accent-rgb), 0.4); }'))).toBe('.a { color: rgba(var(--kt-accent-text-rgb, var(--kt-accent-rgb)), 1); }');
  });

  it('leaves strong text, fills and lines as they are', () => {
    const css = '.a { color: rgba(255, 255, 255, 0.85); background: rgba(0, 0, 0, 0.1); border-color: rgba(255, 255, 255, 0.1); } .b { color: rgba(0, 0, 0, 0.9); }';
    expect(readableText(css)).toBe(css);
  });

  it('leaves hints in empty fields and what is locked fainter', () => {
    const css = '.a::placeholder { color: rgba(255, 255, 255, 0.45); } .b:disabled { color: rgba(0, 0, 0, 0.3); } .c.disabled .d { color: rgba(255, 255, 255, 0.3); }';
    expect(readableText(css)).toBe(css);
  });
});
