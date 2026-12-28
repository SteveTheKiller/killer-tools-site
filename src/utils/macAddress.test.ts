import { describe, expect, it } from 'vitest';
import { isPrivateMacAddress } from './macAddress';

describe('private MAC addresses', () => {
  it.each(['02:00:00:00:00:00', 'DA-A1-19-00-00-01', 'fe0000', '3E00.0000.0001', ' 76:00:00:00:00:00'])('%s is private', (address) => {
    expect(isPrivateMacAddress(address)).toBe(true);
  });

  // A maker's address, a group of devices, and too little to tell.
  it.each(['20:37:06:12:34:56', 'FC:FF:FF:00:00:01', '33:33:00:00:00:01', '02:00', ''])('%s is not', (address) => {
    expect(isPrivateMacAddress(address)).toBe(false);
  });
});
