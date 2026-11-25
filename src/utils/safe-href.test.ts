import { describe, expect, it } from 'vitest';
import { safeHref } from './safe-href';

describe('safeHref', () => {
  it('keeps http and https links', () => {
    expect(safeHref('https://nvd.nist.gov/vuln/detail/CVE-2024-1')).toBe('https://nvd.nist.gov/vuln/detail/CVE-2024-1');
    expect(safeHref('http://example.com/a')).toBe('http://example.com/a');
  });

  it('rejects script, data and other schemes', () => {
    for (const value of ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,<b>x</b>', 'vbscript:x', 'file:///c:/x', 'blob:https://a/b']) {
      expect(safeHref(value)).toBeUndefined();
    }
  });

  it('rejects relative, empty and malformed values', () => {
    for (const value of ['', '/local', '//evil.example', 'not a url', undefined, null]) {
      expect(safeHref(value as string)).toBeUndefined();
    }
  });
});
