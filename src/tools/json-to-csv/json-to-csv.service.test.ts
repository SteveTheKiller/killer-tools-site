import { describe, expect, it } from 'vitest';
import { convertArrayToCsv, getHeaders } from './json-to-csv.service';

describe('json-to-csv service', () => {
  describe('getHeaders', () => {
    it('extracts all the keys from the array of objects', () => {
      expect(getHeaders({ array: [{ a: 1, b: 2 }, { a: 3, c: 4 }] })).toEqual(['a', 'b', 'c']);
    });

    it('returns an empty array if the array is empty', () => {
      expect(getHeaders({ array: [] })).toEqual([]);
    });
  });

  describe('convertArrayToCsv', () => {
    it('converts an array of objects to a CSV string', () => {
      const array = [
        { a: 1, b: 2 },
        { a: 3, b: 4 },

      ];

      expect(convertArrayToCsv({ array })).toMatchInlineSnapshot(`
        "a,b
        1,2
        3,4"
      `);
    });

    it('converts an array of objects with different keys to a CSV string', () => {
      const array = [
        { a: 1, b: 2 },
        { a: 3, c: 4 },
      ];

      expect(convertArrayToCsv({ array })).toMatchInlineSnapshot(`
        "a,b,c
        1,2,
        3,,4"
      `);
    });

    it('when a value is null, it is converted to the string "null"', () => {
      const array = [
        { a: null, b: 2 },
      ];

      expect(convertArrayToCsv({ array })).toMatchInlineSnapshot(`
        "a,b
        null,2"
      `);
    });

    it('when a value is undefined, it is converted to an empty string', () => {
      const array = [
        { a: undefined, b: 2 },
        { b: 3 },
      ];

      expect(convertArrayToCsv({ array })).toMatchInlineSnapshot(`
        "a,b
        ,2
        ,3"
      `);
    });

    it('when a value contains a comma, it is wrapped in double quotes', () => {
      const array = [
        { a: 'hello, world', b: 2 },
      ];

      expect(convertArrayToCsv({ array })).toMatchInlineSnapshot(`
        "a,b
        "hello, world",2"
      `);
    });

    it('when a value contains a double quote, it is escaped with another double quote', () => {
      const array = [
        { a: 'hello "world"', b: 2 },
      ];

      expect(convertArrayToCsv({ array })).toMatchInlineSnapshot(`
        "a,b
        "hello ""world""",2"
      `);
    });

    it('keeps line breaks inside a quoted value', () => {
      expect(convertArrayToCsv({ array: [{ a: 'line 1\nline 2', b: 'x\r\ny' }] })).toBe('a,b\n"line 1\nline 2","x\r\ny"');
    });

    it('quotes a column name like a value', () => {
      expect(convertArrayToCsv({ array: [{ 'a,b': 1, 'c"d': 2 }] })).toBe('"a,b","c""d"\n1,2');
    });

    it('puts an apostrophe before text that a spreadsheet would run as a formula, and leaves numbers alone', () => {
      const array = [{ '=x': '=1+1', 'b': '+1', 'c': '-1', 'd': '@SUM(A1)', 'e': '\tx', 'f': '=A1,"2"', 'g': -1, 'h': ['=1', 2] }];
      expect(convertArrayToCsv({ array })).toBe('\'=x,b,c,d,e,f,g,h\n\'=1+1,\'+1,\'-1,\'@SUM(A1),\'\tx,"\'=A1,""2""",-1,"\'=1,2"');
    });

    it('when a value is nested, it stays the JSON it was, and a plain list stays a list', () => {
      const array = [
        { a: 1, nested: { x: true, n: 'é' }, list: [1, 'b'], deep: [{ y: 2 }], empty: {} },
      ];

      expect(convertArrayToCsv({ array })).toBe('a,nested,list,deep,empty\n1,"{""x"":true,""n"":""é""}","1,b","[{""y"":2}]",{}');
    });
  });
});
