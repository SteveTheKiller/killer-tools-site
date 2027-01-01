import type { KtAccentKey } from '@/themes';

// Exposure's film, as finished pictures in public/brand: the page's and the bars' in the accent's color, the strip with the
// sprocket holes for the bars, and the cracked lens that all accents share. The page has its plain dark color until a picture
// is here and decoded. The light leaks are drawn in kt-exposure.css, so they follow the window's size.
const SURFACES = ['page', 'chrome', 'film'] as const;
const TRIES = 5;

const names = (accent: string) => [...SURFACES.map(surface => [surface, `${surface}-${accent}`]), ['crack', 'crack']];

/** The decoded pictures. Kept, so an accent that comes back is there at once. */
const here = new Map<string, HTMLImageElement>();
let wanted: KtAccentKey | '' = '';

async function bring(surface: string, name: string, accent: KtAccentKey, tries = 1) {
  const file = `/brand/ex-${name}.avif`;
  try {
    if (!here.has(file)) {
      const image = new Image();
      image.src = file;
      await image.decode();
      here.set(file, image);
    }
    if (wanted === accent) {
      document.documentElement.style.setProperty(`--kt-ex-${surface}`, `url('${file}')`);
    }
  }
  catch {
    // A broken line, or a browser that doesn't know AVIF: the plain color stays
    if (tries < TRIES) {
      setTimeout(() => wanted === accent && bring(surface, name, accent, tries + 1), tries * 3000);
    }
  }
}

const SOFT = 60;
const AWAY = 12;
const LEAST = 170;

/** The film's mask for a bar: clear in its free space, and gone before everything that is read or clicked there. */
export function filmMask(width: number, taken: [from: number, to: number][]) {
  const stops = ['transparent 0'];
  let from = 0;
  for (const [left, right] of [...taken].sort((a, b) => a[0] - b[0]).concat([[width, width]])) {
    if (left - from >= LEAST) {
      const soft = Math.min(SOFT, (left - from) / 3);
      const at = [from + AWAY, from + AWAY + soft, left - AWAY - soft, left - AWAY].map(Math.round);
      stops.push(`transparent ${at[0]}px`, `#000 ${at[1]}px`, `#000 ${at[2]}px`, `transparent ${at[3]}px`);
    }
    from = Math.max(from, right);
  }
  return `linear-gradient(to right, ${stops.join(', ')}, transparent 100%)`;
}

/** Where a bar has words, icons and buttons. What hangs under the bar or lies over the page doesn't count. */
function takenIn(bar: Element) {
  const { left } = bar.getBoundingClientRect();
  const taken: [number, number][] = [];
  const add = (boxes: Iterable<DOMRect>) => [...boxes].forEach(box => box.width && taken.push([box.left - left, box.right - left]));
  const walk = (at: Element) => at.childNodes.forEach((node) => {
    if (node instanceof Text && node.data.trim()) {
      const range = document.createRange();
      range.selectNodeContents(node);
      add(range.getClientRects());
    }
    else if (node instanceof Element && !/absolute|fixed/.test(getComputedStyle(node).position)) {
      if (node.matches('a, button, img, svg')) {
        add([node.getBoundingClientRect()]);
      }
      else {
        walk(node);
      }
    }
  });
  walk(bar);
  return taken;
}

let asked = 0;
let watching: { sizes: ResizeObserver, changes: MutationObserver } | undefined;
const bars = () => document.querySelectorAll<HTMLElement>('.kt-titlebar-shell, .kt-statusbar');

function later() {
  asked ||= requestAnimationFrame(() => {
    asked = 0;
    const masks = [...bars()].map(bar => [bar, filmMask(bar.getBoundingClientRect().width, takenIn(bar))] as const);
    masks.forEach(([bar, mask]) => bar.style.setProperty('--kt-ex-free', mask));
  });
}

/** The bars are built after the theme is set, and built again on some pages, so this looks for them each time. */
function watch() {
  if (watching) {
    return;
  }
  const sizes = new ResizeObserver(later);
  const follow = () => {
    sizes.disconnect();
    bars().forEach(bar => [bar, ...bar.querySelectorAll('.tb-row > *')].forEach(part => sizes.observe(part)));
  };
  const changes = new MutationObserver((seen) => {
    const inBar = ({ target, addedNodes }: MutationRecord) => (target instanceof Element ? target : target.parentElement)?.closest('.kt-titlebar-shell, .kt-statusbar')
      || [...addedNodes].some(node => node instanceof Element && (node.matches('.kt-titlebar-shell, .kt-statusbar') || node.querySelector('.kt-titlebar-shell')));
    if (seen.some(inBar)) {
      follow();
    }
  });
  changes.observe(document.body, { childList: true, subtree: true, characterData: true });
  watching = { sizes, changes };
  follow();
}

export function clearExposure() {
  if (!wanted) {
    return;
  }
  wanted = '';
  watching?.sizes.disconnect();
  watching?.changes.disconnect();
  watching = undefined;
  [...SURFACES, 'crack'].forEach(surface => document.documentElement.style.removeProperty(`--kt-ex-${surface}`));
}

/** Puts the film of an accent on the page and the bars. */
export function applyExposure(accent: KtAccentKey) {
  if (accent === wanted) {
    return;
  }
  clearExposure();
  wanted = accent;
  names(accent).forEach(([surface, name]) => void bring(surface, name, accent));
  watch();
}
