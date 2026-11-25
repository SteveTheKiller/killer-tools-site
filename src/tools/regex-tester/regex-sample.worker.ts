import { generateSample } from './regex-sample';

const worker = globalThis as unknown as {
  addEventListener: (type: 'message', listener: (event: MessageEvent<{ id: number, pattern: string }>) => void) => void
  postMessage: (value: { id: number, sample: string }) => void
};

worker.addEventListener('message', ({ data }) => {
  worker.postMessage({ id: data.id, sample: generateSample(data.pattern) });
});
