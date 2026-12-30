import _ from 'lodash';

export { getCharsetLength, getPasswordCrackTimeEstimation };

// Passwords people have used for decades, and rows of keys. An attacker tries those first, whatever is hung on them:
// about half a million variations of them come before anything else.
const WELL_KNOWN_ENTROPY = 19;

// Without capitals, look-alike signs and what stands before and after.
const wellKnownWords = new Set(`
  password passwort passw pass passwd mypassword newpassword changeme change letmein welcome admin administrator root toor user guest test testing tester temp temporary
  default login logon master secret access server system support service company office manager security backup network router cisco
  qwerty qwertz azerty qwertyuiop qwertzuiop asdf asdfgh asdfghjkl zxcvbn zxcvbnm yxcvbnm qazwsx qazwsxedc qweasd qweasdzxc
  iloveyou loveyou lovely sunshine princess monkey dragon football baseball basketball soccer hockey superman batman spiderman pokemon starwars
  shadow michael jennifer jordan michelle jessica ashley daniel charlie thomas hunter killer trustno whatever freedom flower cheese cookie
  summer winter spring autumn january february march april june july august september october november december monday friday
  hello hallo bonjour computer internet samsung google facebook microsoft windows linux apple android mustang ferrari porsche harley
  abc abcd abcabc xyz aaa love money god sex babygirl angel buster tigger ginger pepper maggie matrix phoenix diamond silver golden
`.trim().split(/\s+/));
const keyRows = new Set(['1q2w3e', '1q2w3e4r', '1q2w3e4r5t', '1qaz2wsx', '1qaz2wsx3edc', 'zaq12wsx', 'q1w2e3r4', 'a1b2c3', 'a1b2c3d4', 'abc123', 'trustno1']);
const lookAlikes: Record<string, string> = { '@': 'a', '4': 'a', '3': 'e', '€': 'e', '1': 'i', '!': 'i', '|': 'i', '0': 'o', '$': 's', '5': 's', '7': 't', '+': 't', '8': 'b' };

function isWellKnown(password: string) {
  const text = password.toLowerCase();
  if (isRow(text) || keyRows.has(text.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ''))) {
    return true;
  }
  // "p@ssw0rd123!" loses its tail before the signs in it are read as letters, "@dm1n" loses nothing.
  return [text.replace(/^[^a-z]+|[^a-z]+$/g, ''), text.replace(/[^a-z]+$/, '')]
    .some(word => wellKnownWords.has([...word].map(character => lookAlikes[character] ?? character).join('')));
}

// The same character, or one after the other in either direction, such as 1234567890 and hgfedc.
function isRow(text: string) {
  const next = (character: string, step: number) => /\d/.test(character)
    ? String((Number(character) + step + 10) % 10)
    : String.fromCharCode(character.charCodeAt(0) + step);
  return text.length >= 3 && [0, 1, -1].some(step => text.split('').every((character, index, all) => index === 0 || character === next(all[index - 1], step)));
}

const SECONDS_IN_MILLENNIUM = 31536000000;

// The texts around it are English, so the comma is too, whatever the browser's language.
const withCommas = (value: number) => value.toLocaleString('en-US');

// Three digits, because nobody can know more about a time that long.
function roundedMillennia(millennia: number) {
  if (millennia === Infinity) {
    return 'more than 10^100 millennia';
  }
  const [digits, exponent] = millennia.toExponential(2).split('e').map(Number);
  return `${exponent < 12 ? withCommas(Math.round(digits * 10 ** exponent)) : `${digits} × 10^${exponent}`} millennia`;
}

function getHumanFriendlyDuration({ seconds }: { seconds: number }) {
  if (seconds <= 0.001) {
    return 'Instantly';
  }

  if (seconds <= 1) {
    return 'Less than a second';
  }

  // From here on a number has no room for single seconds, and the units after the first would be made up.
  if (seconds > Number.MAX_SAFE_INTEGER) {
    return roundedMillennia(seconds / SECONDS_IN_MILLENNIUM);
  }

  const timeUnits = [
    { unit: 'millennium', secondsInUnit: SECONDS_IN_MILLENNIUM, format: withCommas, plural: 'millennia' },
    { unit: 'century', secondsInUnit: 3153600000, plural: 'centuries' },
    { unit: 'decade', secondsInUnit: 315360000, plural: 'decades' },
    { unit: 'year', secondsInUnit: 31536000, plural: 'years' },
    { unit: 'month', secondsInUnit: 2592000, plural: 'months' },
    { unit: 'week', secondsInUnit: 604800, plural: 'weeks' },
    { unit: 'day', secondsInUnit: 86400, plural: 'days' },
    { unit: 'hour', secondsInUnit: 3600, plural: 'hours' },
    { unit: 'minute', secondsInUnit: 60, plural: 'minutes' },
    { unit: 'second', secondsInUnit: 1, plural: 'seconds' },
  ];

  return _.chain(timeUnits)
    .map(({ unit, secondsInUnit, plural, format = _.identity }) => {
      const quantity = Math.floor(seconds / secondsInUnit);
      seconds %= secondsInUnit;

      if (quantity <= 0) {
        return undefined;
      }

      const formattedQuantity = format(quantity);
      return `${formattedQuantity} ${quantity > 1 ? plural : unit}`;
    })
    .compact()
    .take(2)
    .join(', ')
    .value();
}

function getPasswordCrackTimeEstimation({ password, guessesPerSecond = 1e9 }: { password: string, guessesPerSecond?: number }) {
  const charsetLength = getCharsetLength({ password });
  const passwordLength = password.length;

  const fullEntropy = password === '' ? 0 : Math.log2(charsetLength) * passwordLength;
  const entropy = isWellKnown(password) ? Math.min(fullEntropy, WELL_KNOWN_ENTROPY) : fullEntropy;

  const secondsToCrack = 2 ** entropy / guessesPerSecond;

  const crackDurationFormatted = getHumanFriendlyDuration({ seconds: secondsToCrack });

  const score = Math.min(entropy / 128, 1);

  return {
    entropy,
    charsetLength,
    passwordLength,
    crackDurationFormatted,
    secondsToCrack,
    score,
  };
}

function getCharsetLength({ password }: { password: string }) {
  const hasLowercase = /[a-z]/.test(password);
  const hasUppercase = /[A-Z]/.test(password);
  const hasDigits = /\d/.test(password);
  const hasSpecialChars = /\W|_/.test(password);

  let charsetLength = 0;

  if (hasLowercase) {
    charsetLength += 26;
  }
  if (hasUppercase) {
    charsetLength += 26;
  }
  if (hasDigits) {
    charsetLength += 10;
  }
  if (hasSpecialChars) {
    charsetLength += 32;
  }

  return charsetLength;
}
