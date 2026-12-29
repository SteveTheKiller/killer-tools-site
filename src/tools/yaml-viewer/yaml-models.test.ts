import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { formatYaml, stringifyYaml, toIndentSize } from './yaml-models';

const sizes = [2, 3, 4, 5, 6, 7, 8, 9];
const clocks = ['12:30:45', '12:30', '1:2:3', '07:32:00', '07:32:00.5', '-12:30', '+1:00', '22:22', '100:59', '00:11:22:33:44:55'];
const longLine = 'word '.repeat(30);

const multiLineTexts = [
  'x\ny',
  'x\ny\n',
  'x\n  y\n',
  'x\n\n\n',
  '  x\ny',
  '  x\n y\n',
  ' x\n\n  y\n\n',
  '\n  x\ny',
  '\n\nx\n',
  '          x\ny\n',
  '\t x\ny',
  'x\r\ny',
  '  x\r\n  y\r\n',
  `x\n${longLine}\n  y`,
  `  ${longLine}\ny`,
  `  x\n${longLine}\n`,
  `\n ${longLine}`,
  `\t${longLine}\ny`,
];

describe('yaml-viewer', () => {
  describe('formatYaml', () => {
    it.each(sizes)('keeps multi-line text unchanged at indent size %i', (indentSize) => {
      for (const text of multiLineTexts) {
        for (const value of [text, { a: text }, [text], { a: { b: [{ c: text }, [text]] } }, { [text]: { [text]: text } }]) {
          const formatted = formatYaml({ rawYaml: JSON.stringify(value), indentSize });
          expect(parse(formatted), formatted).toEqual(value);
        }
      }
    });

    it.each(sizes)('indents by %i spaces', (indentSize) => {
      const pad = ' '.repeat(indentSize);
      expect(formatYaml({ rawYaml: '{"b":{"c":1},"a":"x\\ny\\n"}', indentSize, sortKeys: true })).toBe(`a: |\n${pad}x\n${pad}y\nb:\n${pad}c: 1\n`);
    });

    it('keeps the readable block for text that starts with spaces at size 2', () => {
      expect(formatYaml({ rawYaml: '{"a":"  x\\ny\\n"}' })).toBe('a: |2\n    x\n  y\n');
    });

    it('keeps bare words bare and quoted ones quoted', () => {
      expect(formatYaml({ rawYaml: 'on:\n  push: yes\n  tags: [\'y\', n]\n\'off\': "no"', sortKeys: true }))
        .toBe('"off": "no"\non:\n  push: yes\n  tags:\n    - "y"\n    - n\n');
      expect(formatYaml({ rawYaml: 'a: !!str yes\nb: yes' })).toBe('a: "yes"\nb: yes\n');
      expect(formatYaml({ rawYaml: 'a: &word yes\nb: *word' })).toBe('a: yes\nb: yes\n');
    });

    it.each(clocks)('keeps %s bare or quoted as it was', (clock) => {
      expect(formatYaml({ rawYaml: `a: ${clock}\nb: '${clock}'` })).toBe(`a: ${clock}\nb: "${clock}"\n`);
    });

    it.each(['a: 1\na: 2', 'yes: 1\n"yes": 2', 'a: [', '---\na: 1\n---\nb: 2'])('refuses %j', (rawYaml) => {
      expect(() => formatYaml({ rawYaml })).toThrow();
    });

    it.each([0, 1, 10, 2.5, Number.NaN])('refuses indent size %s', (indentSize) => {
      expect(() => formatYaml({ rawYaml: 'a: 1', indentSize })).toThrow('Indent size must be a whole number from 2 to 9');
    });
  });

  // YAML 1.1 readers, such as Ansible and PyYAML, take these for something else.
  describe('stringifyYaml', () => {
    it.each(['y', 'Y', 'n', 'N', 'yes', 'Yes', 'yEs', 'no', 'NO', 'on', 'On', 'off', 'OFF', 'true', 'tRue', 'false', 'fAlse', 'null', 'nUll', '~', '', ...clocks])('quotes the text %j', (text) => {
      expect(stringifyYaml({ a: text })).toBe(`a: "${text}"\n`);
      expect(stringifyYaml({ [text]: [text] })).toBe(`"${text}":\n  - "${text}"\n`);
    });

    it.each(['nobody', 'yes sir', '12:60', '8080:80', '12:30:45 PM', 'at 12:30', 'aa:bb:cc', '1.5:30', '2026-03-01T12:30:45Z', '2001:db8::1'])('leaves the text %j plain', (text) => {
      expect(stringifyYaml({ a: text })).toBe(`a: ${text}\n`);
    });

    it('leaves real values alone', () => {
      expect(stringifyYaml({ a: true, b: false, c: null, d: 45045 })).toBe('a: true\nb: false\nc: null\nd: 45045\n');
    });
  });

  describe('toIndentSize', () => {
    it.each([[1, 2], [10, 9], [0, 2], [99, 9], [2, 2], [5, 5], [9, 9], [2.6, 3], [Number.NaN, 2]])('turns a remembered %s into %i', (remembered, expected) => {
      expect(toIndentSize(remembered)).toBe(expected);
    });
  });
});
