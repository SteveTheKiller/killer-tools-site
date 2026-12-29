import { afterEach, describe, expect, it, vi } from 'vitest';
import { getFromRegistry } from './ip-lookup';

afterEach(() => vi.unstubAllGlobals());

function registries(answers: Record<string, Response>) {
  const fetcher = vi.fn(async (url: string) => answers[url]);
  vi.stubGlobal('fetch', fetcher);
  return fetcher;
}
const sendOn = (location: string) => new Response(null, { status: 302, headers: { location } });

describe('getFromRegistry', () => {
  it('follows a registry to another registry', async () => {
    registries({ 'https://rdap.lacnic.net/rdap/ip/177.1.1.1': sendOn('https://rdap.registro.br/ip/177.1.1.1'), 'https://rdap.registro.br/ip/177.1.1.1': Response.json({ name: 'A' }) });
    expect(await getFromRegistry('https://rdap.lacnic.net/rdap/ip/177.1.1.1')).toEqual({ status: 200, url: 'https://rdap.registro.br/ip/177.1.1.1', data: { name: 'A' } });
  });

  it.each(['https://example.net/ip/8.1.1.1', 'https://evilrdap.apnic.net/ip/8.1.1.1', 'http://rdap.apnic.net/ip/8.1.1.1', 'http://127.0.0.1/'])('never follows it to %s', async (location) => {
    const fetcher = registries({ 'https://rdap.arin.net/registry/ip/8.1.1.1': sendOn(location) });
    await expect(getFromRegistry('https://rdap.arin.net/registry/ip/8.1.1.1')).rejects.toThrow('unexpected');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('stops when registries send it in circles', async () => {
    const url = 'https://rdap.arin.net/registry/ip/8.1.1.1';
    const fetcher = registries({ [url]: sendOn(url) });
    await expect(getFromRegistry(url)).rejects.toThrow('unexpected');
    expect(fetcher).toHaveBeenCalledTimes(4);
  });

  it('gives a missing record as it is', async () => {
    registries({ 'https://rdap.arin.net/registry/ip/8.1.1.1': new Response('', { status: 404 }) });
    expect(await getFromRegistry('https://rdap.arin.net/registry/ip/8.1.1.1')).toMatchObject({ status: 404, data: null });
  });
});
