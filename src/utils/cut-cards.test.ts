import { describe, expect, it } from 'vitest';
import { cardShape } from './cut-cards';

/** The shape's points in pixels, on a card of this size. */
function points(shape: string, width: number, height: number) {
  return shape.replace(/^polygon\(|\)$/g, '').split(/, (?![^(]*\))/).map((point) => {
    const [x, y] = point.match(/calc\([^)]*\)|\S+/g)!;
    const at = (value: string, side: number) => {
      const share = /([\d.]+)%/.exec(value);
      const px = /(- )?([\d.]+)px/.exec(value);
      return side * (share ? Number(share[1]) / 100 : 0) + (px ? Number(px[2]) * (px[1] ? -1 : 1) : 0);
    };
    return [at(x, width), at(y, height)] as [number, number];
  });
}

/** For each side, clockwise from the top: its points from one corner to the other as [how far along, how far in]. */
function sides(shape: string, width: number, height: number) {
  const all = points(shape, width, height);
  const near = [([, y]: number[]) => y, ([x]: number[]) => width - x, ([, y]: number[]) => height - y, ([x]: number[]) => x];
  const along = [([x]: number[]) => x, ([, y]: number[]) => y, ([x]: number[]) => x, ([, y]: number[]) => y];
  return near.map((far, i) => all.filter(point => far(point) < 12).map(point => [along[i](point), far(point)]).sort((a, b) => a[0] - b[0]));
}

/** How far a side's points are from the straight line between its corners. */
function turns(side: number[][]) {
  const [first, last] = [side[0], side[side.length - 1]];
  return side.slice(1, -1).map(([at, far]) => far - (first[1] + (last[1] - first[1]) * (at - first[0]) / (last[0] - first[0])));
}

const SIZES = [[1020, 500], [900, 300], [500, 420], [450, 260], [340, 120], [1600, 90]];
const PLACES = Array.from({ length: 60 }, (_, i) => `/tool-${i % 7} ${i}`);

describe('the shape of a large card', () => {
  it('stays inside the card, and close to its edge', () => {
    for (const [width, height] of SIZES) {
      for (const place of PLACES) {
        for (const [x, y] of points(cardShape(width, height, place)!, width, height)) {
          expect(Math.min(x, width - x, y, height - y)).toBeGreaterThanOrEqual(0);
          expect(Math.min(x, width - x, y, height - y)).toBeLessThanOrEqual(9);
        }
      }
    }
  });

  it('has a turn on at least one side and never on all four, and only on sides longer than 150 px', () => {
    for (const [width, height] of SIZES) {
      for (const place of PLACES) {
        const turned = sides(cardShape(width, height, place)!, width, height).map(side => turns(side).length);
        const count = turned.filter(Boolean).length;
        expect(count, `${width} by ${height}, ${place}`).toBeGreaterThanOrEqual(1);
        expect(count).toBeLessThanOrEqual(3);
        if (height <= 150) {
          expect(turned[1] + turned[3]).toBe(0);
        }
        turned.forEach((many, i) => expect(many).toBeLessThanOrEqual((i % 2 ? height : width) > 560 ? 2 : 1));
      }
    }
  });

  it('turns between a fifth and four fifths of a side, by three to six pixels', () => {
    for (const [width, height] of SIZES) {
      for (const place of PLACES) {
        sides(cardShape(width, height, place)!, width, height).forEach((side, i) => {
          const length = i % 2 ? height : width;
          side.slice(1, -1).forEach(([at]) => {
            expect(at / length).toBeGreaterThanOrEqual(0.2);
            expect(at / length).toBeLessThanOrEqual(0.8);
          });
          turns(side).forEach((depth) => {
            expect(Math.abs(depth)).toBeGreaterThanOrEqual(2.9);
            expect(Math.abs(depth)).toBeLessThanOrEqual(6.1);
          });
        });
      }
    }
  });

  it('is always the same in the same place and differs from the next one', () => {
    expect(cardShape(900, 300, '/speed-test 0')).toBe(cardShape(900, 300, '/speed-test 0'));
    expect(new Set(PLACES.map(place => cardShape(900, 300, place))).size).toBe(PLACES.length);
  });

  it('has a level top under a row of tabs', () => {
    for (const place of PLACES) {
      const [top] = sides(cardShape(900, 300, place, true)!, 900, 300);
      expect(top.every(([, far]) => far === 0)).toBe(true);
    }
  });

  it('is left to the stylesheet on a small card', () => {
    expect(cardShape(251, 400, '/a 0')).toBeUndefined();
    expect(cardShape(140, 90, '/a 0')).toBeUndefined();
  });
});
