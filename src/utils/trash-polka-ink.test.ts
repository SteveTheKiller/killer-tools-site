import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { drawTrashPolkaInk, TP_WINDOW_SEED } from './trash-polka-ink';
import { applyTrashPolka, clearTrashPolka } from './trash-polka-layers';

// jsdom has no canvas, so this one notes how large every canvas is and draws nothing.
let areas: number[] = [];
let failing = false;

beforeEach(() => {
  areas = [];
  failing = false;
  vi.stubGlobal('DOMMatrix', class {
    constructor(public m: number[]) {}
  });
  vi.stubGlobal('devicePixelRatio', 1);
  URL.createObjectURL = vi.fn(() => `blob:ink-${Math.random()}`);
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    areas.push(this.width * this.height);
    const matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    return new Proxy({ canvas: this } as Record<string, unknown>, {
      get: (own: Record<string, unknown>, name: string) => own[name] ?? (name === 'getTransform' ? () => matrix : name === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}),
      set: Reflect.set,
    }) as unknown as CanvasRenderingContext2D;
  } as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(done => done(failing ? null : new Blob(['x'])));
  document.documentElement.setAttribute('data-kt-theme', 'trashpolka');
});
afterEach(() => {
  clearTrashPolka();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('trash polka ink', () => {
  it('needs no more room than a few pictures as large as a 4K screen, or the page stays gray for many seconds', () => {
    drawTrashPolkaInk([215, 38, 61], TP_WINDOW_SEED, 3840, 2160, 1);
    const screens = areas.reduce((sum, area) => sum + area, 0) / (3840 * 2160);
    expect(screens).toBeLessThan(5);
  });

  it('gives the page, the bars and the popups their ink', async () => {
    await applyTrashPolka('#D7263D', 1);
    for (const surface of ['page', 'chrome', 'popup']) {
      expect(document.documentElement.style.getPropertyValue(`--kt-tp-${surface}`)).toContain('blob:ink');
    }
  });

  it('shows a small, quick picture on every surface before it draws the first sharp one', async () => {
    const done = applyTrashPolka('#D7263D', 1);
    await vi.waitFor(() => expect(document.documentElement.style.getPropertyValue('--kt-tp-popup')).toContain('blob:ink'));
    expect(Math.max(...areas)).toBeLessThan(window.innerWidth * window.innerHeight / 8);
    const quick = document.documentElement.style.getPropertyValue('--kt-tp-page');
    await done;
    expect(document.documentElement.style.getPropertyValue('--kt-tp-page')).not.toBe(quick);
    expect(Math.max(...areas)).toBeGreaterThanOrEqual(window.innerWidth * window.innerHeight);
  });

  it('draws again when the last try gave nothing', async () => {
    failing = true;
    await applyTrashPolka('#D7263D', 1);
    failing = false;
    await applyTrashPolka('#D7263D', 1);
    expect(document.documentElement.style.getPropertyValue('--kt-tp-page')).toContain('blob:ink');
  });
});
