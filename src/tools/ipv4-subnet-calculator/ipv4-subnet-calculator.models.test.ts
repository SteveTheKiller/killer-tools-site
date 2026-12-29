import { describe, expect, it } from 'vitest';
import { getUsableHosts } from './ipv4-subnet-calculator.models';

describe('ipv4-subnet-calculator', () => {
  // A /31 is a link between two devices, and both of its addresses are used (RFC 3021).
  it.each([[1, 1], [2, 2], [4, 2], [256, 254]])('counts the usable hosts of %d addresses as %d', (size, hosts) => {
    expect(getUsableHosts({ size })).toBe(hosts);
  });
});
