export interface SpfRecordOptions {
  providers: string[]
  customIps: string
  enforcement: string
}

export interface DmarcRecordOptions {
  policy: string
  subdomainPolicy: string
  percentage: number
  ruaEmail: string
  rufEmail: string
  adkim: string
  aspf: string
}

export function isIpOrRange(value: string): boolean {
  const [address, prefix, ...rest] = value.split('/');
  const isV6 = address.includes(':');
  if (rest.length > 0 || (prefix !== undefined && !(/^\d+$/.test(prefix) && Number(prefix) <= (isV6 ? 128 : 32)))) {
    return false;
  }
  return isV6
    ? /^[\da-f:.]+$/i.test(address) && URL.canParse(`http://[${address}]/`)
    : /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?!$)|$)){4}$/.test(address);
}

function splitIps(customIps: string): string[] {
  return customIps.split(/[\s,;]+/).filter(Boolean);
}

/** The first entry that isn't an IP address or range. One of those makes the whole SPF record invalid. */
export function findInvalidIp(customIps: string): string | undefined {
  return splitIps(customIps).find(ip => !isIpOrRange(ip));
}

export function buildSpfRecord({ providers, customIps, enforcement }: SpfRecordOptions): string {
  const invalidIp = findInvalidIp(customIps);
  if (invalidIp !== undefined) {
    throw new Error(`"${invalidIp}" is not an IP address or range.`);
  }
  const parts = ['v=spf1', ...providers];
  for (const ip of splitIps(customIps)) {
    parts.push(ip.includes(':') ? `ip6:${ip}` : `ip4:${ip}`);
  }
  parts.push(enforcement);
  return parts.join(' ');
}

export function buildDmarcRecord(options: DmarcRecordOptions): string {
  const parts = [`v=DMARC1; p=${options.policy}`];
  if (options.subdomainPolicy) {
    parts.push(`sp=${options.subdomainPolicy}`);
  }
  if (options.percentage < 100) {
    parts.push(`pct=${options.percentage}`);
  }
  for (const [tag, value] of [['rua', options.ruaEmail], ['ruf', options.rufEmail]]) {
    if (value.trim()) {
      const emails = value.split(/[\s,;]+/).filter(Boolean).map(e => `mailto:${e.replace(/^mailto:/, '')}`).join(',');
      parts.push(`${tag}=${emails}`);
    }
  }
  if (options.adkim) {
    parts.push(`adkim=${options.adkim}`);
  }
  if (options.aspf) {
    parts.push(`aspf=${options.aspf}`);
  }
  return parts.join('; ');
}
