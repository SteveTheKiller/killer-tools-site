import { afterEach, describe, expect, it } from 'vitest';
import { picture, whiteNames } from './px';

describe('a logo\'s address', () => {
  afterEach(() => {
    whiteNames.value = false;
  });

  it('is new for the silver logos of the dark themes, which have the names of the white ones before them', () => {
    const { src, srcset } = picture('/brand/killerpdf-whole-dark.png', 32, 'h');
    expect([src, ...(srcset?.split(', ') ?? [])].every(address => /-whole-dark[^?]*\.png\?v=2(?: [12]x)?$/.test(address))).toBe(true);
  });

  it('stays as it is for everything else', () => {
    expect(picture('/brand/killerpdf-whole-light.png', 32, 'h').src).not.toContain('?');
    expect(picture('/brand/killersetup.png?v=16aaf0a3', 28).src).toMatch(/\.png\?v=16aaf0a3$/);
    whiteNames.value = true;
    expect(picture('/brand/killerpdf-whole-dark.png', 32, 'h').src).toMatch(/-whole-exposure[^?]*\.png$/);
  });
});
