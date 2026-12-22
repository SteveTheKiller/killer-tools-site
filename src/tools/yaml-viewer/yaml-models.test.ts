import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { formatYaml, toIndentSize } from './yaml-models';

const sizes = [2, 3, 4, 5, 6, 7, 8, 9];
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

    it.each([0, 1, 10, 2.5, Number.NaN])('refuses indent size %s', (indentSize) => {
      expect(() => formatYaml({ rawYaml: 'a: 1', indentSize })).toThrow('Indent size must be a whole number from 2 to 9');
    });
  });

  describe('toIndentSize', () => {
    it.each([[1, 2], [10, 9], [0, 2], [99, 9], [2, 2], [5, 5], [9, 9], [2.6, 3], [Number.NaN, 2]])('turns a remembered %s into %i', (remembered, expected) => {
      expect(toIndentSize(remembered)).toBe(expected);
    });
  });
});
