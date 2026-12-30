import { describe, expect, it } from 'vitest';
import { ktThemes } from '@/themes';
import { fieldVars } from './cut-fields';

describe('fields cut from paper', () => {
  it.each(ktThemes.map(theme => theme.key))('has a line at rest, another under the pointer and the accent in use in %s', (theme) => {
    const vars = fieldVars(theme, '#dd504b', '#2c1012');
    for (const cut of [1, 2, 3]) {
      const states = ['line', 'hover', 'focus', 'error'].map(state => vars[`--field-${state}-${cut}`]);
      expect(new Set(states).size).toBe(4);
      expect(decodeURIComponent(states[2])).toContain('stroke="#dd504b"');
    }
    expect(vars['--kt-input']).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('keeps every corner within two pixels of the box, so no words are cut off', () => {
    const vars = fieldVars('dark', '#dd504b');
    for (const cut of [1, 2, 3]) {
      const steps = [...vars[`--field-cut-${cut}`].matchAll(/([\d.]+)PX/g)].map(match => Number(match[1]));
      expect(steps).toHaveLength(8);
      expect(Math.max(...steps)).toBeLessThanOrEqual(2);
      expect(steps.filter(Boolean).length).toBeGreaterThan(2);
    }
  });
});
