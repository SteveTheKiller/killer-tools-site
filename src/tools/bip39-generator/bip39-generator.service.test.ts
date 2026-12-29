import { englishWordList, japaneseWordList } from '@it-tools/bip39';
import { describe, expect, it } from 'vitest';
import { entropyToMnemonic, mnemonicToEntropy } from './bip39-generator.service';

// The published BIP39 test vectors.
const vectors = [
  ['00000000000000000000000000000000', `${'abandon '.repeat(11)}about`],
  ['7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f', 'legal winner thank year wave sausage worth useful legal winner thank yellow'],
  ['000000000000000000000000000000000000000000000000', `${'abandon '.repeat(17)}agent`],
  ['0000000000000000000000000000000000000000000000000000000000000000', `${'abandon '.repeat(23)}art`],
  ['ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff', `${'zoo '.repeat(23)}vote`],
];

describe('bip39 phrases', () => {
  it.each(vectors)('reads and writes %s', (entropy, mnemonic) => {
    expect(entropyToMnemonic(entropy, englishWordList)).toBe(mnemonic);
    expect(mnemonicToEntropy(mnemonic, englishWordList)).toBe(entropy);
  });

  it('writes 15 and 21 words', () => {
    expect(entropyToMnemonic('0'.repeat(40), englishWordList)).toBe(`${'abandon '.repeat(14)}address`);
    expect(entropyToMnemonic('0'.repeat(56), englishWordList).split(' ')).toHaveLength(21);
  });

  it('reads a Japanese phrase with ordinary or wide spaces', () => {
    const mnemonic = entropyToMnemonic('7f'.repeat(16), japaneseWordList);
    expect(mnemonic).toContain('\u3000');
    expect(mnemonicToEntropy(mnemonic, japaneseWordList)).toBe('7f'.repeat(16));
    expect(mnemonicToEntropy(mnemonic.normalize('NFC').replace(/\u3000/g, ' '), japaneseWordList)).toBe('7f'.repeat(16));
  });

  it.each(['', '0'.repeat(16), '0'.repeat(28), '0'.repeat(36), '0'.repeat(72), 'g'.repeat(32)])('refuses the entropy "%s"', (entropy) => {
    expect(() => entropyToMnemonic(entropy, englishWordList)).toThrow();
  });

  it.each(['', 'abandon abandon abandon abandon abandon able', `${'abandon '.repeat(11)}zoo`, `${'abandon '.repeat(11)}nonsense`])('refuses the phrase "%s"', (mnemonic) => {
    expect(() => mnemonicToEntropy(mnemonic, englishWordList)).toThrow();
  });
});
