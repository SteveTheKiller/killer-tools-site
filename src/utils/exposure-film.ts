import type { Box } from './exposure-print';
import type { KtAccentKey } from '@/themes';
import { edgePrint, filmHoles } from './exposure-print';

// Exposure's film, as finished pictures in public/brand: the page's and the bars' in the accent's color, the strip with the
// sprocket holes for the bottom bar, and the cracked lens that all accents share. The page has its plain dark color until a
// picture is here and decoded. The light leaks are drawn in kt-exposure.css, so they follow the window's size. The top bar
// has a film's print and the sidebar a row of holes, both drawn in exposure-print.ts.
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

/** Where a bar has words, icons and buttons, from its own corner. What hangs under the bar or lies over the page doesn't count. */
function takenIn(bar: Element) {
  const { left, top } = bar.getBoundingClientRect();
  const taken: Box[] = [];
  const add = (boxes: Iterable<DOMRect>) => [...boxes].forEach(box => box.width && box.height && taken.push({ left: box.left - left, right: box.right - left, top: box.top - top, bottom: box.bottom - top }));
  const walk = (at: Element) => at.childNodes.forEach((node) => {
    if (node instanceof Text && node.data.trim()) {
      const range = document.createRange();
      range.selectNodeContents(node);
      add(range.getClientRects());
    }
    else if (node instanceof Element && !/absolute|fixed/.test(getComputedStyle(node).position)) {
      // A button is taken as a whole, and the sidebar's links only where their words are
      if (node.matches('img, svg, button, .kt-titlebar-shell a, .kt-statusbar a')) {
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

const BAR = '.kt-titlebar-shell';
const FOOT = '.kt-statusbar';
const SIDE = '#kt-sider';
/** A sidebar that is narrower has no holes. */
const SIDEBAR = 120;

const spans = (boxes: Box[]) => boxes.map(({ left, right }): [number, number] => [left, right]);

function printFor(bar: HTMLElement) {
  const { width, height, top } = bar.getBoundingClientRect();
  const row = bar.querySelector('.tb-row')?.getBoundingClientRect();
  return edgePrint(wanted || 'orange', width, height, row ? row.top + row.height / 2 - top : height / 2, spans(takenIn(bar)));
}

function holesFor(side: HTMLElement) {
  const { width, height, top, left } = side.getBoundingClientRect();
  const page = document.querySelector('.n-layout.content');
  if (width < SIDEBAR || !page) {
    return '';
  }
  const atRight = document.documentElement.dir === 'rtl';
  const rows = [...side.querySelectorAll('.n-menu-item-content, .cat-header')].map((one) => {
    const box = one.getBoundingClientRect();
    return { left: box.left - left, right: box.right - left, top: box.top - top, bottom: box.bottom - top };
  });
  return filmHoles(wanted || 'orange', {
    edge: atRight ? 0 : width,
    way: atRight ? 1 : -1,
    top: Math.max(0, page.getBoundingClientRect().top - top),
    bottom: height,
    words: takenIn(side),
    rows,
  });
}

/** Lays a drawing behind everything that an element has. */
function lay(on: HTMLElement, drawing: string) {
  let film = on.querySelector(':scope > .kt-film');
  if (!film) {
    film = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    film.setAttribute('class', 'kt-film');
    film.setAttribute('aria-hidden', 'true');
    on.prepend(film);
  }
  if (film.getAttribute('data-drawn') !== drawing) {
    film.innerHTML = drawing;
    film.setAttribute('data-drawn', drawing);
  }
}

let asked = 0;
let watching: { sizes: ResizeObserver, changes: MutationObserver } | undefined;
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];

function later() {
  asked ||= requestAnimationFrame(() => {
    asked = 0;
    if (!wanted) {
      return;
    }
    // Everything is measured before anything is changed
    const masks = all(FOOT).map(bar => [bar, filmMask(bar.getBoundingClientRect().width, spans(takenIn(bar)))] as const);
    const drawings = [...all(BAR).map(bar => [bar, printFor(bar)] as const), ...all(SIDE).map(side => [side, holesFor(side)] as const)];
    masks.forEach(([bar, mask]) => bar.style.setProperty('--kt-ex-free', mask));
    drawings.forEach(([on, drawing]) => lay(on, drawing));
  });
}

/** The bars are built after the theme is set, and built again on some pages, so this looks for them each time. */
function watch() {
  if (watching) {
    return;
  }
  const places = [BAR, FOOT, SIDE].join();
  const sizes = new ResizeObserver(later);
  const follow = () => {
    sizes.disconnect();
    all(places).forEach(bar => [bar, ...bar.querySelectorAll('.tb-row > *, .sider-content')].forEach(part => sizes.observe(part)));
  };
  const changes = new MutationObserver((seen) => {
    const ours = ({ target, addedNodes }: MutationRecord) => {
      const at = target instanceof Element ? target : target.parentElement;
      const added = [...addedNodes].filter(node => node instanceof Element);
      return !at?.closest('.kt-film') && !added.some(node => node.matches('.kt-film')) && (at?.closest(places) || added.some(node => node.matches(places) || node.querySelector(places)));
    };
    if (seen.some(ours)) {
      follow();
    }
  });
  changes.observe(document.body, { childList: true, subtree: true, characterData: true });
  document.addEventListener('scroll', listMoved, { capture: true, passive: true });
  watching = { sizes, changes };
  follow();
}

function listMoved({ target }: Event) {
  if (target instanceof Element && target.closest(SIDE)) {
    later();
  }
}

export function clearExposure() {
  if (!wanted) {
    return;
  }
  wanted = '';
  watching?.sizes.disconnect();
  watching?.changes.disconnect();
  document.removeEventListener('scroll', listMoved, { capture: true });
  watching = undefined;
  all('.kt-film').forEach(film => film.remove());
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
