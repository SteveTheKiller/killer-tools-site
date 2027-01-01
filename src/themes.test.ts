import { describe, expect, it } from 'vitest';
import { eightRules, hasLightWindow } from './eight-colors';
import { accentSwatch, buildOverridesFor, ktAccents, ktThemes, mainButtonVars, selectionVars, windowVars } from './themes';

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(at => Number.parseInt(hex.slice(at, at + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(one: string, two: string) {
  const [light, dark] = [luminance(one), luminance(two)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

const looks = ktThemes.flatMap(({ key }) => Object.keys(ktAccents[key as 'dark'] ?? { '': '' }).map(accent => [key, accent as 'red'] as const));

const parts = (hex: string) => [1, 3, 5].map(at => Number.parseInt(hex.slice(at, at + 2), 16));

// A color in CIE Lab, where a step of one size looks about the same everywhere
function lab(hex: string) {
  const [r, g, b] = parts(hex).map(part => part / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const [x, y, z] = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505,
    0.2126 * r + 0.7152 * g + 0.0722 * b,
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089,
  ].map(v => v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const apart = (one: string, two: string) => Math.hypot(...lab(one).map((part, i) => part - lab(two)[i]));

it('lists the themes with accents first', () => {
  // Exposure comes after Trash Polka once it is out
  expect(ktThemes.map(({ key }) => key).filter(key => key !== 'exposure')).toEqual(['dark', 'light', 'black', 'trashpolka', 'bruised', 'mourning', 'delirium', 'sepulchre', 'decay']);
});

it('shows Sepulchre\'s colors in the accent bar as its selection, and Bruised\'s as the color itself', () => {
  expect(accentSwatch('sepulchre', 'teal')).toBe('linear-gradient(#487074, #204a4d)');
  expect(accentSwatch('sepulchre', 'yellow')).toBe('linear-gradient(#edd14d, #cead26)');
  expect(accentSwatch('bruised', 'red')).toBe('#cc1a2b');
});

it('gives Sepulchre\'s gray buttons and table headers paper in its own color', () => {
  const rules = eightRules().split('\n');
  const teal = rules.find(rule => rule.startsWith('html[data-kt-theme=\'sepulchre\'] {'))!;
  const magenta = rules.find(rule => rule.startsWith('html[data-kt-theme=\'sepulchre\'][data-kt-accent=\'magenta\'] {'))!;
  expect(teal).toContain(' --kt-gray: linear-gradient(#8fa9a8, #768b8a); --kt-gray-hover: linear-gradient(#b0d1cf, #96b2b1); --kt-gray-pressed: linear-gradient(#7e9594, #657877);');
  expect(magenta).toContain(' --kt-gray: linear-gradient(#bd9bae, #9b7f8e);');
  expect(rules.filter(rule => rule.includes('bruised') && rule.includes('--kt-gray'))).toEqual([]);
});

describe('mourning', () => {
  const COLORS = Object.keys(ktAccents.mourning) as ('red' | 'purple')[];
  const values = (rule: string) => Object.fromEntries([...rule.matchAll(/(--[\w-]+): ([^;]+);/g)].map(([, name, value]) => [name, value]));
  const rulesOf = (color: string) => {
    const html = `html[data-kt-theme='mourning']${color === 'purple' ? '' : `[data-kt-accent='${color}']`}`;
    const rules = eightRules().split('\n');
    return { page: values(rules.find(rule => rule.startsWith(`${html} {`))!), window: values(rules.find(rule => rule.startsWith(`${html} :where(`))!) };
  };

  it('has light bars and menus around a dark page, and in lavender they are dark too', () => {
    expect(rulesOf('red').page).toMatchObject({ '--kt-bg': '#5e5455', '--kt-modal': '#463d3f', '--kt-chrome': '#d197a1', '--kt-accent': '#b0f2f2' });
    expect(rulesOf('red').window).toMatchObject({ '--kt-modal': '#d1a5ac', '--kt-accent': '#003e3e', '--marker-ink': '#b0f2f2', '--kt-window-text': '#2a181b' });
    expect(rulesOf('purple').page).toMatchObject({ '--kt-bg': '#5f5c66', '--kt-modal': '#46444c', '--kt-chrome': '#69607c', '--kt-accent': '#ffb199' });
    expect(rulesOf('purple').window).toMatchObject({ '--kt-modal': '#574e69', '--kt-window-text': '#ffffff' });
    expect(COLORS.filter(color => hasLightWindow('mourning', color))).toEqual(['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'magenta']);
    expect([hasLightWindow('mourning', ''), hasLightWindow('bruised', 'red'), hasLightWindow('light', 'red')]).toEqual([false, false, false]);
  });

  it.each(COLORS)('is easy to read in %s, on the bars, in the menus and on the page', (color) => {
    const { page, window } = rulesOf(color);
    for (const ground of [page['--kt-chrome'], window['--kt-modal'], window['--kt-menu-hover']]) {
      expect(contrast(window['--kt-window-text'], ground), ground).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(window['--kt-rail-text'], page['--kt-chrome'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(window['--kt-accent-text'], page['--kt-chrome'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(window['--kt-accent-text'], window['--kt-modal'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(page['--kt-accent-text'], page['--kt-bg'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(page['--kt-accent'], page['--kt-modal'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(windowVars('mourning', color)['--window-selection-text'], windowVars('mourning', color)['--window-selection'].match(/#\w{6}/g)![1])).toBeGreaterThanOrEqual(4.5);
  });

  it('has table headers in the color of its bars, and gray buttons a tone deeper', () => {
    expect(rulesOf('red').page).toMatchObject({ '--kt-gray': 'linear-gradient(#ce8c97, #a8727b)', '--kt-head': 'linear-gradient(#e4a5af, #be8993)' });
    expect(rulesOf('purple').page).toMatchObject({ '--kt-gray': 'linear-gradient(#beb2d5, #9e94b1)', '--kt-head': 'linear-gradient(#beb2d5, #9e94b1)' });
  });

  it('shows the paper of its table headers in the accent bar', () => {
    expect(accentSwatch('mourning', 'red')).toBe('linear-gradient(#d197a1, #af7e87)');
    expect(accentSwatch('mourning', 'purple')).toBe('linear-gradient(#aea3c3, #9288a3)');
  });
});

describe('delirium', () => {
  const ruleOf = (color: string) => eightRules().split('\n').find(rule => rule.startsWith(`html[data-kt-theme='delirium']${color === 'red' ? '' : `[data-kt-accent='${color}']`} {`))!;

  it.each([
    // Delirium and Malaise as they were, and Ectoplasm with another end of its bars and lighter words on them
    ['red', '--kt-bg: #343344; --kt-chrome: #3e3c50; --kt-chrome-bg: linear-gradient(90deg, #641d25 0%, #2f2853 100%); --kt-chrome-border: #5c527d; --kt-panel: #343344; --kt-modal: #24212b; --kt-menu-border: #5c527d; --kt-menu-hover: #9c630e; --kt-accent: #f29200; --kt-accent-2: #b47009; --kt-accent-sel: #cf1020; --kt-accent-rgb: 242, 146, 0; --kt-rail-text: #b4b6b1;'],
    ['teal', '--kt-bg: #303638; --kt-chrome: #3f4947; --kt-chrome-bg: linear-gradient(90deg, #563343 0%, #365b58 100%); --kt-chrome-border: #394742; --kt-panel: #303638; --kt-modal: #171c1d; --kt-menu-border: #394742; --kt-menu-hover: #6b705c; --kt-accent: #ffb199; --kt-accent-2: #e85e80; --kt-accent-sel: #365b58; --kt-accent-rgb: 255, 177, 153; --kt-rail-text: #b6ad9e;'],
    ['purple', '--kt-bg: #293c3f; --kt-chrome: #314548; --kt-chrome-bg: linear-gradient(90deg, #5e1764 0%, #004a4c 100%); --kt-chrome-border: #096366; --kt-panel: #293c3f; --kt-modal: #1c292b; --kt-menu-border: #526466; --kt-menu-hover: #ead900; --kt-accent: #ead900; --kt-accent-2: #beb109; --kt-accent-sel: rgba(234, 217, 0, 0.42); --kt-accent-rgb: 234, 217, 0; --kt-rail-text: #d4d6d1;'],
    // One of the new ones
    ['orange', '--kt-bg: #2b3546; --kt-chrome: #343e50; --kt-chrome-bg: linear-gradient(90deg, #6e3a0c 0%, #182c52 100%); --kt-chrome-border: #4a5b78; --kt-panel: #2b3546; --kt-modal: #1b222e; --kt-menu-border: #4a5b78; --kt-menu-hover: #00625b; --kt-accent: #35d3c6; --kt-accent-2: #00998f; --kt-accent-sel: #aa6632; --kt-accent-rgb: 53, 211, 198; --kt-rail-text: #c0c2bd;'],
  ])('has its page and its bars in %s', (color, values) => {
    expect(ruleOf(color)).toContain(`{ ${values}`);
    // Its buttons and table headers stay gray
    expect(ruleOf(color)).not.toContain('--kt-gray');
  });

  it('shows the two colors of its window in the accent bar, from top to bottom', () => {
    expect(accentSwatch('delirium', 'orange')).toBe('linear-gradient(#6e3a0c, #182c52)');
    expect(accentSwatch('delirium', 'teal')).toBe('linear-gradient(#563343, #365b58)');
    expect(accentSwatch('delirium', 'purple')).toBe('linear-gradient(#5e1764, #004a4c)');
  });

  it('has the accent of each color in its controls and selected rows', () => {
    expect(buildOverridesFor('delirium', 'teal').common).toMatchObject({ primaryColor: '#ffb199FF', primaryColorHover: '#ff8f6eFF', primaryColorPressed: '#e85e80FF', bodyColor: '#303638' });
    expect(buildOverridesFor('delirium', 'purple').common).toMatchObject({ primaryColor: '#ead900FF', primaryColorHover: '#eddf29FF', primaryColorPressed: '#beb109FF', bodyColor: '#293c3f' });
    expect(buildOverridesFor('delirium', 'magenta').common).toMatchObject({ primaryColor: '#c6f135FF', primaryColorHover: '#b6e010FF', primaryColorPressed: '#94b700FF', bodyColor: '#373a2c' });
    expect(selectionVars('delirium', 'red')).toMatchObject({ '--kt-selection': 'linear-gradient(#ea991e, #c67300)', '--kt-selection-text': '#1e1f22' });
    expect(selectionVars('delirium', 'purple')).toMatchObject({ '--kt-selection': 'linear-gradient(#fff58a, #ceb600)', '--kt-selection-text': '#1e1f22' });
    expect(selectionVars('delirium', 'green')).toMatchObject({ '--kt-selection': 'linear-gradient(#ff8269, #d85f48)', '--kt-selection-text': '#0e1012' });
  });

  it.each(Object.keys(ktAccents.delirium))('is easy to read in %s', (color) => {
    const { page, menu, bars, accent, barText } = Object.fromEntries([['page', '--kt-bg'], ['menu', '--kt-modal'], ['bars', '--kt-chrome'], ['accent', '--kt-accent'], ['barText', '--kt-rail-text']]
      .map(([name, key]) => [name, ruleOf(color).match(new RegExp(`${key}: (#\\w{6})`))![1]]));
    for (const ground of [page, menu]) {
      expect(contrast(accent, ground), ground).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(barText, bars)).toBeGreaterThanOrEqual(4);
  });
});

describe('a main button', () => {
  const fillsOf = (theme: 'dark', accent: 'red') => {
    const button = mainButtonVars(theme, accent);
    const face = button['--kt-main'].match(/#[0-9a-f]{6}/gi)!;
    const under = (tint: string) => face.map((fill) => {
      const over = Number.parseInt(tint.slice(7), 16) / 255;
      return `#${parts(fill).map((part, i) => Math.round(part * (1 - over) + parts(tint)[i] * over).toString(16).padStart(2, '0')).join('')}`;
    });
    return { words: button['--kt-main-text'], face, hover: under(button['--kt-main-hover']), pressed: under(button['--kt-main-pressed']) };
  };

  it.each(looks)('is easy to read at rest, under the pointer and pressed in %s %s', (theme, accent) => {
    const { words, face, hover, pressed } = fillsOf(theme as 'dark', accent);
    expect(face.length).toBeGreaterThan(0);
    for (const fill of [...face, ...hover, ...pressed]) {
      expect(contrast(words, fill), fill).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(looks)('changes at a glance under the pointer in %s %s, and again when pressed', (theme, accent) => {
    const { face, hover, pressed } = fillsOf(theme as 'dark', accent);
    face.forEach((fill, i) => {
      expect(Math.abs(lab(fill)[0] - lab(hover[i])[0]) >= 11 || apart(fill, hover[i]) >= 20, `${fill} to ${hover[i]}`).toBe(true);
      expect(apart(hover[i], pressed[i]), `${hover[i]} to ${pressed[i]}`).toBeGreaterThanOrEqual(5.5);
    });
  });
});

describe('a selected row', () => {
  it.each(looks)('is easy to read in %s %s, and dark words on it have no shadow', (theme, accent) => {
    const row = selectionVars(theme, accent);
    const fills = row['--kt-selection'].match(/#[0-9a-f]{6}/gi)!;
    expect(fills.length).toBeGreaterThan(0);
    for (const fill of fills) {
      expect(contrast(row['--kt-selection-text'], fill), fill).toBeGreaterThanOrEqual(4.5);
    }
    expect(row['--kt-selection-shadow'] === 'none').toBe(luminance(row['--kt-selection-text']) < 0.5);
  });

  it.each(looks)('changes its tone under the pointer in %s %s, and stays easy to read', (theme, accent) => {
    const row = selectionVars(theme, accent);
    const tint = row['--kt-selection-hover'];
    const over = Number.parseInt(tint.slice(7), 16) / 255;
    const lightness = (hex: string) => 116 * Math.cbrt(luminance(hex)) - 16;
    const parts = (hex: string) => [1, 3, 5].map(at => Number.parseInt(hex.slice(at, at + 2), 16));
    // The change has to be seen at one end of the row at least: in its lightness or, on a bright ink, in its color
    const seen = row['--kt-selection'].match(/#[0-9a-f]{6}/gi)!.map((fill) => {
      const mixed = parts(fill).map((part, i) => Math.round(part * (1 - over) + parts(tint)[i] * over));
      const hovered = `#${mixed.map(part => part.toString(16).padStart(2, '0')).join('')}`;
      expect(contrast(row['--kt-selection-text'], hovered), fill).toBeGreaterThanOrEqual(4.5);
      return Math.abs(lightness(hovered) - lightness(fill)) >= 3 || Math.max(...mixed.map((part, i) => Math.abs(part - parts(fill)[i]))) >= 50;
    });
    expect(seen).toContain(true);
  });

  it.each(looks)('is a gradient in %s %s, and the main button has the same one', (theme, accent) => {
    const row = selectionVars(theme, accent);
    const button = mainButtonVars(theme as 'dark', accent);
    expect(new Set(row['--kt-selection'].match(/#[0-9a-f]{6}/gi)).size).toBe(2);
    expect([button['--kt-main'], button['--kt-main-text']]).toEqual([row['--kt-selection'], row['--kt-selection-text']]);
  });

  it('has the values of the apps', () => {
    expect(selectionVars('dark', 'blue')['--kt-selection']).toBe('linear-gradient(#385575, #102d4e)');
    expect(selectionVars('trashpolka', 'red')['--kt-selection']).toBe('linear-gradient(#d7263d, #b92134)');
    expect(selectionVars('light', 'red')['--kt-selection']).toBe('linear-gradient(#ff6f61, #e06255)');
    expect(selectionVars('mourning')['--kt-selection']).toBe('linear-gradient(#ffb199, #db9884)');
  });

  it('has the theme\'s own accent when none is picked', () => {
    expect(selectionVars('dark', '')).toEqual(selectionVars('dark', 'blue'));
  });
});
