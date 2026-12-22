import { describe, expect, it } from 'vitest';
import { convertToml } from './toml-converter.service';

describe('toml-converter', () => {
  it.each([
    ['1979-05-27T00:32:00-07:00', '1979-05-27T00:32:00-07:00'],
    ['1979-05-27 00:32:00+05:30', '1979-05-27T00:32:00+05:30'],
    ['1979-05-27T00:32:00.999999-07:00', '1979-05-27T00:32:00.999999-07:00'],
    ['1979-05-27T00:32:00.123456789-07:00', '1979-05-27T00:32:00.1234567-07:00'],
    ['1979-05-27T07:32:00Z', '1979-05-27T07:32:00Z'],
    ['1979-05-27T07:32:00-00:00', '1979-05-27T07:32:00+00:00'],
  ])('keeps the offset of %s', (written, expected) => {
    expect(convertToml(`d = ${written}`, 'json')).toBe(`{\n  "d": "${expected}"\n}`);
    expect(convertToml(`d = ${written}`, 'yaml')).toBe(`d: ${expected}\n`);
  });

  it('keeps offsets in tables, arrays and inline tables', () => {
    const toml = [
      'days = [1979-05-27T00:32:00-07:00, 1980-05-27T00:32:00+02:00] # not 1981-05-27T00:32:00+09:00',
      'nested = [[1979-05-27T00:32:00-07:00]]',
      'span = { at = 1979-05-27T00:32:00-07:00, zone = { at = 1979-05-27T00:32:00+01:00 } }',
      'later.at = 1982-05-27T00:32:00-03:00',
      '[table]',
      'at = 1979-05-27T00:32:00-06:00',
      '[[entries]]',
      'at = 1979-05-27T00:32:00-05:00',
      '[later.more]',
      'at = 1983-05-27T00:32:00-04:00',
    ].join('\n');
    const expected = {
      days: ['1979-05-27T00:32:00-07:00', '1980-05-27T00:32:00+02:00'],
      nested: [['1979-05-27T00:32:00-07:00']],
      span: { at: '1979-05-27T00:32:00-07:00', zone: { at: '1979-05-27T00:32:00+01:00' } },
      later: { at: '1982-05-27T00:32:00-03:00', more: { at: '1983-05-27T00:32:00-04:00' } },
      table: { at: '1979-05-27T00:32:00-06:00' },
      entries: [{ at: '1979-05-27T00:32:00-05:00' }],
    };
    expect(JSON.parse(convertToml(toml, 'json'))).toEqual(expected);
    expect(convertToml(toml, 'yaml')).toContain('span:\n  at: 1979-05-27T00:32:00-07:00\n  zone:\n    at: 1979-05-27T00:32:00+01:00\n');
  });

  it('keeps an offset next to other values in an array', () => {
    expect(JSON.parse(convertToml('a = [1979-05-27T00:32:00-07:00, "text"]', 'json')))
      .toEqual({ a: ['1979-05-27T00:32:00-07:00', 'text'] });
  });

  it('leaves dates inside strings and quoted keys alone', () => {
    const toml = [
      'basic = "say \\"1979-05-27 00:32:00-07:00\\" # no"',
      'literal = \'C:\\1979-05-27 00:32:00-07:00\\\'',
      'lines = """',
      'a "quoted" 1979-05-27 00:32:00-07:00""""',
      'raw = \'\'\'',
      'it\'s 1979-05-27 00:32:00-07:00\'\'\'',
      'empty = ""',
      '"1979-05-27 00:32:00-07:00" = 1979-05-27 00:32:00-07:00',
    ].join('\n');
    expect(JSON.parse(convertToml(toml, 'json'))).toEqual({
      'basic': 'say "1979-05-27 00:32:00-07:00" # no',
      'literal': 'C:\\1979-05-27 00:32:00-07:00\\',
      'lines': 'a "quoted" 1979-05-27 00:32:00-07:00"',
      'raw': 'it\'s 1979-05-27 00:32:00-07:00',
      'empty': '',
      '1979-05-27 00:32:00-07:00': '1979-05-27T00:32:00-07:00',
    });
  });

  it('writes dates and times without an offset as before', () => {
    expect(JSON.parse(convertToml('a = 1979-05-27T07:32:00\nb = 1979-05-27\nc = 1979-05-27T00:32:00-07:00\nd = 07:32:00', 'json')))
      .toEqual({ a: '1979-05-27T07:32:00.000', b: '1979-05-27', c: '1979-05-27T00:32:00-07:00', d: '07:32:00.000' });
  });

  it('leaves a date that does not exist rolled over as before', () => {
    expect(convertToml('d = 1979-02-30T00:32:00+01:00', 'json')).toBe('{\n  "d": "1979-03-01T23:32:00.000Z"\n}');
  });

  it.each([
    'a = 1979-13-45T00:32:00-07:00',
    'a = "1979-05-27T00:32:00-07:00',
  ])('refuses %s', (toml) => {
    expect(() => convertToml(toml, 'json')).toThrow();
  });
});
