import { describe, expect, it } from 'vitest';
import { textToNatoAlphabet } from './text-to-nato-alphabet.service';

describe('text-to-nato-alphabet', () => {
  it('spells letters and digits, and keeps other characters', () => {
    expect(textToNatoAlphabet({ text: 'SRV-01' })).toBe('Sierra Romeo Victor - Zero One');
    expect(textToNatoAlphabet({ text: 'a 9' })).toBe('Alpha Nine');
  });
});
