import { describe, expect, it } from 'vitest';
import { quoteArgument, quoteLiteral } from './powershell-builder.service';

describe('quoteLiteral', () => {
  it('doubles every character PowerShell reads as a single quote', () => {
    expect(quoteLiteral('O\'Brien')).toBe('\'O\'\'Brien\'');
    expect(quoteLiteral('a\u2018b\u2019c\u201Ad\u201Be')).toBe('\'a\u2018\u2018b\u2019\u2019c\u201A\u201Ad\u201B\u201Be\'');
  });
});

describe('quoteArgument', () => {
  it.each([
    ['sriley', 'sriley'],
    ['$user', '$user'],
    ['{ $_.Enabled }', '{ $_.Enabled }'],
    ['Sales Team', '"Sales Team"'],
    ['Name -like \'IT*\'', '"Name -like \'IT*\'"'],
    ['Enabled -eq $true', '"Enabled -eq $true"'],
    ['O\'Brien', '"O\'Brien"'],
    ['O\u2019Brien', '"O\u2019Brien"'],
    ['a|b', '"a|b"'],
    ['"Sales Team"', '"Sales Team"'],
    ['\'Sales Team\'', '\'Sales Team\''],
  ])('writes %s as %s', (value, quoted) => {
    expect(quoteArgument(value)).toBe(quoted);
  });

  it.each([
    ['12" rack', '\'12" rack\''],
    ['a\u201D; Remove-Item x', '\'a\u201D; Remove-Item x\''],
    ['a" it\'s', '\'a" it\'\'s\''],
    ['"a" b "c"', '\'"a" b "c"\''],
    ['a`b', '\'a`b\''],
  ])('keeps %s inside its quotes', (value, quoted) => {
    expect(quoteArgument(value)).toBe(quoted);
  });
});
