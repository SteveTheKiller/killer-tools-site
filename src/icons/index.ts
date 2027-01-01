import { ref } from 'vue';
import icons from './killer-icons.json';

/** An icon from the Killer set. scripts/killer-icons.mjs has the list and brings new ones in. */
export type IconName = Exclude<keyof typeof icons, 'bug-search-legs'>;

export const FIELD = '-2 -2 20 20';

/** Whether the theme is a dark one, where white edges would glare. index.html has the class there before the first paint, and the style store keeps this right. */
export const silverIcons = ref(document.documentElement.classList.contains('dark'));

/** Whether the bars and menus are light on a dark page, where the icons on them keep their white edges. The style store sets it. */
export const whiteOnWindow = ref(false);

/** The drawing with its white edges in the silver of the logos, lighter at the top than at the foot. */
function inSilver(drawing: string) {
  return drawing
    .replace(/x1="0" y1="0" x2="16" y2="16"/g, 'x1="0" y1="0" x2="0" y2="16"')
    .replace(/#ffffff/g, '#c0c0c0')
    .replace(/#b4b4b4/g, '#808080')
    .replace(/#f1f1f1/g, '#b8b8b8');
}

const drawn = (name: keyof typeof icons, silver: boolean) => silver ? inSilver(icons[name]) : icons[name];

const images = new Map<string, string>();

/** The icon as the address of a picture. A page with a hundred drawings in it is slow to draw, one with a hundred pictures isn't. */
export function iconImage(name: IconName, silver = silverIcons.value) {
  const key = `${name} ${silver}`;
  let image = images.get(key);
  if (!image) {
    image = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${FIELD}" width="32" height="32">${drawn(name, silver)}</svg>`)}`;
    images.set(key, image);
  }
  return image;
}

/** The heart as a dark outline. On Light's paper the drawing's own white line can't be seen, and only its black middle would be left. */
export function heartOutline() {
  const [, line] = icons.heart.match(/ d="([^"]+)"/)!;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${FIELD}" width="32" height="32"><path fill="none" stroke="#24231C" stroke-width="1.7" stroke-linejoin="round" d="${line}"/></svg>`)}`;
}

/** CVE Lookup's bug has legs that can run. That only works with the drawing itself in the page. */
export const canRun = (name: IconName) => name === 'bug-search';

/**
 * What goes inside the running bug's <svg>, with color names of its own for each one on the page. It also runs where
 * animations are turned off in the system, as in the apps: it is small, and it stops when the pointer leaves.
 */
export function runnerMarkup(id: string, silver = silverIcons.value) {
  return drawn('bug-search-legs', silver)
    .replace('(prefers-reduced-motion: no-preference)', 'all')
    .replace(/ id="([\w-]+)"/g, ` id="${id}-$1"`)
    .replace(/url\(#([\w-]+)\)/g, `url(#${id}-$1)`);
}
