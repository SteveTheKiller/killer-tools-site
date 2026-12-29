import { describe, expect, it } from 'vitest';
import { lookupAddress, parseAddress } from './ip-lookup.service';

const card = (rows: [string, string, object?][]) => ['vcard', rows.map(([name, value, extra]) => [name, extra ?? {}, 'text', value])];
const ipv4List = { services: [
  [['8.0.0.0/8', '193.0.0.0/8'], ['http://rdap.arin.net/registry/', 'https://rdap.arin.net/registry/']],
  [['1.0.0.0/8'], ['https://rdap.apnic.net/']],
  [['193.0.0.0/16'], ['https://rdap.db.ripe.net/']],
  [['177.0.0.0/8'], ['https://rdap.lacnic.net/rdap/']],
] };
const ipv6List = { services: [[['2001:4800::/23'], ['https://rdap.arin.net/registry/']]] };

const google = {
  name: 'GOGL',
  cidr0_cidrs: [{ v4prefix: '8.8.8.0', length: 24 }],
  events: [{ eventAction: 'last changed', eventDate: '2024-01-02T17:24:56-05:00' }, { eventAction: 'registration', eventDate: '2023-12-28T17:24:56-05:00' }],
  entities: [{
    roles: ['registrant'],
    vcardArray: card([['fn', 'Google LLC'], ['adr', '', { label: '1600 Amphitheatre Parkway\nMountain View\nCA\n94043\nUnited States' }], ['kind', 'org']]),
    entities: [{ roles: ['abuse'], vcardArray: card([['fn', 'Abuse'], ['kind', 'group'], ['email', 'network-abuse@google.com']]) }],
  }],
};

function look(address: string, answers: Record<string, { status?: number, url?: string, data?: unknown }> = {}) {
  const asked: string[] = [];
  const all: typeof answers = { 'https://data.iana.org/rdap/ipv4.json': { data: ipv4List }, 'https://data.iana.org/rdap/ipv6.json': { data: ipv6List }, ...answers };
  const result = lookupAddress(address, async (url) => {
    asked.push(url);
    if (!all[url]) {
      throw new Error(`Nobody was expected to be asked for ${url}`);
    }
    return { status: 200, url, data: {}, ...all[url] };
  });
  return { result, asked };
}

describe('lookupAddress', () => {
  it('names the owner of an address', async () => {
    expect(await look(' 8.8.8.8 ', { 'https://rdap.arin.net/registry/ip/8.8.8.8': { data: google } }).result).toEqual({
      address: '8.8.8.8',
      special: null,
      owner: 'Google LLC',
      network: 'GOGL',
      range: '8.8.8.0/24',
      country: 'United States',
      registry: 'ARIN',
      registered: '2023-12-28',
      changed: '2024-01-02',
      abuseEmail: 'network-abuse@google.com',
    });
  });

  it('asks the registry of the longest block, and never shows a person\'s name', async () => {
    const data = {
      name: 'CUSTOMERS-12',
      country: 'DE',
      startAddress: '193.0.0.0',
      endAddress: '193.0.7.255',
      remarks: [{ type: 'object truncated due to server policy', description: ['Some of the data has been removed.'] }, { description: [' ', 'Example Broadband Customer 12'] }],
      entities: [{ roles: ['registrant'], vcardArray: card([['fn', 'A Person'], ['kind', 'individual']]) }],
    };
    expect(await look('193.0.6.139', { 'https://rdap.db.ripe.net/ip/193.0.6.139': { data } }).result)
      .toMatchObject({ owner: 'Example Broadband Customer 12', range: '193.0.0.0 - 193.0.7.255', country: 'DE', registry: 'RIPE NCC', registered: null, abuseEmail: null });
  });

  it('takes a block size that is written as text', async () => {
    const data = { cidr0_cidrs: [{ v4prefix: '177.10.8.0', length: '21' }] };
    expect((await look('177.10.10.10', { 'https://rdap.lacnic.net/rdap/ip/177.10.10.10': { data } }).result).range).toBe('177.10.8.0/21');
  });

  it('asks for an IPv6 address in its short form', async () => {
    expect((await look('2001:4860:4860:0:0:0:0:8888', { 'https://rdap.arin.net/registry/ip/2001:4860:4860::8888': {} }).result).registry).toBe('ARIN');
  });

  it.each([['https://krnic.rdap.apnic.net/ip/1.1.1.1', 'KRNIC'], ['https://rdap.registro.br/ip/1.1.1.1', 'NIC.br'], ['https://evilrdap.apnic.net/ip/1.1.1.1', null]])('names the registry that answered in the end: %s', async (url, registry) => {
    expect((await look('1.1.1.1', { 'https://rdap.apnic.net/ip/1.1.1.1': { url } }).result).registry).toBe(registry);
  });

  it('says when the registry has no record, and when no registry is listed', async () => {
    await expect(look('8.1.1.1', { 'https://rdap.arin.net/registry/ip/8.1.1.1': { status: 404 } }).result).rejects.toThrow('The registry has no record of 8.1.1.1.');
    await expect(look('8.1.1.1', { 'https://rdap.arin.net/registry/ip/8.1.1.1': { status: 500 } }).result).rejects.toThrow('500');
    await expect(look('9.9.9.9').result).rejects.toThrow('No registry is listed for this address.');
  });

  it.each([
    ['10.1.2.3', 'private'],
    ['172.31.255.255', 'private'],
    ['192.168.1.1', 'private'],
    ['fd12::1', 'private'],
    ['100.64.0.1', 'shared'],
    ['127.0.0.1', 'loopback'],
    ['::1', 'loopback'],
    ['169.254.1.1', 'link-local'],
    ['fe80::1', 'link-local'],
    ['192.0.2.1', 'documentation'],
    ['203.0.113.9', 'documentation'],
    ['2001:db8::1', 'documentation'],
    ['198.19.0.1', 'testing'],
    ['224.0.0.251', 'multicast'],
    ['ff02::1', 'multicast'],
    ['0.0.0.0', 'reserved'],
    ['255.255.255.255', 'reserved'],
    ['::', 'reserved'],
    ['4000::1', 'reserved'],
    ['::ffff:192.168.1.1', 'private'],
  ])('explains %s without asking anyone', async (address, kind) => {
    const { result, asked } = look(address);
    expect(await result).toMatchObject({ special: kind, owner: null });
    expect(asked).toEqual([]);
  });

  it.each(['', '1', '127.1', '0x7f.0.0.1', '010.0.0.1', '256.1.1.1', '1.2.3.4.5', 'fe80::1%eth0', '[::1]', 'example.com', '8.8.8.8/24', '::g', '1:2:3'])('refuses "%s"', (address) => {
    expect(parseAddress(address)).toBeNull();
  });
});
