import type { Transport } from './speed-test.service';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BusyError, limits, measureLatency, measureSpeed } from './speed-test.service';

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }));
afterEach(() => vi.useRealTimers());

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// A line that carries the given Mbps, shared by the connections that are open.
function line(mbps: number, slowStart = 0) {
  const sizes: number[] = [];
  let open = 0;
  let mostOpen = 0;
  const transfer: Transport['download'] = async (bytes, onBytes, signal) => {
    sizes.push(bytes);
    open++;
    mostOpen = Math.max(mostOpen, open);
    let left = bytes;
    while (left > 0 && !signal.aborted) {
      await wait(20);
      const rate = performance.now() < slowStart ? mbps / 10 : mbps;
      const part = Math.min(left, rate * 1e6 / 8 * 0.02 / open);
      left -= part;
      onBytes(part);
    }
    open--;
  };
  return { transfer, sizes, mostOpen: () => mostOpen };
}

async function finish<T>(promise: Promise<T>): Promise<T> {
  const settled = promise.catch(error => error);
  await vi.advanceTimersByTimeAsync(20_000);
  const value = await settled;
  if (value instanceof Error) {
    throw value;
  }
  return value;
}

describe('measureSpeed', () => {
  it('measures a line, without its slow start', async () => {
    const { transfer, sizes, mostOpen } = line(80, 2500);
    const { mbps, endedEarly } = await finish(measureSpeed(transfer, limits.download, new AbortController().signal));
    expect(mbps).toBeGreaterThan(78);
    expect(mbps).toBeLessThan(82);
    expect(endedEarly).toBe(false);
    expect(mostOpen()).toBe(2);
    expect(sizes[0]).toBe(1e6);
    expect(performance.now()).toBeGreaterThanOrEqual(13_000);
  });

  // The server refuses some sizes in between.
  it.each([['upload', [1e6, 10e6]], ['download', [1e6, 10e6, 25e6]]] as const)('asks for more at once in a fast %s, in the sizes of Cloudflare\'s own test', async (direction, steps) => {
    const { transfer, sizes } = line(300);
    await finish(measureSpeed(transfer, limits[direction], new AbortController().signal));
    expect([...new Set(sizes)]).toEqual(steps);
  });

  // The server asks for a pause of an hour after about 350 MB.
  it.each([['download', 125e6], ['upload', 75e6]] as const)('stops the %s at %d bytes and says so', async (direction, most) => {
    let bytes = 0;
    const { transfer } = line(500);
    const counted: Transport['download'] = (size, onBytes, signal) => transfer(size, (part) => {
      bytes += part;
      onBytes(part);
    }, signal);
    const { mbps, endedEarly } = await finish(measureSpeed(counted, limits[direction], new AbortController().signal));
    expect(endedEarly).toBe(true);
    expect(mbps).toBeGreaterThan(480);
    expect(mbps).toBeLessThan(520);
    expect(bytes).toBeGreaterThanOrEqual(most);
    expect(bytes).toBeLessThan(most * 1.05);
  });

  it('leaves out the slow start of a line that uses up its data within the warmup', async () => {
    const { transfer } = line(800, 500);
    const { mbps, endedEarly } = await finish(measureSpeed(transfer, limits.download, new AbortController().signal));
    expect(endedEarly).toBe(true);
    expect(mbps).toBeGreaterThan(780);
    expect(mbps).toBeLessThan(820);
  });

  it('ends when it is stopped', async () => {
    const stop = new AbortController();
    const { transfer } = line(50);
    const running = measureSpeed(transfer, limits.download, stop.signal);
    setTimeout(() => stop.abort(), 1000);
    await expect(finish(running)).rejects.toThrow();
  });

  it('never retries when the server asks for a pause', async () => {
    const transfer = vi.fn(async () => {
      throw new BusyError();
    });
    await expect(finish(measureSpeed(transfer, limits.download, new AbortController().signal))).rejects.toBeInstanceOf(BusyError);
    expect(transfer.mock.calls.length).toBeLessThanOrEqual(2);
  });
});

describe('measureLatency', () => {
  it('leaves out the first one, and gives the median and the jitter', async () => {
    const times = [400, 20, 24, 21, 90, 22];
    const ping = vi.fn(async () => {
      await wait(times.shift()!);
    });
    // Differences from one to the next: 4, 3, 69, 68
    expect(await finish(measureLatency(ping, new AbortController().signal))).toEqual({ latency: 22, jitter: 36 });
    expect(ping).toHaveBeenCalledTimes(6);
  });
});
