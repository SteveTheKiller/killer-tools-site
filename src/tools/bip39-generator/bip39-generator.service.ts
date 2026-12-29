import CryptoJS from 'crypto-js';

interface WordList {
  spacer: string
  words: string[]
}

// BIP39 allows 128, 160, 192, 224 and 256 bits, which give 12, 15, 18, 21 and 24 words.
export function isEntropyLength(length: number) {
  return length >= 32 && length <= 64 && length % 8 === 0;
}

const toBits = (hex: string) => [...hex].map(digit => Number.parseInt(digit, 16).toString(2).padStart(4, '0')).join('');

function withChecksum(entropy: string) {
  const hash = CryptoJS.SHA256(CryptoJS.enc.Hex.parse(entropy)).toString();
  return toBits(entropy) + toBits(hash).slice(0, entropy.length / 8);
}

export function entropyToMnemonic(entropy: string, { spacer, words }: WordList): string {
  if (!isEntropyLength(entropy.length) || !/^[0-9a-f]+$/i.test(entropy)) {
    throw new Error('Invalid BIP39 entropy');
  }
  return withChecksum(entropy).match(/.{11}/g)!.map(bits => words[Number.parseInt(bits, 2)]).join(spacer);
}

export function mnemonicToEntropy(mnemonic: string, { words }: WordList): string {
  const positions = new Map(words.map((word, index) => [word.normalize('NFKD'), index]));
  const bits = mnemonic.normalize('NFKD').split(/\s+/).filter(Boolean).map((word) => {
    const position = positions.get(word);
    if (position === undefined) {
      throw new Error('Invalid BIP39 word');
    }
    return position.toString(2).padStart(11, '0');
  }).join('');

  // Every 33 bits hold 32 of entropy and one of the checksum.
  const entropy = (bits.slice(0, Math.floor(bits.length / 33) * 32).match(/.{4}/g) ?? [])
    .map(nibble => Number.parseInt(nibble, 2).toString(16))
    .join('');
  if (!isEntropyLength(entropy.length) || withChecksum(entropy) !== bits) {
    throw new Error('Invalid BIP39 mnemonic');
  }
  return entropy;
}
