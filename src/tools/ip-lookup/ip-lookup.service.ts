export interface AddressOwner {
  address: string
  // The kind of an address nobody owns
  special: string | null
  owner: string | null
  network: string | null
  range: string | null
  // A two-letter code, or the name in the owner's postal address where the registry has no code
  country: string | null
  registry: string | null
  registered: string | null
  changed: string | null
  abuseEmail: string | null
}

export type GetJson = (url: string) => Promise<{ status: number, url: string, data: any }>;

export class NoRecordError extends Error {}

const specialBlocks: Record<string, string[]> = {
  'private': ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', 'fc00::/7'],
  'shared': ['100.64.0.0/10'],
  'loopback': ['127.0.0.0/8', '::1/128'],
  'link-local': ['169.254.0.0/16', 'fe80::/10'],
  'documentation': ['192.0.2.0/24', '198.51.100.0/24', '203.0.113.0/24', '2001:db8::/32', '3fff::/20'],
  'testing': ['198.18.0.0/15'],
  'multicast': ['224.0.0.0/4', 'ff00::/8'],
  'reserved': ['0.0.0.0/8', '192.0.0.0/24', '240.0.0.0/4'],
};

const registryNames: Record<string, string> = {
  'rdap.arin.net': 'ARIN',
  'rdap.db.ripe.net': 'RIPE NCC',
  'rdap.apnic.net': 'APNIC',
  'rdap.lacnic.net': 'LACNIC',
  'rdap.afrinic.net': 'AFRINIC',
  // LACNIC sends Brazil's addresses there.
  'rdap.registro.br': 'NIC.br',
};

// Null for anything that isn't a registry. APNIC sends some countries' addresses to servers such as krnic.rdap.apnic.net.
export function registryName(address: string): string | null {
  if (!URL.canParse(address)) {
    return null;
  }
  const { protocol, hostname, port } = new URL(address);
  if (protocol !== 'https:' || port !== '') {
    return null;
  }
  return registryNames[hostname] ?? hostname.match(/^([a-z]{2,10})\.rdap\.apnic\.net$/)?.[1].toUpperCase() ?? null;
}

const list = (value: any): any[] => Array.isArray(value) ? value : [];
const text = (value: any): string | null => typeof value === 'string' && value.trim() !== '' ? value.trim().slice(0, 200) : null;

interface ParsedAddress { text: string, bits: string }
const bitsOf = (numbers: number[], size: number) => numbers.map(number => number.toString(2).padStart(size, '0')).join('');

// "1", "127.1" and "010.0.0.1" are addresses to many programs, and not the way most people mean them.
export function parseAddress(input: string): ParsedAddress | null {
  const text = input.trim();
  if (!text.includes(':')) {
    const parts = /^(?:(?:0|[1-9]\d{0,2})\.){3}(?:0|[1-9]\d{0,2})$/.test(text) ? text.split('.').map(Number) : [];
    return parts.length === 4 && parts.every(part => part <= 255) ? { text, bits: bitsOf(parts, 8) } : null;
  }
  if (text.length > 45 || !/^[0-9a-f:.]+$/i.test(text) || !URL.canParse(`http://[${text}]`)) {
    return null;
  }
  const short = new URL(`http://[${text}]`).hostname.slice(1, -1);
  const [left, right] = short.split('::').map(side => side === '' ? [] : side.split(':'));
  const groups = right ? [...left, ...Array.from({ length: 8 - left.length - right.length }).fill('0') as string[], ...right] : left;
  const bits = bitsOf(groups.map(group => Number.parseInt(group, 16)), 16);
  if (bits.startsWith(`${'0'.repeat(80)}${'1'.repeat(16)}`)) {
    const mapped = bits.slice(96);
    return { text: mapped.match(/.{8}/g)!.map(part => Number.parseInt(part, 2)).join('.'), bits: mapped };
  }
  return { text: short, bits };
}

// The size of the block when the address is in it, or else -1
function matchLength({ bits }: ParsedAddress, block: string): number {
  const [start, size] = block.split('/');
  const parsed = parseAddress(start);
  const length = Number(size);
  return parsed && parsed.bits.length === bits.length && bits.startsWith(parsed.bits.slice(0, length)) ? length : -1;
}

function specialKind(address: ParsedAddress): string | null {
  const kind = Object.keys(specialBlocks).find(name => specialBlocks[name].some(block => matchLength(address, block) >= 0));
  return kind ?? (address.bits.length === 128 && !address.bits.startsWith('001') ? 'reserved' : null);
}

async function findRegistry(address: ParsedAddress, get: GetJson): Promise<string> {
  const { status, data } = await get(`https://data.iana.org/rdap/ipv${address.bits.length === 32 ? 4 : 6}.json`);
  if (status !== 200) {
    throw new Error(`HTTP ${status}`);
  }
  let best = { endpoint: '', length: -1 };
  for (const [blocks, endpoints] of list(data?.services)) {
    const endpoint = list(endpoints).find(url => registryName(url));
    const length = Math.max(-1, ...list(blocks).map(block => matchLength(address, block)));
    if (endpoint && length > best.length) {
      best = { endpoint, length };
    }
  }
  if (!best.endpoint) {
    throw new Error('No registry is listed for this address.');
  }
  return best.endpoint;
}

// A contact card is ["vcard", [[name, parameters, type, value], ...]].
const cardRows = (entity: any, name: string) => list(entity?.vcardArray?.[1]).filter(row => row?.[0] === name);
const cardValue = (entity: any, name: string): string | null => cardRows(entity, name).map(row => text(row[3])).find(Boolean) ?? null;
const hasRole = (entity: any, role: string) => list(entity?.roles).includes(role);

function abuseEmail(parent: any, depth = 0): string | null {
  if (depth === 3) {
    return null;
  }
  const entities = list(parent?.entities);
  return entities.filter(entity => hasRole(entity, 'abuse')).map(entity => cardValue(entity, 'email')).find(Boolean)
    ?? entities.map(entity => abuseEmail(entity, depth + 1)).find(Boolean)
    ?? null;
}

function range(record: any): string | null {
  const blocks = list(record.cidr0_cidrs).map(block => ({ start: block?.v4prefix ?? block?.v6prefix, length: block?.length }));
  if (blocks.length > 0 && blocks.length <= 10 && blocks.every(({ start, length }) => start && length != null)) {
    return blocks.map(({ start, length }) => `${start}/${length}`).join(', ');
  }
  return record.startAddress && record.endAddress ? `${record.startAddress} - ${record.endAddress}` : null;
}

const date = (record: any, action: string) => text(list(record.events).find(event => event?.eventAction === action)?.eventDate)?.slice(0, 10) ?? null;

export async function lookupAddress(input: string, get: GetJson): Promise<AddressOwner> {
  const address = parseAddress(input);
  if (!address) {
    throw new TypeError('This is not an IP address.');
  }
  const special = specialKind(address);
  if (special) {
    return { address: address.text, special, owner: null, network: null, range: null, country: null, registry: null, registered: null, changed: null, abuseEmail: null };
  }

  const { status, url, data } = await get(`${await findRegistry(address, get)}ip/${address.text}`);
  if (status === 404) {
    throw new NoRecordError(`The registry has no record of ${address.text}.`);
  }
  if (status !== 200) {
    throw new Error(`The registry answered with HTTP ${status}.`);
  }
  const record = data ?? {};
  // The account that maintains a record can be a registrant too. That is often a person, so only an organization counts.
  const owner = list(record.entities).find(entity => hasRole(entity, 'registrant') && cardValue(entity, 'kind') === 'org');
  // Older records have the owner in the first line of the description. Remarks with a type are the registry's own notices.
  const description = list(record.remarks).filter(remark => remark?.type == null).flatMap(remark => list(remark?.description)).map(text).find(Boolean);
  const postalCountry = cardRows(owner, 'adr').map(row => text(row[1]?.label?.split?.('\n').at(-1))).find(Boolean);
  return {
    address: address.text,
    special: null,
    owner: cardValue(owner, 'fn') ?? description ?? null,
    network: text(record.name),
    range: range(record),
    country: text(record.country) ?? postalCountry ?? null,
    registry: registryName(url),
    registered: date(record, 'registration'),
    changed: date(record, 'last changed'),
    abuseEmail: abuseEmail(record),
  };
}
