import type { FilmStock } from './reciprocity.data';

export function calculateReciprocity(stock: FilmStock, meteredSeconds: number) {
  // The formula only holds above one second. Below it, it would shorten the exposure.
  const noFailure = meteredSeconds <= Math.max(stock.noFailureUpTo ?? 1, 1);
  const adjustedSeconds = noFailure ? meteredSeconds : meteredSeconds ** stock.exponent;
  const extraStops = noFailure ? 0 : Math.log2(adjustedSeconds / meteredSeconds);
  return { adjustedSeconds, extraStops, noFailure };
}
