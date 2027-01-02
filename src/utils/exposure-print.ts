import type { KtAccentKey } from '@/themes';
import { exposure } from '@/exposure';

// The print of a film's rim in the top and the bottom bar and the row of film holes in the sidebar, ported from KillerUI
// (Controls/FilmCalm.cs, with its numbers). Both are only where nothing is read or clicked.

export interface Box { left: number, right: number, top: number, bottom: number }
type Span = [from: number, to: number];

const round = (n: number) => +n.toFixed(2);
const meet = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** A color of the film in the accent's hue, as bright and as strong as it is in rust. */
function hued(accent: KtAccentKey, color: number[], alpha: number) {
  const fill = [1, 3, 5].map(at => Number.parseInt(exposure[accent].fill.slice(at, at + 2), 16));
  const bright = Math.max(...color);
  const strong = (bright - Math.min(...color)) / bright;
  const least = Math.min(...fill);
  const spread = Math.max(1, Math.max(...fill) - least);
  return `fill="rgb(${fill.map(of => Math.round(bright * (1 - strong * (1 - (of - least) / spread)))).join(',')})" fill-opacity="${round(alpha / 255)}"`;
}

// ── The print in the bars ──

const LEAST = 45;
const MOST = 90;
/** What the light at the window's right side takes. */
const LIGHT = 46;
/** How high the bar is that the numbers are for. */
const BAR = 34;
// A group is the film's name, an arrow with the frame's number, and a barcode
const GROUP = 184;
const ARROW = 78.4;
const NUMBER = 89.6;
const CODE = 120;
const CODE_WIDE = 44;
const WHOLE = CODE + CODE_WIDE;
const FILM_WIDE = 38.9;
/** This site sets Killer Sans 10 percent larger. */
const SET = 1.1;

const numberWide = (group: number) => NUMBER - ARROW + (group % 2 ? 15.6 : 9.3);

interface Dark { from: number, to: number, before: number, after: number }

/** Where the film is dark because something is there, and how far it fades at each side. */
function darkIn(width: number, taken: Span[], wanted: number) {
  const spans: Span[] = [];
  for (const [left, right] of [...taken].sort((a, b) => a[0] - b[0])) {
    const [from, to] = [Math.max(0, Math.floor(left) - 6), Math.min(width, Math.ceil(right) + 6)];
    const last = spans[spans.length - 1];
    if (last && from - last[1] < 3 * LEAST) {
      last[1] = Math.max(last[1], to);
    }
    else {
      spans.push([from, to]);
    }
  }
  const ends = spans.map(([from, to]) => [from < 2 * LEAST ? 0 : from, width - to < 2 * LEAST ? width : to]);
  // The fades are short where a whole group wouldn't fit between the long ones
  const soft = (free: number) => {
    const long = Math.max(LEAST, Math.min(MOST, free / 3));
    return free - 1.5 * long < wanted ? LEAST : long;
  };
  return ends.map(([from, to], i): Dark => ({
    from,
    to,
    before: from ? soft(from - (ends[i - 1]?.[1] ?? 0)) : 0,
    after: to < width ? soft((ends[i + 1]?.[0] ?? width) - to) : 0,
  }));
}

/** The print for a bar, as the inside of an SVG. Its line is at `middle`. */
export function edgePrint(accent: KtAccentKey, width: number, height: number, middle: number, taken: Span[]) {
  // The bottom bar is lower, and smaller letters couldn't be read there
  const size = Math.max(1, height / BAR);
  const dark = darkIn(width, taken, WHOLE * size);
  const clear = (x: number) => Math.min(1, ...dark.map(({ from, to, before, after }) => {
    const away = x < from ? (from - x) / before : x > to ? (x - to) / after : 0;
    return away >= 1 ? 1 : away * away * (3 - 2 * away);
  }));
  const pieces: string[] = [];
  let group = 0;

  const put = (x: number, wide: number, end: number, draw: (ink: (alpha: number) => string) => string) => {
    const right = x + wide * size;
    if (right <= end) {
      const strength = Math.min(clear(x), clear(right));
      pieces.push(`<g data-piece="" transform="translate(${round(x)} ${round(middle)}) scale(${round(size)})">${draw(alpha => hued(accent, [226, 108, 34], alpha * strength))}</g>`);
    }
  };
  const words = (text: string, x: number, high: number, font: number, ink: string) => `<text x="${round(x)}" y="${high / 2}" font-size="${round(font / SET)}" ${ink}>${text}</text>`;
  const name = (x: number, end: number) => put(x, FILM_WIDE, end, ink => words('KILLER 400', -0.7, 5.2, 10.4, ink(150)));
  const frame = (x: number, end: number) => {
    const text = `${21 + group % 16}${group % 2 ? 'A' : ''}`;
    put(x, numberWide(group), end, ink => `<path d="M0-4.8 7.2 0 0 4.8Z" ${ink(150)}/>${words(text, NUMBER - ARROW - 0.7, 6, 12, ink(170))}`);
  };
  const code = (x: number, end: number) => {
    // The same bars for a frame every time
    let next = Math.imul(group + 5, 2654435761) >>> 0;
    const of = (...widths: number[]) => {
      next = (Math.imul(next, 1664525) + 1013904223) >>> 0;
      return widths[(next >>> 16) % widths.length];
    };
    let bars = '';
    for (let at = 0; at < CODE_WIDE - 1;) {
      const bar = Math.min(of(1.2, 2.4, 3.6), CODE_WIDE - at);
      bars += `M${round(at)}-5.6h${round(bar)}v11.2h-${round(bar)}Z`;
      at += bar + of(1.2, 2.4);
    }
    put(x, CODE_WIDE, end, ink => `<path d="${bars}" ${ink(135)}/>`);
  };

  for (let i = 0; i <= dark.length; i++) {
    const [left, right] = [dark[i - 1], dark[i]];
    if ((right && right.from <= 0) || (left && left.to >= width)) {
      continue;
    }
    // The pieces begin where the film is nearly clear again
    const from = left ? left.to + 0.75 * left.after : 16;
    const to = right ? right.from - 0.75 * right.before : width - LIGHT;
    // Where not even one group has room, the name stands in the middle, with the number if that fits. Nothing stands there without the name.
    if (to - from < WHOLE * size) {
      const wide = [ARROW + numberWide(group), FILM_WIDE].find(wide => wide * size <= to - from);
      if (wide) {
        const x = (from + to - wide * size) / 2;
        name(x, to);
        if (wide > FILM_WIDE) {
          frame(x + ARROW * size, to);
        }
        group++;
      }
      continue;
    }
    for (let x = from; x < to; x += GROUP * size, group++) {
      name(x, to);
      frame(x + ARROW * size, to);
      code(x + CODE * size, to);
    }
  }
  return pieces.join('');
}

// ── The holes in the sidebar ──

const STRIP = 36;
const STEP = 41;
const SOFT = 30;

/** Letters of 5 by 7 dots, two digits for each row. */
const LETTERS: Record<string, string> = {
  0: '0E11131519110E',
  2: '0E11010204081F',
  3: '1F02040201110E',
  4: '02060A121F0202',
  A: '0E11111F111111',
  E: '1F10101E10101F',
  F: '1F10101E101010',
  I: '0E04040404040E',
  K: '11121418141211',
  L: '1010101010101F',
  M: '111B1515111111',
  R: '1E11111E141211',
  S: '0F10100E01011E',
  T: '1F040404040404',
  Y: '11110A04040404',
};
const DOT = 0.7;
const lengthOf = (words: string) => (words.length * 7 - 2) * DOT;

/** The film's print, standing sideways. */
function dots(words: string) {
  const all = lengthOf(words);
  let path = '';
  [...words].forEach((letter, i) => (LETTERS[letter]?.match(/../g) ?? []).forEach((line, row) => {
    for (const { 0: run, index } of Number.parseInt(line, 16).toString(2).padStart(5, '0').matchAll(/1+/g)) {
      const far = round(run.length * DOT);
      path += `M${round(row * DOT)} ${round(all - (i * 7 + index) * DOT - far)}h${DOT}v${far}h-${DOT}Z`;
    }
  }));
  return path;
}

export interface Side {
  /** Where the page begins, and on which side of it the sidebar is: -1 is the left. */
  edge: number
  way: -1 | 1
  top: number
  bottom: number
  /** What is read or clicked, and the rows of the list. The print stays out of the rows too. */
  words: Box[]
  rows: Box[]
}

/** The row of holes along the page with its print, as the inside of an SVG. */
export function filmHoles(accent: KtAccentKey, { edge, way, top, bottom, words, rows }: Side) {
  const near = Math.min(edge, edge + way * STRIP);
  const middle = edge + way * 18.4;
  const row: Box = { left: way < 0 ? edge - 30 : edge + 6, right: way < 0 ? edge - 6 : edge + 30, top, bottom };
  const runs: { from: number, to: number, fadesTop: boolean, fadesFoot: boolean }[] = [];
  let from = top;
  let fadesTop = false;
  for (const thing of [...words.filter(box => meet(box, row)).sort((a, b) => a.top - b.top), undefined]) {
    const to = Math.min(bottom, thing ? thing.top - 8 : bottom);
    if (to - from >= 3 * STEP) {
      runs.push({ from, to, fadesTop, fadesFoot: !!thing });
    }
    if (thing && thing.bottom + 8 > from) {
      from = thing.bottom + 8;
      fadesTop = true;
    }
  }

  let drawn = '';
  runs.forEach(({ from, to, fadesTop, fadesFoot }, i) => {
    const high = round(to - from);
    const part = Math.min(0.5, SOFT / high);
    const stop = (at: number, seen: boolean) => `<stop offset="${round(at)}" stop-color="#fff" stop-opacity="${seen ? 1 : 0}"/>`;
    const at = `y="${round(from)}" height="${high}"`;
    drawn += `<linearGradient id="kt-film-fade-${i}" x2="0" y2="1">${stop(0, !fadesTop)}${stop(part, true)}${stop(1 - part, true)}${stop(1, !fadesFoot)}</linearGradient>`
      + `<mask id="kt-film-mask-${i}" maskUnits="userSpaceOnUse" x="${near}" width="${STRIP}" ${at}><rect x="${near}" width="${STRIP}" ${at} fill="url(#kt-film-fade-${i})"/></mask>`
      + `<g mask="url(#kt-film-mask-${i})"><rect x="${near}" width="${STRIP}" ${at} ${hued(accent, [120, 66, 38], 34)}/>`
      + `<rect x="${way < 0 ? near : near + STRIP - 1}" width="1" ${at} ${hued(accent, [190, 110, 62], 60)}/></g>`;
    for (let y = top + 8; y + 24 < to; y += STEP) {
      const strength = Math.min(1, fadesTop ? (y - from) / SOFT : 1, fadesFoot ? (to - y - 24) / SOFT : 1);
      if (y >= from && strength >= 0.6) {
        drawn += `<g data-piece="" opacity="${round(strength)}"><rect x="${round(middle - 9.8)}" y="${round(y - 0.8)}" width="19.6" height="25.6" rx="4.8" ${hued(accent, [150, 84, 48], 105)}/>`
          + `<rect x="${round(middle - 9)}" y="${round(y)}" width="18" height="24" rx="4" fill="#070403" fill-opacity=".96"/></g>`;
      }
    }
  });
  for (const [text, down] of [['KILLER 400', 264], ['23A', 400], ['SAFETY FILM', 472]] as const) {
    const x = way < 0 ? edge - STRIP - 14 : edge + STRIP + 9;
    const y = top + down;
    const place: Box = { left: x - 2, right: x + 7, top: y - 6, bottom: y + lengthOf(text) + 6 };
    if (runs.some(run => place.top > run.from && place.bottom < run.to) && ![...words, ...rows].some(box => meet(box, place))) {
      drawn += `<path data-piece="" transform="translate(${round(x)} ${round(y)})" d="${dots(text)}" ${hued(accent, [214, 104, 34], 150)}/>`;
    }
  }
  return drawn;
}
