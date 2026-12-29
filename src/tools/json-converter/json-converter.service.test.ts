import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { convertJson } from './json-converter.service';

const longLine = 'word '.repeat(30);

describe('json-converter', () => {
  it.each([
    ['a long first line that starts with a space', ` ${longLine}\ny`],
    ['a long first line that starts with a tab', `\t${longLine}\ny`],
    ['a long line after a blank one', `\n ${longLine}`],
    ['a short first line that starts with a space', ' x\ny\n'],
  ])('keeps %s in YAML', (_name, text) => {
    for (const value of [text, { a: text }, [text], { a: [{ b: text }] }]) {
      const yaml = convertJson(JSON.stringify(value), 'yaml');
      expect(parse(yaml), yaml).toEqual(value);
    }
  });

  it('writes ordinary JSON as readable YAML', () => {
    expect(convertJson(`{name: 'x', on: true, none: null, list: [1, {a: 'one\\ntwo\\n'}], note: '${'word '.repeat(20).trim()}'}`, 'yaml'))
      .toBe(`name: x\n"on": true\nnone: null\nlist:\n  - 1\n  - a: |\n      one\n      two\nnote: ${'word '.repeat(15).trim()}\n  ${'word '.repeat(5).trim()}\n`);
  });

  it('writes TOML', () => {
    expect(convertJson('{a: 1, b: {c: "x"}}', 'toml')).toBe('a = 1\n\n[b]\nc = "x"');
  });

  it.each(['yaml', 'toml'] as const)('refuses text that is not JSON for %s', (to) => {
    expect(() => convertJson('{a:', to)).toThrow();
  });
});
