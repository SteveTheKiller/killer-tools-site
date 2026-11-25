// Builds the site's Content-Security-Policy and injects it into index.html as a meta tag.
// The inline script hashes are computed from the final HTML at build time, so editing an
// inline script can never leave a stale hash behind. frame-ancestors, HSTS and the other
// response headers are set at the Cloudflare edge because a meta tag cannot carry them.
import { createHash } from 'node:crypto';

const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi;

function inlineHashes(html) {
  return [...html.matchAll(INLINE_SCRIPT)].map(([, body]) => `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
}

export function buildPolicy(hashes) {
  return [
    'default-src \'self\'',
    // blob: covers the onnxruntime glue code, which the background remover loads only after its SHA-256 check.
    `script-src 'self'${hashes.map(h => ` ${h}`).join('')} https://koya.thekiller.net 'wasm-unsafe-eval' blob:`,
    'worker-src \'self\' blob:',
    // Lookups reach NVD, GitHub, Cloudflare DNS and RDAP servers, and rdap.org redirects to any registry.
    'connect-src \'self\' https: data: blob:',
    'img-src \'self\' data: blob: https:',
    'media-src \'self\' data: blob:',
    // Naive UI injects its styles at runtime.
    'style-src \'self\' \'unsafe-inline\'',
    'font-src \'self\' data:',
    'manifest-src \'self\'',
    'object-src \'none\'',
    'base-uri \'self\'',
    'form-action \'self\'',
  ].join('; ');
}

export function applyCsp(html) {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${buildPolicy(inlineHashes(html))}">`;
  return html.replace(/<head([^>]*)>/i, `<head$1>\n    ${meta}`);
}
applyCsp.inlineHashes = inlineHashes;
