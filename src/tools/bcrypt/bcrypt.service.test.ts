import { describe, expect, it } from 'vitest';
import { getUnreadLength } from './bcrypt.service';

describe('bcrypt', () => {
  it('says how long a value is once it is longer than bcrypt reads', () => {
    expect(getUnreadLength('')).toBeUndefined();
    expect(getUnreadLength('a'.repeat(72))).toBeUndefined();
    expect(getUnreadLength('a'.repeat(73))).toBe(73);
  });

  it('counts bytes and not characters', () => {
    expect(getUnreadLength('é'.repeat(36))).toBeUndefined();
    expect(getUnreadLength('é'.repeat(37))).toBe(74);
  });
});
