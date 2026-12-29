import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerCveLookup } from './cve-lookup';
import { registerDomainLookup } from './domain-lookup';
import { registerEmailRecords } from './email-records';
import { registerMetaTags } from './meta-tags';
import { registerSimpleTools } from './simple-tools';
import { registerTextDiff } from './text-diff';
import { parseUserAgent } from './user-agent';

interface Answer { content: { text: string }[], isError?: boolean }

/** Calls a tool the way the server does, its input checked first. */
async function call(register: (server: any) => void, name: string, input: Record<string, unknown>): Promise<Answer> {
  let answer: Promise<Answer> | undefined;
  register({
    registerTool(tool: string, { inputSchema }: any, handler: (values: any) => Promise<Answer>) {
      if (tool === name) {
        const values = Object.fromEntries(Object.entries<any>(inputSchema).map(([key, schema]) => [key, schema.parse(input[key])]));
        answer = handler(values);
      }
    },
  });
  return answer!;
}

function answerWith(answer: (url: URL) => { status?: number, body: unknown }) {
  vi.stubGlobal('fetch', async (url: string | URL) => {
    const { status = 200, body } = answer(new URL(url));
    return new Response(JSON.stringify(body), { status });
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('generate_spf_record', () => {
  it('takes the same HubSpot sender as the page', async () => {
    const { content } = await call(registerEmailRecords, 'generate_spf_record', { providers: ['include:_spf.hubspot.com'] });
    expect(JSON.parse(content[0].text).record).toBe('v=spf1 include:_spf.hubspot.com -all');
  });

  it('refuses addresses that would make the record invalid', async () => {
    for (const address of ['1', '203.0.113', '203.0.113.010', '300.1.1.1']) {
      expect((await call(registerEmailRecords, 'generate_spf_record', { ipAddresses: [address] })).isError, address).toBe(true);
    }
  });
});

describe('lookup_cve', () => {
  function page(first: number, last: number) {
    return {
      totalResults: 35,
      vulnerabilities: Array.from({ length: last - first + 1 }, (_, index) => first + index).map(number => ({ cve: {
        id: `CVE-2020-${String(number).padStart(4, '0')}`,
        published: `2020-01-${String(Math.min(number, 31)).padStart(2, '0')}T00:00:00.000`,
        metrics: { cvssMetricV2: [{ baseSeverity: 'HIGH', cvssData: { baseScore: 7.5 } }] },
      } })),
    };
  }

  it('returns the newest CVEs for a word, with their CVSS 2 severity', async () => {
    // The database lists the oldest first, so the newest are on its last page.
    answerWith(url => ({ body: url.searchParams.get('startIndex') === '25' ? page(26, 35) : page(1, 10) }));
    const { content } = await call(registerCveLookup, 'lookup_cve', { query: 'newest first' });
    const { totalResults, results } = JSON.parse(content[0].text);
    expect(totalResults).toBe(35);
    expect(results).toHaveLength(10);
    expect(results.every((cve: { id: string }) => cve.id >= 'CVE-2020-0026')).toBe(true);
    const dates = results.map((cve: { published: string }) => cve.published);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(results[0].severity).toBe('HIGH');
  });
});

describe('lookup_domain_rdap', () => {
  it('says that a domain is not registered', async () => {
    answerWith(url => url.hostname === 'data.iana.org'
      ? { body: { services: [[['com'], ['https://rdap.example.net/']]] } }
      : { status: 404, body: {} });
    const answer = await call(registerDomainLookup, 'lookup_domain_rdap', { domain: 'free.com' });
    expect(answer.isError).toBe(true);
    expect(answer.content[0].text).toBe('The registry has no record of free.com. It isn\'t registered, or the name is misspelled.');
  });
});

describe('generate_meta_tags', () => {
  it('names the unknown field and the ones it takes', async () => {
    const answer = await call(registerMetaTags, 'generate_meta_tags', { type: 'article', fields: { title: 'A', author: 'B' } });
    expect(answer.isError).toBe(true);
    expect(answer.content[0].text).toContain('"author"');
    expect(answer.content[0].text).toContain('article:author');
  });
});

describe('diff_text', () => {
  it('puts removed lines before the added ones in each change', async () => {
    const { content } = await call(registerTextDiff, 'diff_text', { left: '1\na\nb\n2', right: '1\nx\ny\n2' });
    expect(JSON.parse(content[0].text).lines.map((line: { kind: string }) => line.kind)).toEqual(['context', 'remove', 'remove', 'add', 'add', 'context']);
    const atTheEnd = await call(registerTextDiff, 'diff_text', { left: 'one\ntwo', right: 'one\nthree' });
    expect(JSON.parse(atTheEnd.content[0].text).lines.map((line: { text: string }) => line.text)).toEqual(['one', 'two', 'three']);
  });
});

describe('parse_user_agent', () => {
  it.each([
    ['curl/8.10.1', 'curl', '8.10.1'],
    ['Wget/1.21.4', 'Wget', '1.21.4'],
    ['python-requests/2.32.3', 'Python Requests', '2.32.3'],
    ['Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.2161', 'PowerShell', '5.1.26100.2161'],
    ['Mozilla/5.0 (Windows NT 10.0; Microsoft Windows 10.0.26100; en-US) PowerShell/7.5.0', 'PowerShell', '7.5.0'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 'Chrome', '120.0.0.0'],
  ])('knows %s', (userAgent, name, version) => {
    expect(parseUserAgent(userAgent).browser).toEqual({ name, version, major: version.split('.')[0], type: undefined });
  });
});

describe('unescape_html_entities', () => {
  it('decodes the same entities as the page', async () => {
    const { content } = await call(registerSimpleTools, 'unescape_html_entities', { text: 'Caf&eacute; &copy; &amp;lt;' });
    expect(JSON.parse(content[0].text).text).toBe('Café © &lt;');
  });
});
