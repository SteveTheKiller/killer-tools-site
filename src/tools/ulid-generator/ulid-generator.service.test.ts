import { describe, expect, it } from 'vitest';
import { generateUlids } from './ulid-generator.service';

describe('ulid-generator', () => {
  it('makes ULIDs that sort in the order they were made', () => {
    const ids = generateUlids(100);

    expect(new Set(ids).size).toBe(100);
    expect([...ids].sort()).toEqual(ids);
    expect(ids.every(id => /^[0-9A-HJKMNP-TV-Z]{26}$/.test(id))).toBe(true);
  });

  it('starts each batch at a random place', () => {
    expect(generateUlids(1)[0].slice(10)).not.toBe(generateUlids(1)[0].slice(10));
  });
});
