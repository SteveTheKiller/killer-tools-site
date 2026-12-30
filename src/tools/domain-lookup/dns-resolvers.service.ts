export const dnsNamePattern = /^(?:[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9_])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,58}[a-z0-9])$/;

const typeNumbers = { A: 1, AAAA: 28, MX: 15, TXT: 16, CNAME: 5, NS: 2, CAA: 257, SRV: 33 };
export type RecordType = keyof typeof typeNumbers;
export const recordTypes = Object.keys(typeNumbers) as RecordType[];

// Public resolvers that answer a web page in JSON. AdGuard's sends no permission for that, so a browser refuses it.
export const resolvers = [
  { name: 'Cloudflare', url: 'https://cloudflare-dns.com/dns-query' },
  { name: 'Google', url: 'https://dns.google/resolve' },
];

export interface DnsRecord { name?: string, type?: number, ttl?: number, data?: string }
export interface ResolverAnswer {
  name: string
  // Whether it leaves out ads or malware on purpose
  filters: boolean
  answered: boolean
  status: number | null
  // The shortest time left in its cache, in seconds
  ttl: number | null
  answers: DnsRecord[]
}
export interface Comparison { name: string, type: RecordType, agree: boolean | null, resolvers: ResolverAnswer[] }

const maxAnswerLength = 32_768;

async function ask(resolver: typeof resolvers[number], name: string, type: RecordType, fetcher: typeof fetch): Promise<ResolverAnswer> {
  try {
    const response = await fetcher(`${resolver.url}?name=${encodeURIComponent(name)}&type=${type}`, {
      headers: { Accept: 'application/dns-json' },
      signal: AbortSignal.timeout(8000),
    });
    const text = await response.text();
    const data = response.ok && text.length <= maxAnswerLength ? JSON.parse(text) : {};
    if (Number.isInteger(data.Status)) {
      const answers = (data.Answer ?? []).slice(0, 30).map((answer: any) => ({ name: answer.name, type: answer.type, ttl: answer.TTL, data: answer.data?.slice(0, 4096) }));
      const times = answers.map((answer: DnsRecord) => answer.ttl).filter(Number.isInteger);
      return { name: resolver.name, filters: false, answered: true, status: data.Status, ttl: times.length > 0 ? Math.min(...times) : null, answers };
    }
  }
  catch {
    // Many networks block these addresses. The other resolver's answer still counts.
  }
  return { name: resolver.name, filters: false, answered: false, status: null, ttl: null, answers: [] };
}

function shortAddress(text: string): string {
  try {
    return new URL(`http://[${text}]`).hostname;
  }
  catch {
    return text;
  }
}

// Resolvers that hold the same records give them in another order, with another time left, and in another spelling.
function comparable({ status, answers }: ResolverAnswer, type: RecordType): string {
  const records = answers.filter(answer => answer.type === typeNumbers[type]).map(({ data = '' }) => {
    const text = data.trim();
    if (type === 'TXT') {
      return /^".*"$/s.test(text) ? text.replace(/(?<!\\)"\s*"/g, '').replace(/^"|"$/g, '') : text;
    }
    return type === 'AAAA' ? shortAddress(text) : text.replace(/\.$/, '').toLowerCase();
  });
  return JSON.stringify([status, [...new Set(records)].sort()]);
}

export async function compareResolvers(name: string, type: RecordType, fetcher: typeof fetch = fetch): Promise<Comparison> {
  const answers = await Promise.all(resolvers.map(resolver => ask(resolver, name, type, fetcher)));
  const answered = answers.filter(answer => answer.answered).map(answer => comparable(answer, type));
  return { name, type, agree: answered.length < 2 ? null : new Set(answered).size === 1, resolvers: answers };
}

export function compareAllTypes(name: string): Promise<Comparison[]> {
  return Promise.all(recordTypes.map(type => compareResolvers(name, type)));
}

// Every question about an alias is answered with its CNAME too. Only the type's own records count, in the same order for each resolver.
export function recordsOf({ answers }: ResolverAnswer, type: RecordType): string[] {
  return answers.filter(answer => answer.type === typeNumbers[type]).map(answer => answer.data ?? '').sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}
