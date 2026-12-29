import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerCveLookup } from './cve-lookup';
import { dnsName, domain, registerDomainLookup } from './domain-lookup';
import { registerEmailRecords } from './email-records';
import { registerFilmDevelopment } from './film-development';
import { registerMathEvaluator } from './math-evaluator';
import { registerMetaTags } from './meta-tags';
import { registerPhoneTools } from './phone-tools';
import { registerSimpleTools } from './simple-tools';
import { registerTextDiff } from './text-diff';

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

describe('domain names', () => {
  it('take internationalized endings', () => {
    for (const ok of ['example.com', 'xn--e1afmkfd.xn--p1ai', '_dmarc.example.xn--p1ai']) {
      expect(dnsName.safeParse(ok).success, ok).toBe(true);
    }
    for (const bad of ['example.c0m', 'example.xn--', 'example.xn--a-', 'example']) {
      expect(dnsName.safeParse(bad).success, bad).toBe(false);
    }
    expect(domain.safeParse('xn--e1afmkfd.xn--p1ai').success).toBe(true);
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

describe('calculate_film_development', () => {
  it('refuses black and white film in a developer for color film', async () => {
    const answer = await call(registerFilmDevelopment, 'calculate_film_development', { filmName: 'Ilford HP5 Plus', developerId: 'c41', baseSeconds: 300 });
    expect(answer.isError).toBe(true);
    expect(answer.content[0].text).toContain('Ilford HP5 Plus is black and white film');
  });

  it('has the time of the data sheet for each dilution', async () => {
    const film = (args: object) => call(registerFilmDevelopment, 'calculate_film_development', { filmName: 'Ilford HP5 Plus', pushPullStops: 0, tankMl: 500, ...args });
    const stock = JSON.parse((await film({ developerId: 'd76' })).content[0].text);
    const diluted = JSON.parse((await film({ developerId: 'd76', dilutionIndex: 1 })).content[0].text);
    const short = JSON.parse((await film({ developerId: 'hc110', dilutionIndex: 2 })).content[0].text);
    const none = await film({ developerId: 'hc110', dilutionIndex: 1 });

    expect([stock.baseSeconds, diluted.baseSeconds, short.baseSeconds]).toEqual([450, 660, 150]);
    expect(stock.source).toBe('Ilford HP5 Plus technical information, November 2018');
    expect(stock.warnings).toEqual([]);
    expect(short.warnings).toEqual(['Development times under 5 minutes can be uneven.']);
    expect(none.isError).toBe(true);
    expect(none.content[0].text).toContain('There is a time for Dil. B (1+31) and Dil. A (1+15).');
  });
});

describe('evaluate_math', () => {
  it('has remainders and negative powers', async () => {
    for (const [expression, value] of [['17 % 5', 2], ['-17 % 5', 3], ['10 % 4 * 3', 6], ['2^-3', 0.125], ['2^+3', 8], ['(-2)^-1', -0.5]] as const) {
      const { content } = await call(registerMathEvaluator, 'evaluate_math', { expression });
      expect(JSON.parse(content[0].text).value, expression).toBe(value);
    }
    for (const expression of ['5 % 0', '2^-13', '2^--13', '2^13']) {
      expect((await call(registerMathEvaluator, 'evaluate_math', { expression })).isError, expression).toBe(true);
    }
  });
});

describe('parse_phone_number', () => {
  it('takes dots and an extension', async () => {
    for (const [phone, international] of [['415.555.2671', '+1 415 555 2671'], ['+44 20 7946 0018 ext. 5', '+44 20 7946 0018 x5'], ['(415) 555-2671 x12', '+1 415 555 2671 ext. 12']]) {
      const { content } = await call(registerPhoneTools, 'parse_phone_number', { phone, defaultCountry: 'US' });
      expect(JSON.parse(content[0].text).international).toBe(international);
    }
  });
});

describe('unescape_html_entities', () => {
  it('decodes the same entities as the page', async () => {
    const { content } = await call(registerSimpleTools, 'unescape_html_entities', { text: 'Caf&eacute; &copy; &amp;lt;' });
    expect(JSON.parse(content[0].text).text).toBe('Café © &lt;');
  });
});
