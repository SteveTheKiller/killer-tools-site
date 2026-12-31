import { hash, random as numbers } from './marker-stroke';

// The shape of the large cards. Small ones are plain quads, which the stylesheet cuts (kt-cut-paper.css), and so are the cards
// of a long list. A large one has a turn in about half of its sides, the way scissors go. Where it turns goes along with the
// card's size, and how far is in pixels. Every point lies inside the card, so nothing moves and no card reaches its neighbor.

/** From here on a card is large. */
const LARGE = 340;
/** A side needs this much for a turn, and more than the second for two. */
const ONE_TURN = 150;
const TWO_TURNS = 560;

/** One side's points from corner to corner: how far along as a share, and how far in, in pixels. */
type Side = [number, number][];

function sideOf(random: () => number, turned: boolean, length: number, deepest: number): Side {
  const between = (from: number, to: number) => from + random() * (to - from);
  if (!turned) {
    const slant = between(2, 5);
    const start = between(0, 1);
    return random() < 0.5 ? [[0, start], [1, start + slant]] : [[0, start + slant], [1, start]];
  }
  const out = random() < 0.5;
  if (length > TWO_TURNS && random() < 0.6) {
    // One in and one out, around the straight line between the corners
    const line = between(3.8, 4.2);
    const [first, second] = [between(3, deepest - 4.2), -between(3, 3.8)];
    const [a, b] = out ? [second, first] : [first, second];
    return [[0, line], [between(0.2, 0.42), line + a], [between(0.58, 0.8), line + b], [1, line]];
  }
  const at = between(0.2, 0.8);
  if (out) {
    const depth = between(3, Math.min(6, deepest - 1.5));
    const [start, end] = [depth + between(0, 1.5), depth + between(0, 1.5)];
    return [[0, start], [at, start + (end - start) * at - depth], [1, end]];
  }
  const [start, end] = [between(0, 2), between(0, 2)];
  return [[0, start], [at, start + (end - start) * at + between(3, Math.min(6, deepest - 2))], [1, end]];
}

/** The shape of the card in this place of the site, or nothing for a small one. A flat top is for a page under its tabs. */
export function cardShape(width: number, height: number, place: string, flatTop = false) {
  if (width < LARGE) {
    return undefined;
  }
  const random = numbers(hash(place));
  const lengths = [width, height, width, height];
  // The sides that turn: half of those that can
  const order = [0, 1, 2, 3].map(side => ({ side, rank: random() })).sort((a, b) => a.rank - b.rank).map(({ side }) => side).filter(side => lengths[side] > ONE_TURN && !(flatTop && side === 0));
  const turned = new Set(order.slice(0, Math.max(1, Math.round(order.length / 2))));
  // The sides leave less room than the top and the foot, because words start closer to them
  const sides = lengths.map((length, side): Side => flatTop && side === 0 ? [[0, 0], [1, 0]] : sideOf(random, turned.has(side), length, side % 2 ? 7.6 : 9));

  const px = (value: number) => `${Math.round(value * 100) / 100}px`;
  const far = (value: number) => `calc(100% - ${px(value)})`;
  const share = (value: number) => `${Math.round(value * 1000) / 10}%`;
  const [top, right, foot, left] = sides;
  const end = (side: Side) => side[side.length - 1][1];
  const inner = (side: Side) => side.slice(1, -1);
  return `polygon(${[
    [px(left[0][1]), px(top[0][1])],
    ...inner(top).map(([at, by]) => [share(at), px(by)]),
    [far(right[0][1]), px(end(top))],
    ...inner(right).map(([at, by]) => [far(by), share(at)]),
    [far(end(right)), far(end(foot))],
    ...inner(foot).reverse().map(([at, by]) => [share(at), far(by)]),
    [px(end(left)), far(foot[0][1])],
    ...inner(left).reverse().map(([at, by]) => [px(by), share(at)]),
  ].map(point => point.join(' ')).join(', ')})`;
}

const CARDS = ':is(.kt-card, .kt-terminal):not(.kt-cut-face)';
/** More cards than this beside each other are a list. */
const LIST = 8;

const places = new WeakMap<Element, string>();
/** They stay lists when a search leaves only a few of their cards. */
const lists = new WeakSet<Element>();
let page = '';
let count = 0;
let waiting = 0;
let seen: ResizeObserver | undefined;

function find() {
  waiting = 0;
  if (page !== location.pathname) {
    page = location.pathname;
    count = 0;
  }
  const all = [...document.querySelectorAll<HTMLElement>(CARDS)];
  const beside = new Map<Element, number>();
  all.forEach(card => beside.set(card.parentElement!, (beside.get(card.parentElement!) ?? 0) + 1));
  beside.forEach((many, parent) => many > LIST && lists.add(parent));
  const cards = all.filter(card => !lists.has(card.parentElement!));
  // All sizes first, then all shapes, so the page is laid out once
  const sizes = cards.map(card => [card.offsetWidth, card.offsetHeight]);
  cards.forEach((card, i) => {
    const [width, height] = sizes[i];
    if (!width) {
      return;
    }
    if (!places.has(card)) {
      places.set(card, `${page} ${count++}`);
    }
    const shape = cardShape(width, height, places.get(card)!, card.classList.contains('kt-tab-page')) ?? '';
    if (card.style.getPropertyValue('--card-shape') !== shape) {
      card.style.setProperty('--card-shape', shape);
      card.toggleAttribute('data-turns', !!shape);
    }
    seen?.observe(card);
  });
}

function later() {
  if (!waiting) {
    waiting = window.setTimeout(find, 60);
  }
}

/** Cuts the large cards, and again when the page or a card's size changes. */
export function cutLargeCards() {
  seen = new ResizeObserver(later);
  new MutationObserver(changes => changes.some(({ addedNodes }) => [...addedNodes].some(node => node instanceof HTMLElement && (node.matches(CARDS) || node.querySelector(CARDS)))) && later())
    .observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', later);
  find();
}
