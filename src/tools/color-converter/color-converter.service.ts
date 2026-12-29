import { colord, extend } from 'colord';
import cmykPlugin from 'colord/plugins/cmyk';
import hwbPlugin from 'colord/plugins/hwb';
import lchPlugin from 'colord/plugins/lch';
import namesPlugin from 'colord/plugins/names';

extend([cmykPlugin, hwbPlugin, namesPlugin, lchPlugin]);

// The color package rounds a hex color's transparency to two decimals, which turns #11223344 into #11223345.
// A third decimal gives the same color back.
export function parseColor(value: string) {
  const color = colord(value);
  const digits = /^#([0-9a-f]{4}|[0-9a-f]{8})$/i.exec(value.trim())?.[1];
  if (!digits) {
    return color;
  }
  const written = Number.parseInt(digits.length === 4 ? digits[3].repeat(2) : digits.slice(6), 16);
  return Math.round(color.alpha() * 255) === written ? color : color.alpha(written / 255);
}
