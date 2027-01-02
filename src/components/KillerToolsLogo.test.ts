import { readFileSync } from 'node:fs';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { EIGHT_THEMES, eightColors } from '@/eight-colors';
import { ktThemes } from '@/themes';
import KillerToolsLogo from './KillerToolsLogo.vue';

const PAINTS = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'magenta'];
const SHAPES = ['stacked', 'whole', 'words'] as const;
// Exposure has its paints with the rest of its look
const style = ['kt-logo', 'kt-exposure'].map(file => readFileSync(`src/assets/${file}.css`, 'utf8')).join('\n');

describe('the KillerTools logo', () => {
  // The first color of a theme in eight is the theme's own rule
  const colors = EIGHT_THEMES.flatMap(theme => PAINTS.filter(color => color !== eightColors[theme].first).map(color => `${theme}'][data-kt-accent='${color}`));

  it.each([...ktThemes.map(theme => theme.key), ...colors])('has eight paints of its own in %s', (theme) => {
    const rule = style.split('\n').find(line => line.startsWith(`html[data-kt-theme='${theme}'] {`)) ?? '';
    const paints = PAINTS.map(paint => rule.match(new RegExp(`--kt-ink-${paint}: (#[\\da-f]{6});`, 'i'))?.[1]);
    expect(paints.filter(Boolean)).toHaveLength(8);
    expect(new Set(paints).size).toBe(8);
  });

  it.each(SHAPES)('is drawn with the theme\'s paints, and has its name for screen readers, %s', (shape) => {
    const logo = mount(KillerToolsLogo, { props: { shape } });
    expect([logo.attributes('role'), logo.attributes('aria-label')]).toEqual(['img', 'KillerTools']);
    PAINTS.forEach(paint => expect(logo.html()).toContain(`var(--kt-ink-${paint},`));
    // Its box in the style is the drawing's, or the logo would stand in a corner of it
    const [wide, high] = logo.get('svg').attributes('viewBox')!.split(' ').slice(2).map(Number);
    const box = style.match(new RegExp(`\\.kt-logo-${shape} \\{ aspect-ratio: (\\d+) / (\\d+); \\}`))!;
    expect([box[1], box[2]].map(side => Number(side) * 10)).toEqual([wide, high]);
  });

  it('shares no id between its drawings, because two of them are always hidden', () => {
    const ids = SHAPES.flatMap(shape => [...mount(KillerToolsLogo, { props: { shape } }).html().matchAll(/\sid="([^"]+)"/g)].map(match => match[1]));
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
