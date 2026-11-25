// @vitest-environment node
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { applyCsp, buildPolicy } from './csp.mjs';

const hash = body => `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`;
const page = `<html><head>
<script defer src="https://koya.thekiller.net/script.js"></script>
<script>first()</script>
<script type="module" src="/assets/index.js"></script>
<script>
  second();
</script></head><body></body></html>`;

describe('applyCsp', () => {
  it('hashes every inline script exactly as served and puts the policy first in head', () => {
    const html = applyCsp(page);
    const policy = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html)?.[1] ?? '';
    expect(html.indexOf('Content-Security-Policy')).toBeLessThan(html.indexOf('<script'));
    expect(policy).toContain(hash('first()'));
    expect(policy).toContain(hash('\n  second();\n'));
    expect(policy).not.toContain('unsafe-inline\' https://koya');
  });

  it('does not hash external scripts', () => {
    const scriptSrc = buildPolicy(applyCsp.inlineHashes(page)).split('; ').find(p => p.startsWith('script-src'));
    expect(scriptSrc?.match(/'sha256-/g)).toHaveLength(2);
  });
});

describe('buildPolicy', () => {
  const policy = buildPolicy([]);
  const directive = name => policy.split('; ').find(p => p.startsWith(`${name} `)) ?? '';

  it('allows scripts only from the site, its hashes, Umami, wasm and verified blob modules', () => {
    expect(directive('script-src')).toBe('script-src \'self\' https://koya.thekiller.net \'wasm-unsafe-eval\' blob:');
    expect(policy).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
  });

  it('blocks plugins, base rewriting and foreign form posts', () => {
    expect(directive('object-src')).toBe('object-src \'none\'');
    expect(directive('base-uri')).toBe('base-uri \'self\'');
    expect(directive('form-action')).toBe('form-action \'self\'');
  });

  it('leaves frame-ancestors to the response header, where browsers honor it', () => {
    expect(policy).not.toContain('frame-ancestors');
  });
});
