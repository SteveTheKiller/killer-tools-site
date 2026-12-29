import { describe, expect, it } from 'vitest';
import { buildSpfRecord, findInvalidIp } from './email-record-generator.service';

function build(customIps: string) {
  return buildSpfRecord({ providers: [], customIps, enforcement: '-all' });
}

describe('email-record-generator', () => {
  it('puts valid addresses and ranges in the SPF record', () => {
    expect(build('203.0.113.5, 198.51.100.0/24; 2001:db8::1 2001:db8::/32')).toBe('v=spf1 ip4:203.0.113.5 ip4:198.51.100.0/24 ip6:2001:db8::1 ip6:2001:db8::/32 -all');
    expect(findInvalidIp('203.0.113.5, 198.51.100.0/24')).toBe(undefined);
    expect(findInvalidIp('')).toBe(undefined);
  });

  it.each(['300.1.1.1', '1', '203.0.113', '203.0.113.256', '203.0.113.010', '203.0.113.0/33', '203.0.113.0/', '203.0.113.0/24/8', '2001:db8::/129', '[2001:db8::1]', 'fe80::1%4', 'example.com'])('refuses %s', (address) => {
    expect(findInvalidIp(`203.0.113.5, ${address}`)).toBe(address);
    expect(() => build(`203.0.113.5, ${address}`)).toThrow(address);
  });
});
