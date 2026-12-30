import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('what the privacy page says about the IP Lookup', () => {
  it('is on the page visitors get', () => {
    const page = readFileSync('public/privacy/index.html', 'utf8');
    expect(page).toContain('<p>The IP Lookup asks a small service of mine that runs on Cloudflare for your address when you press Show my address. It sees your address and the provider and approximate place Cloudflare has for it, sends them back to you, and keeps nothing. An address you type in goes from your browser to the internet registry that manages it, such as ARIN or RIPE NCC.</p>');
  });

  // Cloudflare keeps logs of new Workers unless told not to, and they can hold the visitor's address.
  it('is true: the service has its logs off and nowhere to keep anything', () => {
    const settings = JSON.parse(readFileSync('visitor-ip/wrangler.jsonc', 'utf8'));
    expect(settings.observability).toEqual({ enabled: false });
    expect(Object.keys(settings).sort()).toEqual(['compatibility_date', 'main', 'name', 'observability', 'preview_urls', 'route', 'workers_dev']);
  });
});
