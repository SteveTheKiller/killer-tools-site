import { describe, expect, it } from 'vitest';
import { filmStocks } from './reciprocity.data';
import { calculateReciprocity } from './reciprocity.service';

describe('reciprocity', () => {
  it('never shortens an exposure', () => {
    for (const stock of filmStocks) {
      for (const seconds of [0.001, 0.5, 0.999, 1, 1.5, 30, 600]) {
        const { adjustedSeconds, extraStops, noFailure } = calculateReciprocity(stock, seconds);
        expect(adjustedSeconds).toBeGreaterThanOrEqual(seconds);
        expect(extraStops).toBeGreaterThanOrEqual(0);
        expect(noFailure).toBe(adjustedSeconds === seconds);
      }
    }
  });
});
