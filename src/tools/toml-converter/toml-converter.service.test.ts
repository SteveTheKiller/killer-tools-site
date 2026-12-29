import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { convertToml } from './toml-converter.service';

const longLine = 'word '.repeat(30);

describe('toml-converter', () => {
  it.each([
    ['a long first line that starts with a space', ` ${longLine}\ny`],
    ['a long first line that starts with a tab', `\t${longLine}\ny`],
    ['a long line after a blank one', `\n ${longLine}`],
    ['a short first line that starts with a space', ' x\ny\n'],
  ])('keeps %s in YAML', (_name, text) => {
    const written = JSON.stringify(text);
    const yaml = convertToml(`a = ${written}\nb = [${written}]\n[c]\nd = ${written}`, 'yaml');
    expect(parse(yaml), yaml).toEqual({ a: text, b: [text], c: { d: text } });
  });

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

  it.each([
    ['1979-05-27', '1979-05-27'],
    ['0001-01-01', '0001-01-01'],
    ['1979-05-27T07:32:00', '1979-05-27T07:32:00'],
    ['1979-05-27 07:32:00.120', '1979-05-27T07:32:00.120'],
    ['07:32:00', '07:32:00'],
    ['07:32:00.123456789', '07:32:00.1234567'],
  ])('writes %s without an offset anywhere a value can go', (written, expected) => {
    const toml = [
      `plain = ${written}`,
      `commented = ${written}# note`,
      `list = [${written}]`,
      `lists = [[${written},${written}],`,
      `[${written} , ${written},],`,
      '[',
      `${written} # note ]`,
      `, ${written}`,
      ']]',
      `inline = {a=${written},b=${written} ,c={d=[${written}]}}`,
      '[table]',
      `last = ${written}`,
    ].join('\n');
    const result = {
      plain: expected,
      commented: expected,
      list: [expected],
      lists: [[expected, expected], [expected, expected], [expected, expected]],
      inline: { a: expected, b: expected, c: { d: [expected] } },
      table: { last: expected },
    };
    expect(JSON.parse(convertToml(toml, 'json'))).toEqual(result);
    expect(JSON.parse(convertToml(toml.replace(/\n/g, '\r\n'), 'json'))).toEqual(result);
    // YAML has no time without a date, and older readers take one for a number.
    const inYaml = expected.includes('-') ? expected : `"${expected}"`;
    expect(convertToml(`a = [${written}]\nb = ${written}\n`, 'yaml')).toBe(`a:\n  - ${inYaml}\nb: ${inYaml}\n`);
  });

  it('leaves keys, table names, strings and comments that look like dates alone', () => {
    const toml = [
      '# 07:32:00 [ { "',
      '1979-05-27 = 1980-05-27',
      'a.1979-05-27.b = [1980-05-27] # = 1979-05-27',
      'inline = { 1979-05-27 = 07:32:00, 1981-05-27 = "07:32:00" }',
      'text = ["1979-05-27, 07:32:00", \'[1979-05-27\', "\\"1979-05-27"]',
      '[1982-05-27]',
      'at = 07:32:00',
      '[[b.1983-05-27]]',
      'at = 07:32:00',
    ].join('\n');
    expect(JSON.parse(convertToml(toml, 'json'))).toEqual({
      '1979-05-27': '1980-05-27',
      'a': { '1979-05-27': { b: ['1980-05-27'] } },
      'inline': { '1979-05-27': '07:32:00', '1981-05-27': '07:32:00' },
      'text': ['1979-05-27, 07:32:00', '[1979-05-27', '"1979-05-27'],
      '1982-05-27': { at: '07:32:00' },
      'b': { '1983-05-27': [{ at: '07:32:00' }] },
    });
  });

  it('accepts comments before Windows line endings, also mixed with plain ones', () => {
    const toml = [
      '# own line\r\n',
      '#\r\n',
      'a = 1 # after a value\r\n',
      'b = 07:32:00 # after a time\r\n',
      'c = [ # in an array\r\n',
      '  1, # one\n',
      '  2 # two\r\n',
      ']\r\n',
      '# plain ending\n',
      'd = "# not a comment"\r\n',
      '[table] # after a table name\r\n',
      'e = { f = 1 } # after an inline table\n',
      '# last\r\n',
    ].join('');
    expect(JSON.parse(convertToml(toml, 'json')))
      .toEqual({ a: 1, b: '07:32:00', c: [1, 2], d: '# not a comment', table: { e: { f: 1 } } });
    expect(convertToml('a = 1 # note\r\nb = 2\r\n', 'yaml')).toBe('a: 1\nb: 2\n');
  });

  it('keeps line endings inside multi-line strings as written', () => {
    const toml = [
      'a = """\r\none # not a comment\r\ntwo\nthree""" # note\r\n',
      'b = \'\'\'\r\none # not a comment\r\ntwo\nthree\r\n\'\'\' # note\r\n',
      'c = """one \\\r\n  two""" # note\r\n',
    ].join('');
    expect(JSON.parse(convertToml(toml, 'json'))).toEqual({
      a: 'one # not a comment\r\ntwo\nthree',
      b: 'one # not a comment\r\ntwo\nthree\r\n',
      c: 'one two',
    });
    expect(convertToml(toml, 'yaml')).toBe([
      'a: "one # not a comment\\r\\ntwo\\nthree"',
      'b: "one # not a comment\\r\\ntwo\\nthree\\r\\n"',
      'c: one two\n',
    ].join('\n'));
  });

  it('leaves a date that does not exist rolled over as before', () => {
    expect(convertToml('d = 1979-02-30T00:32:00+01:00', 'json')).toBe('{\n  "d": "1979-03-01T23:32:00.000Z"\n}');
    expect(convertToml('d = 1979-02-30', 'json')).toBe('{\n  "d": "1979-03-02"\n}');
  });

  it.each([
    ['basic', `a = "${'\\"'.repeat(100_000)}`],
    ['multi-line', 'a = """\n'.concat('\\"""\n'.repeat(40_000))],
    ['literal', `a = '''${'\'\n'.repeat(100_000)}`],
  ])('refuses a long %s string that never closes without stalling', (_, toml) => {
    expect(() => convertToml(toml, 'json')).toThrow();
  }, 1000);

  it.each([
    'a = 1979-13-45T00:32:00-07:00',
    'a = "1979-05-27T00:32:00-07:00',
    'a = [1979-02-30]',
    'a = [1979-13-45]',
    'a = 25:00:00',
    'a = 11979-05-27',
    'a = +1979-05-27',
    'a = x1979-05-27',
    'a = 1979-05-27x',
    'a = 1979-05-27 1980-05-27',
    'a = 1979-05-27 b = 1',
    'a = 1979-05-27T07:32',
    'a = 1979-05-27T07:32:00.',
    'a = 1979-05-27T07:32:00+0700',
    'a = [1979-05-27',
    'a = [1979-05-27]]',
    'a = [1979-05-27 1980-05-27]',
    'a = { b = 1979-05-27',
    'a = { 1979-05-27 }',
    'a = 07:32:00 07:32:00',
    '07:32:00 = 1',
    '1979-05-27',
    'a = 07:32:00\na = 07:32:00',
    '# a return\rinside\r\na = 1',
    'a = 1 # two returns\r\r\nb = 2',
    'a = 1 # a return at the end\r',
  ])('refuses %s', (toml) => {
    expect(() => convertToml(toml, 'json')).toThrow();
  });
});
