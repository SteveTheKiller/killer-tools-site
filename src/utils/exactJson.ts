import JSON5 from 'json5';

// JavaScript numbers hold about 16 digits, so a longer whole number, such as an ID, would come back changed.
// Those are read as BigInt here and written with the digits they had.
const mark = '\uE000';
const tokens = /"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\/\/[^\n\r]*|\/\*[\s\S]*?\*\/|(?<![\w$.+-])[+-]?[1-9]\d{15,}(?![\w$.])/g;
const marked = new RegExp(`^${mark}(-?\\d+)${mark}$`);

export function parseJson(text: string): any {
  const exact = text.replace(tokens, token => /^[+-]?\d/.test(token) && !Number.isSafeInteger(Number(token))
    ? `"${mark}${token.replace('+', '')}${mark}"`
    : token);
  return JSON5.parse(exact, (_, value) => {
    const digits = typeof value === 'string' && value.match(marked);
    return digits ? BigInt(digits[1]) : value;
  });
}

export function stringifyJson(value: unknown, indent?: number): string {
  return JSON.stringify(value, (_, item) => typeof item === 'bigint' ? `${mark}${item}${mark}` : item, indent)
    ?.replace(new RegExp(`"${mark}(-?\\d+)${mark}"`, 'g'), '$1');
}
