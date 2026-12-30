import { describe, expect, it } from 'vitest';
import { headingRoom, look, pickStroke, strokePath } from './marker-stroke';

const NAMES = ['Killer Scripts', 'Domain Lookup', 'Killer Modules', 'PowerShell Builder', 'Windows Event Lookup', 'Device information', 'M365 License SKU Decoder', 'Group Policy Reference', 'Password generator', 'CVE Lookup', 'IP Lookup', 'Speed Test'];

function points(path: string) {
  return path.split('Z').filter(Boolean).map(part => part.slice(1).split('L').map(pair => pair.split(' ').map(Number)));
}

describe('the marker stroke behind a heading', () => {
  it('has the room the apps give it: 7 px left, 8 right, 3 above and below at 13 px, and wider sides for larger letters', () => {
    expect(headingRoom(13)).toEqual({ left: 7, right: 8, edge: 3 });
    expect(headingRoom(26)).toEqual({ left: 14, right: 16, edge: 3 });
  });

  it('is the same for the same words on every visit', () => {
    expect(strokePath(200, 24, 'CVE Lookup')).toBe(strokePath(200, 24, 'CVE Lookup'));
    expect(strokePath(200, 24, 'CVE Lookup')).not.toBe(strokePath(200, 24, 'IP Lookup'));
  });

  it('stays inside its box, and its body is solid behind all of the words', () => {
    for (const name of NAMES) {
      const shapes = points(strokePath(220, 26, name));
      for (const [x, y] of shapes.flat()) {
        expect(x).toBeGreaterThanOrEqual(-0.05);
        expect(x).toBeLessThanOrEqual(220.05);
        expect(y).toBeGreaterThanOrEqual(-0.05);
        expect(y).toBeLessThanOrEqual(26.05);
      }
      const body = shapes[0].map(([x]) => x);
      expect(Math.min(...body)).toBeCloseTo(7, 1);
      expect(Math.max(...body)).toBeCloseTo(212, 1);
    }
  });

  it('never has the same right end as the three before it', () => {
    const near: ReturnType<typeof look>[] = [];
    for (const name of [...NAMES, ...NAMES]) {
      const mine = look(pickStroke(name, near));
      expect(near.slice(-3).map(other => other[5])).not.toContain(mine[5]);
      near.push(mine);
      near.splice(0, near.length - 7);
    }
  });
});
