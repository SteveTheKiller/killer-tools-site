import icons from './killer-icons.json';

/** An icon from the Killer set. scripts/killer-icons.mjs has the list and brings new ones in. */
export type IconName = Exclude<keyof typeof icons, 'bug-search-legs'>;

export const FIELD = '-2 -2 20 20';

const images = new Map<IconName, string>();

/** The icon as the address of a picture. A page with a hundred drawings in it is slow to draw, one with a hundred pictures isn't. */
export function iconImage(name: IconName) {
  let image = images.get(name);
  if (!image) {
    image = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${FIELD}" width="32" height="32">${icons[name]}</svg>`)}`;
    images.set(name, image);
  }
  return image;
}

/** CVE Lookup's bug has legs that can run. That only works with the drawing itself in the page. */
export const canRun = (name: IconName) => name === 'bug-search';

/** What goes inside the running bug's <svg>, with color names of its own for each one on the page. */
export function runnerMarkup(id: string) {
  return icons['bug-search-legs']
    .replace(/ id="([\w-]+)"/g, ` id="${id}-$1"`)
    .replace(/url\(#([\w-]+)\)/g, `url(#${id}-$1)`);
}
