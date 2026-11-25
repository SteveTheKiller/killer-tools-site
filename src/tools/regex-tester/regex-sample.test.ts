import { describe, expect, it } from 'vitest';
import { generateSample, MAX_PATTERN_LENGTH, MAX_SAMPLE_LENGTH, worstCaseSampleLength } from './regex-sample';

describe('worstCaseSampleLength', () => {
  it('multiplies nested explicit bounds', () => {
    expect(worstCaseSampleLength('((a{1000}){1000}){1000}')).toBe(1e9);
    expect(worstCaseSampleLength('a{2,5}b')).toBe(6);
  });

  it('takes the longest alternative and caps open repeats like RandExp does', () => {
    expect(worstCaseSampleLength('abc|de')).toBe(3);
    expect(worstCaseSampleLength('a+')).toBe(101);
  });

  it('counts back references at the size of the largest group', () => {
    expect(worstCaseSampleLength('(a{50})\\1')).toBe(100);
  });
});

describe('generateSample', () => {
  it('returns a matching sample for an ordinary pattern', () => {
    const sample = generateSample('[a-z]{3}-\\d{2}');
    expect(sample).toMatch(/^[a-z]{3}-\d{2}$/);
  });

  it('refuses patterns whose sample could exceed the cap, without building it', () => {
    const started = Date.now();
    expect(generateSample('((a{1000}){1000}){1000}')).toBe('');
    expect(Date.now() - started).toBeLessThan(500);
    expect(generateSample(`a{${MAX_SAMPLE_LENGTH + 1}}`)).toBe('');
  });

  it('refuses overlong and invalid patterns', () => {
    expect(generateSample('a'.repeat(MAX_PATTERN_LENGTH + 1))).toBe('');
    expect(generateSample('(')).toBe('');
  });

  it('treats named groups as plain groups', () => {
    expect(generateSample('(?<year>\\d{4})')).toMatch(/^\d{4}$/);
  });
});
