import type { SizeKind } from './real-sizes';
import { computed, ref } from 'vue';
import { DESKTOP, realSize } from './real-sizes';

const query = typeof window.matchMedia === 'function' ? window.matchMedia(`(min-width: ${DESKTOP}px)`) : undefined;
const desktop = ref(query?.matches ?? false);
query?.addEventListener?.('change', () => (desktop.value = query.matches));

export const isDesktop = computed(() => desktop.value);

/** True in the theme Exposure, where the accents are dark and the names in the logos white. The style store sets it. */
export const whiteNames = ref(false);

/** A size in script or on a component, the way the CSS gets it: as written on phones, the real one from 766px up. */
export function px(size: number, kind?: SizeKind): number {
  return desktop.value ? realSize(size, kind) : size;
}

/**
 * A small picture by its width ('w') or height ('h'): on desktop screens a file of exactly that size, or twice that.
 * scripts/small-pictures.py makes the files. A new picture or size has to go in its list.
 */
export function picture(source: string, size: number, by: 'w' | 'h' = 'w') {
  // The dark logos got a silver border under their old names, and browsers keep a picture for four hours
  const src = whiteNames.value ? source.replace('-whole-dark', '-whole-exposure') : source.replace(/-whole-dark\.png$/, '$&?v=2');
  if (!desktop.value) {
    return { src };
  }
  const [file, version] = src.split('?');
  const real = realSize(size);
  const at = (n: number) => `${file.replace(/\.png$/, `-${n}${by}.png`)}${version ? `?${version}` : ''}`;
  return { src: at(real), srcset: `${at(real)} 1x, ${at(real * 2)} 2x` };
}
