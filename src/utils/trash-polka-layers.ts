import type { KtAccentKey } from '@/themes';

// Trash Polka's ink, as finished pictures in public/brand. Each surface has two on top of each other: the ink in the
// accent's color, and the gray ink that all accents share. kt-trash-polka.css shows a tiny version of the picked accent
// until both are here and decoded, so the page is never bare gray, and never half inked.
const SURFACES = ['page', 'chrome'] as const;
const TRIES = 5;

const files = (surface: string, accent: string) => [accent, 'gray'].map(ink => `/brand/tp-${surface}-${ink}.avif`);

/** The decoded pictures. Kept, so an accent that comes back is there at once. */
const here = new Map<string, HTMLImageElement>();
let wanted: KtAccentKey | '' = '';

async function load(file: string) {
  if (!here.has(file)) {
    const image = new Image();
    image.src = file;
    await image.decode();
    here.set(file, image);
  }
}

function show(surface: string, accent: string) {
  document.documentElement.style.setProperty(`--kt-tp-${surface}`, files(surface, accent).map(file => `url('${file}')`).join(', '));
}

async function fetchInk(surface: string, accent: KtAccentKey, tries = 1) {
  try {
    await Promise.all(files(surface, accent).map(load));
    if (wanted === accent) {
      show(surface, accent);
    }
  }
  catch {
    // A broken line, or a browser that doesn't know AVIF: the tiny version stays
    if (tries < TRIES) {
      setTimeout(() => wanted === accent && fetchInk(surface, accent, tries + 1), tries * 3000);
    }
  }
}

export function clearTrashPolka() {
  wanted = '';
  SURFACES.forEach(surface => document.documentElement.style.removeProperty(`--kt-tp-${surface}`));
}

/** Puts the ink of an accent on the page and the bars. */
export function applyTrashPolka(accent: KtAccentKey) {
  if (accent === wanted) {
    return;
  }
  clearTrashPolka();
  wanted = accent;
  for (const surface of SURFACES) {
    if (files(surface, accent).every(file => here.has(file))) {
      show(surface, accent);
    }
    else {
      void fetchInk(surface, accent);
    }
  }
}
