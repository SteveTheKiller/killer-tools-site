import type { KtThemeKey } from '@/themes';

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
const FIELDS: Record<KtThemeKey, [fill: string, line: string, hover: string]> = {
  black: ['#0e0e0e', '#282828', '#aaaaaa'],
  dark: ['#101010', '#2e2e2e', '#707070'],
  light: ['#f2f2f2', '#a8a8a8', '#8a8a8a'],
  trashpolka: ['#000000', '#2e2e2e', '#707070'],
  blood: ['', '#633030', '#a8434f'],
  greed: ['', '#0f4a30', '#2a7a52'],
  cyanotic: ['', '#183450', '#2f6f9c'],
  ectoplasm: ['', '#096366', '#ead900'],
  decay: ['', '#5c554c', '#c2b280'],
  malaise: ['', '#394742', '#c2b280'],
  sepulchre: ['', '#4d3d2b', '#8ccac8'],
  delirium: ['', '#5c527d', '#f29200'],
  mourning: ['', '#756b79', '#f9f871'],
};

function clip([ax, ay, bx, by, cx, cy, dx, dy]: number[]) {
  return `polygon(${ax}PX ${ay}PX, calc(100% - ${bx}PX) ${by}PX, calc(100% - ${cx}PX) calc(100% - ${cy}PX), ${dx}PX calc(100% - ${dy}PX))`;
}

// Each line lies on the edge itself and is two pixels wide, and the clip takes its outer half away
function picture([ax, ay, bx, by, cx, cy, dx, dy]: number[], color: string) {
  const right = `<svg x="100%" width="1" height="100%" overflow="visible"><line x1="${-bx}" y1="0" x2="${-cx}" y2="100%"/></svg>`;
  const bottom = `<svg y="100%" width="100%" height="1" overflow="visible"><line x1="0" y1="${-dy}" x2="100%" y2="${-cy}"/></svg>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" stroke="${color}" stroke-width="2"><line x1="0" y1="${ay}" x2="100%" y2="${by}"/><line x1="${ax}" y1="0" x2="${dx}" y2="100%"/>${right}${bottom}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** The variables that .kt-field in kt-cut-paper.css draws with. A theme with a field color of its own gives it here. */
export function fieldVars(theme: KtThemeKey, focus: string, own?: string | null): Record<string, string> {
  const [fill, line, hover] = FIELDS[theme];
  const vars: Record<string, string> = { '--kt-input': fill || own || '#101010' };
  CUTS.forEach((cut, i) => {
    vars[`--field-cut-${i + 1}`] = clip(cut);
    vars[`--field-line-${i + 1}`] = picture(cut, line);
    vars[`--field-hover-${i + 1}`] = picture(cut, hover);
    vars[`--field-focus-${i + 1}`] = picture(cut, focus);
    vars[`--field-error-${i + 1}`] = picture(cut, '#d6453d');
  });
  return vars;
}
