import type { EightTheme } from '@/eight-colors';
import type { KtAccentKey, KtThemeKey } from '@/themes';
// The build reads this through first-look.ts, where @ isn't known
import { eightLook, isEight } from '../eight-colors';
import { exposure, EXPOSURE_ACCENT } from '../exposure';

// Text boxes and dropdown fields cut from paper (Controls/CutFace.cs in KillerUI). A field has no layers of its own to draw
// on as a button has, so it is clipped to its cut and the thin line along the cut is a picture in its background. In such a
// picture a line can run from corner to corner whatever the field's size is, so one picture fits them all.

// How far each corner stands inside the field, in pixels: x and y, clockwise from the top left
const CUTS = [
  [0, 1, 2, 0, 0, 1.5, 1.5, 0],
  [1.5, 0, 0, 1.5, 1.5, 0, 0, 1],
  [2, 1.5, 0, 0, 1, 1, 0, 0],
];

/** The fill, and the line at rest and under the pointer: the kit's TextFieldBrush, InputBorderBrush and InputHoverBrush. */
const FIELDS: Record<Exclude<KtThemeKey, 'exposure' | EightTheme>, [fill: string, line: string, hover: string]> = {
  black: ['#0e0e0e', '#282828', '#aaaaaa'],
  dark: ['#101010', '#2e2e2e', '#707070'],
  light: ['#f2f2f2', '#8a8a8a', '#5e5e5e'],
  trashpolka: ['#000000', '#2e2e2e', '#707070'],
  ectoplasm: ['', '#096366', '#ead900'],
  decay: ['', '#5c554c', '#c2b280'],
  malaise: ['', '#394742', '#c2b280'],
  delirium: ['', '#5c527d', '#f29200'],
};

function clip([ax, ay, bx, by, cx, cy, dx, dy]: number[]) {
  return `polygon(${ax}PX ${ay}PX, calc(100% - ${bx}PX) ${by}PX, calc(100% - ${cx}PX) calc(100% - ${cy}PX), ${dx}PX calc(100% - ${dy}PX))`;
}

// Each line lies on the edge itself, and the clip takes its outer half away. The picture snaps to whole pixels and the
// clip doesn't, so up to half a pixel more of a line can be lost. That shows in Light, where the lines are wider for it.
function picture([ax, ay, bx, by, cx, cy, dx, dy]: number[], color: string, width: number) {
  const right = `<svg x="100%" width="1" height="100%" overflow="visible"><line x1="${-bx}" y1="0" x2="${-cx}" y2="100%"/></svg>`;
  const bottom = `<svg y="100%" width="100%" height="1" overflow="visible"><line x1="0" y1="${-dy}" x2="100%" y2="${-cy}"/></svg>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" stroke="${color}" stroke-width="${width}"><line x1="0" y1="${ay}" x2="100%" y2="${by}"/><line x1="${ax}" y1="0" x2="${dx}" y2="100%"/>${right}${bottom}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * The variables that .kt-field in kt-cut-paper.css draws with. A theme with a field color of its own gives it here.
 * An empty check box has the same fill and the same line, from --kt-input and --kt-field-line.
 */
export function fieldVars(theme: KtThemeKey, focus: string, own?: string | null, accent?: KtAccentKey | ''): Record<string, string> {
  const whole = isEight(theme) ? eightLook(theme, accent) : exposure[accent || EXPOSURE_ACCENT];
  const [fill, line, hover] = theme === 'exposure' || isEight(theme) ? ['', whole.line, whole.lineHover] : FIELDS[theme];
  const vars = lineVars(fill || own || '#101010', line, hover, focus, theme === 'light' ? 3 : 2);
  CUTS.forEach((cut, i) => {
    vars[`--field-cut-${i + 1}`] = clip(cut);
  });
  return vars;
}

/** The same without the cuts, which every field has. */
export function lineVars(fill: string, line: string, hover: string, focus: string, width = 2): Record<string, string> {
  const vars: Record<string, string> = { '--kt-input': fill, '--kt-field-line': line };
  CUTS.forEach((cut, i) => {
    vars[`--field-line-${i + 1}`] = picture(cut, line, width);
    vars[`--field-hover-${i + 1}`] = picture(cut, hover, width);
    vars[`--field-focus-${i + 1}`] = picture(cut, focus, width);
    vars[`--field-error-${i + 1}`] = picture(cut, '#d6453d', width);
  });
  return vars;
}
