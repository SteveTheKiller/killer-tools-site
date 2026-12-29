import { natoAlphabet, natoDigits } from './text-to-nato-alphabet.constants';

export { getNatoWord, textToNatoAlphabet };

function getLetterPositionInAlphabet({ letter }: { letter: string }) {
  return letter.toLowerCase().charCodeAt(0) - 'a'.charCodeAt(0);
}

/** The word for a letter or a digit. Other characters have none. */
function getNatoWord({ character }: { character: string }): string | undefined {
  return /^\d$/.test(character)
    ? natoDigits[Number(character)]
    : natoAlphabet[getLetterPositionInAlphabet({ letter: character })];
}

function textToNatoAlphabet({ text }: { text: string }) {
  return text
    .split('')
    .map(character => getNatoWord({ character }) ?? (character === ' ' ? '' : character))
    .filter(Boolean)
    .join(' ');
}
