import { describe, expect, it } from 'vitest';
import { convertJson } from '@/tools/json-converter/json-converter.service';
import { convertArrayToCsv } from '@/tools/json-to-csv/json-to-csv.service';
import { formatJson } from '@/tools/json-viewer/json.models';
import { parseJson, stringifyJson } from './exactJson';

describe('exact JSON', () => {
  it.each([
    '{"id":12345678901234567890,"list":[-9007199254740993,1]}',
    '{"text":"12345678901234567890","note":"a // 12345678901234567890"}',
    '9007199254740993',
    '[112.5,0,-1.5]',
  ])('keeps every digit of %s', (text) => {
    expect(stringifyJson(parseJson(text))).toBe(text);
  });

  it('reads JSON5 as before', () => {
    const text = `{ a: 0x10, 'b': [+12345678901234567890, 1.12345678901234567890,], /* 12345678901234567890 */ c: 1e30, d: "it's 1" } // 99999999999999999999`;
    expect(stringifyJson(parseJson(text))).toBe('{"a":16,"b":[12345678901234567890,1.1234567890123457],"c":1e+30,"d":"it\'s 1"}');
    expect(() => parseJson('{"a":1 2}')).toThrow();
    expect(() => parseJson('12345678901234567890 1')).toThrow();
    expect(parseJson('{"a":1,"b":[true,null]}')).toEqual({ a: 1, b: [true, null] });
  });

  it('keeps long IDs in the JSON tools', () => {
    const text = '{"id":12345678901234567890}';
    expect(formatJson({ rawJson: text, indentSize: 2 })).toBe('{\n  "id": 12345678901234567890\n}');
    expect(convertJson(text, 'yaml')).toBe('id: 12345678901234567890\n');
    expect(convertJson('{"id":1234567890123456789}', 'toml')).toBe('id = 1_234_567_890_123_456_789');
    expect(convertArrayToCsv({ array: parseJson('[{"id":-12345678901234567890,"n":{"id":12345678901234567890}}]') }))
      .toBe('id,n\n-12345678901234567890,"{""id"":12345678901234567890}"');
  });
});
