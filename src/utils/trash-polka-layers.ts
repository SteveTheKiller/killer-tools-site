import { drawTrashPolkaInk, inkLayerUrl, TP_BACKGROUND_SEED, TP_OPACITY, TP_SPLIT_SEED, TP_WINDOW_SEED } from './trash-polka-ink';

// Trash Polka surfaces, as the apps lay them out: the content pane carries the
// window piece, the chrome the background piece, cards the split piece and
// popups a faint background piece. Each layer is the full piece at that
// surface's opacity, sized to the screen and pinned to the viewport in CSS,
// so a resize shows more or less of the same picture instead of redrawing it.
// Cards hold dense text, so the site draws their ink at the apps' cell strength
// instead of the page strength.
const LAYERS = [
  { css: '--kt-tp-page', seed: TP_WINDOW_SEED, opacity: TP_OPACITY.pane },
  { css: '--kt-tp-chrome', seed: TP_BACKGROUND_SEED, opacity: TP_OPACITY.background },
  { css: '--kt-tp-card', seed: TP_SPLIT_SEED, opacity: TP_OPACITY.cell },
  { css: '--kt-tp-popup', seed: TP_BACKGROUND_SEED, opacity: TP_OPACITY.popup },
] as const;

let current = '';
let urls: string[] = [];

function hexRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) {
    return null;
  }
  const n = Number.parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function clearTrashPolka() {
  const d = document.documentElement;
  for (const l of LAYERS) {
    d.style.removeProperty(l.css);
  }
  d.style.removeProperty('--kt-tp-size');
  urls.forEach(u => URL.revokeObjectURL(u));
  urls = [];
  current = '';
}

/**
 * Draws the ink for an accent and points the --kt-tp-* layers at it, as large as the screen.
 * Desktop pages have the piece's strokes at 85% (size), so more of it fits on the screen.
 */
export async function applyTrashPolka(accentHex: string, size: number) {
  const rgb = hexRgb(accentHex);
  if (!rgb) {
    return;
  }
  const screenW = Math.max(window.screen.width, window.innerWidth);
  const screenH = Math.max(window.screen.height, window.innerHeight);
  const w = Math.ceil(screenW / size);
  const h = Math.ceil(screenH / size);
  const dpr = Math.min(window.devicePixelRatio || 1, 2) * size;
  const key = `${accentHex}|${w}x${h}@${dpr}`;
  if (key === current) {
    return;
  }
  current = key;
  document.documentElement.style.setProperty('--kt-tp-size', `${screenW}px ${screenH}px`);

  // The sharp pieces take seconds on a 4K screen, and without ink the page is gray. So all surfaces first get
  // the same pieces at a quarter of the size, and a moment to be shown.
  if (await inkSurfaces(key, rgb, w, h, dpr / 4)) {
    await new Promise(resolve => setTimeout(resolve, 50));
    if (current === key) {
      await inkSurfaces(key, rgb, w, h, dpr);
    }
  }
}

/** One picture for every surface. Says whether all of them have one, and if not, the theme draws again the next time it is asked. */
async function inkSurfaces(key: string, rgb: [number, number, number], w: number, h: number, dpr: number): Promise<boolean> {
  const d = document.documentElement;
  const before = urls;
  const pieces = new Map<number, HTMLCanvasElement>();
  let drawn = 0;
  try {
    for (const l of LAYERS) {
      let piece = pieces.get(l.seed);
      if (!piece) {
        piece = drawTrashPolkaInk(rgb, l.seed, w, h, dpr);
        pieces.set(l.seed, piece);
      }
      const url = await inkLayerUrl(piece, l.opacity);
      if (current !== key) {
        // Another accent or theme was picked while this one was drawing
        if (url) {
          URL.revokeObjectURL(url);
        }
        return false;
      }
      if (url) {
        // Each surface gets its ink as soon as it is drawn, the page first
        urls = [...urls, url];
        d.style.setProperty(l.css, `url('${url}')`);
        drawn++;
      }
    }
    return drawn === LAYERS.length;
  }
  finally {
    pieces.forEach(p => (p.width = 0));
    if (current === key) {
      if (drawn === LAYERS.length) {
        // The pictures before these were on the page until now
        before.forEach(u => URL.revokeObjectURL(u));
        urls = urls.filter(u => !before.includes(u));
      }
      else {
        current = '';
      }
    }
  }
}
