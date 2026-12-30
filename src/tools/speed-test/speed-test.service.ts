// Cloudflare's public speed server, with the limits KillerScan keeps for it as well.
const server = 'https://speed.cloudflare.com';
const connections = 2;
// The sizes Cloudflare's own test asks for. The server refuses some others.
const requestSizes = [1e6, 10e6, 25e6];
// After about 350 MB the server asks for a pause of an hour.
export const limits = {
  download: { maxRequest: 25e6, maxBytes: 125e6 },
  upload: { maxRequest: 10e6, maxBytes: 75e6 },
};
const warmup = 3000;
const measured = 10_000;

export class BusyError extends Error {}

type Transfer = (bytes: number, onBytes: (count: number) => void, signal: AbortSignal) => Promise<void>;
export interface Transport { ping: (signal: AbortSignal) => Promise<void>, download: Transfer, upload: Transfer }
export interface Speed { mbps: number, endedEarly: boolean }

function check(status: number) {
  if (status === 429) {
    throw new BusyError();
  }
  if (status < 200 || status > 299) {
    throw new Error(`HTTP ${status}`);
  }
}

// Made before the clock starts. Random, because anything on the way could shrink an empty upload.
function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(length);
  for (let start = 0; start < length; start += 65_536) {
    crypto.getRandomValues(bytes.subarray(start, Math.min(start + 65_536, length)));
  }
  return bytes;
}

export function createTransport(): Transport {
  const payload = randomBytes(limits.upload.maxRequest);
  return {
    async ping(signal) {
      const response = await fetch(`${server}/__down?bytes=0`, { cache: 'no-store', signal });
      check(response.status);
    },
    async download(bytes, onBytes, signal) {
      const response = await fetch(`${server}/__down?bytes=${bytes}`, { cache: 'no-store', signal });
      check(response.status);
      const reader = response.body!.getReader();
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        onBytes(part.value.byteLength);
      }
    },
    // Only XMLHttpRequest tells how much of an upload has left.
    upload: (bytes, onBytes, signal) => new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      const stop = () => request.abort();
      let sent = 0;
      request.upload.onprogress = ({ loaded }) => {
        onBytes(loaded - sent);
        sent = loaded;
      };
      request.onload = () => {
        try {
          check(request.status);
          resolve();
        }
        catch (error) {
          reject(error);
        }
      };
      request.onerror = () => reject(new TypeError('Upload failed'));
      request.onabort = () => reject(new DOMException('Stopped', 'AbortError'));
      request.onloadend = () => signal.removeEventListener('abort', stop);
      signal.addEventListener('abort', stop);
      request.open('POST', `${server}/__up`);
      request.send(payload.subarray(0, bytes));
    }),
  };
}

export async function measureLatency(ping: Transport['ping'], signal: AbortSignal): Promise<{ latency: number, jitter: number }> {
  // The first one opens the connection, so it isn't counted.
  await ping(signal);
  const times: number[] = [];
  for (let i = 0; i < 5; i++) {
    await new Promise(resolve => setTimeout(resolve, 250));
    signal.throwIfAborted();
    const start = performance.now();
    await ping(signal);
    times.push(performance.now() - start);
  }
  const steps = times.slice(1).map((time, i) => Math.abs(time - times[i]));
  return { latency: [...times].sort((a, b) => a - b)[2], jitter: steps.reduce((sum, step) => sum + step, 0) / steps.length };
}

export async function measureSpeed(transfer: Transfer, { maxRequest, maxBytes }: { maxRequest: number, maxBytes: number }, stop: AbortSignal, onProgress: (mbps: number, share: number) => void = () => {}): Promise<Speed> {
  stop.throwIfAborted();
  const over = new AbortController();
  const end = () => over.abort();
  stop.addEventListener('abort', end);

  const start = performance.now();
  let total = 0;
  // Where the measurement begins. The line needs some time to reach its speed.
  let from: { time: number, bytes: number } | undefined;
  let endedEarly = false;
  const speed = () => {
    const { time, bytes } = from && performance.now() - from.time >= 500 ? from : { time: start, bytes: 0 };
    const seconds = (performance.now() - time) / 1000;
    return seconds > 0 ? (total - bytes) * 8 / seconds / 1e6 : 0;
  };

  const timers = [
    setTimeout(() => {
      from ??= { time: performance.now(), bytes: total };
    }, warmup),
    setTimeout(end, warmup + measured),
  ];
  let result = 0;
  over.signal.addEventListener('abort', () => {
    result = speed();
  });

  async function connection() {
    let size = requestSizes[0];
    while (!over.signal.aborted) {
      const began = performance.now();
      await transfer(size, (count) => {
        if (over.signal.aborted) {
          return;
        }
        total += count;
        // A fast line would use up its data within the warmup, so a third of it ends the warmup too.
        if (total >= maxBytes / 3) {
          from ??= { time: performance.now(), bytes: total };
        }
        onProgress(speed(), Math.min(1, (performance.now() - start) / (warmup + measured)));
        if (total >= maxBytes) {
          endedEarly = true;
          end();
        }
      }, over.signal);
      if (performance.now() - began < 1000) {
        size = requestSizes.find(next => next > size && next <= maxRequest) ?? size;
      }
    }
  }

  try {
    await Promise.all(Array.from({ length: connections }, connection));
  }
  catch (error) {
    // Ending the measurement breaks off the requests that are still open. Anything else is a real fault.
    if (!over.signal.aborted) {
      end();
      throw error;
    }
  }
  finally {
    timers.forEach(clearTimeout);
    stop.removeEventListener('abort', end);
  }
  stop.throwIfAborted();
  return { mbps: result, endedEarly };
}
