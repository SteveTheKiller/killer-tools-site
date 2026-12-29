import { describe, expect, it } from 'vitest';
import { compareResolvers, dnsNamePattern } from './dns-resolvers.service';

interface Reply { Status?: number, Answer?: { name: string, type: number, TTL: number, data: string }[] }
const record = (type: number, data: string, TTL = 300) => ({ name: 'example.com', type, TTL, data });

function resolversAnswer(cloudflare: Reply | Error | number, google: Reply | Error | number) {
  const asked: string[] = [];
  const fetcher = (async (url: string) => {
    asked.push(url);
    const reply = url.includes('cloudflare') ? cloudflare : google;
    if (reply instanceof Error) {
      throw reply;
    }
    return typeof reply === 'number' ? new Response('', { status: reply }) : new Response(JSON.stringify(reply));
  }) as typeof fetch;
  return { asked, fetcher };
}

describe('compareResolvers', () => {
  it('asks both for the same record', async () => {
    const { asked, fetcher } = resolversAnswer({ Status: 0, Answer: [record(1, '192.0.2.1', 60), record(1, '192.0.2.2', 30)] }, { Status: 0, Answer: [record(1, '192.0.2.2', 200), record(1, '192.0.2.1', 200)] });
    const result = await compareResolvers('www.example.com', 'A', fetcher);
    expect(asked).toEqual(['https://cloudflare-dns.com/dns-query?name=www.example.com&type=A', 'https://dns.google/resolve?name=www.example.com&type=A']);
    // The order and the time left in the cache don't count.
    expect(result).toMatchObject({ name: 'www.example.com', type: 'A', agree: true });
    expect(result.resolvers).toMatchObject([{ name: 'Cloudflare', filters: false, answered: true, status: 0, ttl: 30 }, { name: 'Google', answered: true, ttl: 200 }]);
    expect(result.resolvers[0].answers[0]).toEqual({ name: 'example.com', type: 1, ttl: 60, data: '192.0.2.1' });
  });

  it.each([
    ['MX', record(15, '10 Mail.Example.com.'), record(15, '10 mail.example.com')],
    ['AAAA', record(28, '2001:DB8:0:0::1'), record(28, '2001:db8::1')],
    ['TXT', record(16, '"v=spf1 include:a" "b.example -all"'), record(16, 'v=spf1 include:ab.example -all')],
    ['CAA', record(257, '0 issue "letsencrypt.org"'), record(257, '0 issue "letsencrypt.org"')],
  ] as const)('sees the same %s in another spelling', async (type, left, right) => {
    const { fetcher } = resolversAnswer({ Status: 0, Answer: [left] }, { Status: 0, Answer: [right, right] });
    expect((await compareResolvers('example.com', type, fetcher)).agree).toBe(true);
  });

  it.each([
    ['another address', { Status: 0, Answer: [record(1, '192.0.2.9')] }],
    ['no record yet', { Status: 3 }],
  ])('says that they differ: %s', async (_, google) => {
    const { fetcher } = resolversAnswer({ Status: 0, Answer: [record(1, '192.0.2.1')] }, google);
    expect((await compareResolvers('example.com', 'A', fetcher)).agree).toBe(false);
  });

  it('counts only the records that were asked for', async () => {
    const { fetcher } = resolversAnswer({ Status: 0, Answer: [record(5, 'cdn-a.example.net.'), record(1, '192.0.2.1')] }, { Status: 0, Answer: [record(1, '192.0.2.1')] });
    expect((await compareResolvers('example.com', 'A', fetcher)).agree).toBe(true);
  });

  it('keeps the case of a text', async () => {
    const { fetcher } = resolversAnswer({ Status: 0, Answer: [record(16, '"Key=A"')] }, { Status: 0, Answer: [record(16, '"key=a"')] });
    expect((await compareResolvers('example.com', 'TXT', fetcher)).agree).toBe(false);
  });

  it.each([['blocked', new TypeError('Failed to fetch')], ['an error page', 500], ['something else', {}]])('has no verdict when one is %s', async (_, google) => {
    const { fetcher } = resolversAnswer({ Status: 0, Answer: [record(1, '192.0.2.1')] }, google);
    const { agree, resolvers } = await compareResolvers('example.com', 'A', fetcher);
    expect(agree).toBeNull();
    expect(resolvers[0].answered).toBe(true);
    expect(resolvers[1]).toEqual({ name: 'Google', filters: false, answered: false, status: null, ttl: null, answers: [] });
  });

  it('takes names, not addresses of pages', () => {
    for (const name of ['www.example.com', '_dmarc.example.com', 'xn--e1afmkfd.xn--p1ai']) {
      expect(dnsNamePattern.test(name), name).toBe(true);
    }
    for (const name of ['https://example.com', 'example', 'a b.com', '-a.com']) {
      expect(dnsNamePattern.test(name), name).toBe(false);
    }
  });
});
