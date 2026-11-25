import { afterEach, describe, expect, it, vi } from 'vitest';
import { withVerifiedAssets } from './verified-assets';

const base = 'https://killertools.net/bg-removal/1.7.0/';
const good = new TextEncoder().encode('model bytes');
const anyHash = '0'.repeat(64);

async function sha(bytes: Uint8Array<ArrayBuffer>) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
}

function serve(body: Uint8Array<ArrayBuffer>) {
  return vi.fn(async () => new Response(body, { headers: { 'content-type': 'application/octet-stream' } }));
}

afterEach(() => vi.unstubAllGlobals());

describe('withVerifiedAssets', () => {
  it('passes through a file whose SHA-256 matches the manifest', async () => {
    const hash = await sha(good);
    vi.stubGlobal('fetch', serve(good));
    const bytes = await withVerifiedAssets({ 'models/a': hash }, base, async () => new Uint8Array(await (await fetch(`${base}models/a`)).arrayBuffer()));
    expect([...bytes]).toEqual([...good]);
  });

  it('rejects a file whose bytes do not match', async () => {
    vi.stubGlobal('fetch', serve(new TextEncoder().encode('tampered')));
    await expect(withVerifiedAssets({ 'models/a': await sha(good) }, base, () => fetch(`${base}models/a`))).rejects.toThrow(/integrity/i);
  });

  it('rejects files under the asset path that are not in the manifest', async () => {
    vi.stubGlobal('fetch', serve(good));
    await expect(withVerifiedAssets({ 'models/a': anyHash }, base, () => fetch(`${base}models/other`))).rejects.toThrow(/not in the asset manifest/);
  });

  it('leaves other requests alone and restores fetch afterwards', async () => {
    const original = serve(good);
    vi.stubGlobal('fetch', original);
    await withVerifiedAssets({}, base, () => fetch('blob:https://killertools.net/1'));
    expect(original.mock.calls[0]).toContain('blob:https://killertools.net/1');
    expect(globalThis.fetch).toBe(original);
  });

  it('restores fetch when the task fails', async () => {
    const original = serve(good);
    vi.stubGlobal('fetch', original);
    await expect(withVerifiedAssets({}, base, async () => {
      throw new Error('boom');
    })).rejects.toThrow('boom');
    expect(globalThis.fetch).toBe(original);
  });
});
