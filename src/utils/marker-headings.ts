import { headingRoom, look, pencilRing, pickStroke, ringRoom, strokePath } from './marker-stroke';

// Draws the marker stroke behind the headings. The stylesheet says which ones have one, with --marker: 1, and in which ink
// (kt-cut-paper.css). The stroke is a picture on a layer behind the words, so the words stay where they are without it. It is
// no mask, because the front page has about ninety of them, and masks would slow its scrolling down.

const CANDIDATES = 'h1, h2, h3, h4, .kt-heading, .kt-tab-name, .cat-name, .tool-title-compact, [class*="-bar-title"], [class*="-terminal-title"]';

interface Marked { element: HTMLElement, key: string, drawn: string }

let marked: Marked[] = [];
let waiting = 0;
let sizes: ResizeObserver | undefined;

/** Exposure rings its headings with a grease pencil. */
const hasPencil = () => document.documentElement.getAttribute('data-kt-theme') === 'exposure';

const asks = (element: Element) => getComputedStyle(element).getPropertyValue('--marker').trim() === '1';

/** The lines of the words in the heading's own pixels, from its top left corner. */
function linesOf(element: HTMLElement, box: DOMRect) {
  const range = document.createRange();
  range.selectNodeContents(element);
  const lines: { left: number, right: number, top: number, bottom: number }[] = [];
  for (const r of range.getClientRects()) {
    if (!r.width) {
      continue;
    }
    const one = { left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top };
    const last = lines[lines.length - 1];
    if (last && one.top < (last.top + last.bottom) / 2) {
      Object.assign(last, { left: Math.min(last.left, one.left), right: Math.max(last.right, one.right), top: Math.min(last.top, one.top), bottom: Math.max(last.bottom, one.bottom) });
    }
    else {
      lines.push(one);
    }
  }
  return lines;
}

/** What the stroke of an open tab leaves free all round. */
const FREE = 3;

/** The corners of a tab's paper, clockwise from the top left, from the shape that the stylesheet cuts it with. */
function cornersOf(shape: string, width: number, height: number) {
  const place = (text: string, size: number) => [...text.matchAll(/(- ?)?([\d.]+)(px|%)/g)].reduce((sum, [, less, n, unit]) => sum + (less ? -1 : 1) * Number(n) * (unit === '%' ? size / 100 : 1), 0);
  return [...shape.matchAll(/(calc\([^)]*\)|[\d.]+(?:px|%)) (calc\([^)]*\)|[\d.]+(?:px|%))/g)].map(([, x, y]) => [place(x, width), place(y, height)]);
}

/** The stroke of an open tab fills it, between the tab's own slanted edges. */
function fill(mark: Marked, tab: HTMLElement) {
  const { width, height } = tab.getBoundingClientRect();
  const corners = cornersOf(getComputedStyle(tab, '::after').clipPath, width, height);
  if (corners.length !== 4 || width < 28) {
    return '';
  }
  const [a, b, c, d] = corners.map(([x, y], i) => [x + (i % 3 ? -FREE : FREE), y + (i < 2 ? FREE : -FREE)]);
  const [wide, high] = [width - 2 * FREE, height - 2 * FREE];
  const into = (x: number, y: number) => [0, 1].map((n) => {
    const top = a[n] + (b[n] - a[n]) * x / wide;
    const foot = d[n] + (c[n] - d[n]) * x / wide;
    return top + (foot - top) * y / high;
  });
  return pictureOf(mark, width, height, hasPencil() ? pencilRing(wide, high, mark.key, 0, 0, into) : strokePath(wide, high, mark.key, undefined, 0, 0, 16, into));
}

/** The stroke as the picture of the heading's layer, which has this size. */
function pictureOf({ element }: Marked, width: number, height: number, path: string) {
  const ink = getComputedStyle(element).getPropertyValue('--marker-ink').trim();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none"><path fill="${ink}" d="${path}"/></svg>`;
}

/** The picture for a heading as it is now, or nothing when there is none to draw. */
function measure(mark: Marked) {
  const { element, key } = mark;
  const tab = element.closest<HTMLElement>('.kt-tab');
  if (tab) {
    return fill(mark, tab);
  }
  const box = element.getBoundingClientRect();
  const lines = linesOf(element, box);
  if (!lines.length) {
    return '';
  }
  const fontSize = Number.parseFloat(getComputedStyle(element).fontSize);
  if (hasPencil()) {
    // One ring goes around all lines of a heading
    const { left, right, edge } = ringRoom(fontSize);
    const [from, to] = [Math.min(...lines.map(line => line.left)), Math.max(...lines.map(line => line.right))];
    const [top, bottom] = [lines[0].top, lines[lines.length - 1].bottom];
    return pictureOf(mark, box.width + left + right, box.height + 2 * edge, pencilRing(to - from + left + right, bottom - top + 2 * edge, key, from, top));
  }
  const room = headingRoom(fontSize);
  const { left, right, edge } = room;
  // The picture is as large as the heading and the room around it, the same as its layer in the stylesheet.
  // Lines closer than their strokes are high share the space between them, so that each still has its own.
  const paths = lines.map((line, i) => {
    const above = lines[i - 1];
    const below = lines[i + 1];
    const top = above ? Math.max(line.top - edge, (above.bottom + line.top) / 2 + 0.5) : line.top - edge;
    const bottom = below ? Math.min(line.bottom + edge, (line.bottom + below.top) / 2 - 0.5) : line.bottom + edge;
    return strokePath(line.right - line.left + left + right, bottom - top, i ? `${key} line ${i}` : key, room, line.left, top + edge);
  });
  return pictureOf(mark, box.width + left + right, box.height + 2 * edge, paths.join(''));
}

// Some lookup tools have hundreds of headings, and all their strokes at once took seconds. So those further than a screen away wait here until somebody scrolls near.
const far = new Set<Marked>();

/** Measures all of them before it changes the first. One after the other, the browser would lay out the whole page again for each. */
function draw(marks: Marked[]) {
  const near = marks.filter((mark) => {
    const { top, bottom } = mark.element.getBoundingClientRect();
    const isNear = bottom > -window.innerHeight && top < 2 * window.innerHeight;
    far[isNear ? 'delete' : 'add'](mark);
    return isNear;
  });
  const pictures = near.map(measure);
  near.forEach((mark, i) => {
    const svg = pictures[i];
    if (svg && svg !== mark.drawn) {
      mark.drawn = svg;
      mark.element.style.setProperty('--marker-stroke', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
      // The letters are only dark once there is a stroke behind them
      mark.element.setAttribute('data-marker', '');
    }
  });
}

function find() {
  waiting = 0;
  const before = new Map(marked.map(mark => [mark.element, mark]));
  const near: ReturnType<typeof look>[] = [];
  marked = [];
  for (const element of document.querySelectorAll<HTMLElement>(CANDIDATES)) {
    if (!asks(element) || (element.parentElement && asks(element.parentElement))) {
      continue;
    }
    const key = pickStroke(element.textContent!.trim(), near.slice(-7));
    near.push(look(key));
    const mark = before.get(element) ?? { element, key, drawn: '' };
    mark.key = key;
    marked.push(mark);
    if (!before.delete(element)) {
      sizes?.observe(element);
      // A card that grows or shrinks moves the headings below it
      const card = element.closest('.kt-card');
      if (card) {
        sizes?.observe(card);
      }
    }
  }
  far.clear();
  draw(marked);
  for (const { element } of before.values()) {
    sizes?.unobserve(element);
    element.style.removeProperty('--marker-stroke');
    element.removeAttribute('data-marker');
  }
}

function later() {
  if (!waiting) {
    waiting = window.setTimeout(find, 60);
  }
}

/** Whether a change of the page can concern a heading. A counter that runs or a tooltip that shows doesn't. */
function concernsHeadings({ target, addedNodes, removedNodes }: MutationRecord) {
  const element = target instanceof Element ? target : target.parentElement;
  return !!element?.closest('[data-marker]') || [...addedNodes, ...removedNodes].some(node => node instanceof Element);
}

/** Starts drawing, and draws again when the page, the theme, the language or a heading's size changes. */
export function drawMarkerHeadings() {
  sizes = new ResizeObserver((seen) => {
    const changed = new Set(seen.map(({ target }) => target));
    draw(marked.filter(mark => far.has(mark) || changed.has(mark.element)));
  });
  new MutationObserver(later).observe(document.documentElement, { attributes: true, attributeFilter: ['data-kt-theme', 'data-kt-accent', 'lang', 'dir'] });
  new MutationObserver(changes => changes.some(concernsHeadings) && later()).observe(document.body, { childList: true, subtree: true, characterData: true });
  document.fonts.addEventListener('loadingdone', later);
  const catchUp = () => far.size && draw([...far]);
  document.addEventListener('scroll', catchUp, { capture: true, passive: true });
  window.addEventListener('resize', catchUp);
  find();
}
