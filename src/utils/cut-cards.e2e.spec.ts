import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// Every page has the one solid card: no outline, no round corner, no face to look through
const tools = 'src/tools';
const paths = readdirSync(tools, { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .flatMap((entry) => {
    try {
      return readFileSync(`${tools}/${entry.name}/index.ts`, 'utf8').match(/path: '(\/[^']+)'/)?.[1] ?? [];
    }
    catch {
      return [];
    }
  });
const pages = ['/', '/setup', '/mcp', '/about', '/android', ...paths];
const PARTS = 6;

/** What is wrong with the boxes of the page that is open. */
function faults() {
  const found = new Set<string>();
  const clear = (color: string) => color === 'transparent' || /[,/] 0\)$/.test(color);
  const solid = (color: string) => !/^rgba\(|\//.test(color);
  for (const box of document.querySelectorAll<HTMLElement>('.n-layout.content *')) {
    const { width, height } = box.getBoundingClientRect();
    if (width < 60 || height < 26 || box.closest('svg, button, .kt-field, .kt-cut, .kt-switch, .n-slider, [role=tab], .monaco-editor')) {
      continue;
    }
    const style = getComputedStyle(box);
    const name = `.${[...box.classList].slice(0, 3).join('.')}`;
    const card = box.matches('.kt-card, .kt-terminal, .kt-out');
    const sides = ['Top', 'Right', 'Bottom', 'Left'] as const;
    const lines = sides.filter(side => Number.parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== 'none' && !clear(style[`border${side}Color`]));
    // The parts of the bar of a subnet, and a field of another library, draw their own line
    if (lines.length === 4 && !box.matches('.rb-seg, .n-color-picker, .n-color-picker *')) {
      found.add(`${name} has an outline`);
    }
    if (!card) {
      continue;
    }
    if (!solid(style.backgroundColor) || clear(style.backgroundColor)) {
      found.add(`${name} can be looked through: ${style.backgroundColor}`);
    }
    const bevel = /bevel|superellipse\(0\)/.test(style.getPropertyValue('corner-top-left-shape'));
    if (Number.parseFloat(style.borderTopLeftRadius) > 0 && !bevel) {
      found.add(`${name} has a round corner`);
    }
    if (!bevel && style.clipPath === 'none' && !box.matches('.kt-cut-face')) {
      found.add(`${name} is not cut`);
    }
    if (style.boxShadow !== 'none') {
      found.add(`${name} has a shadow`);
    }
  }
  if (document.documentElement.scrollWidth > window.innerWidth) {
    found.add(`the page is ${document.documentElement.scrollWidth - window.innerWidth} px too wide`);
  }
  document.querySelectorAll('.n-layout.content .n-layout-scroll-container, .n-layout.content > .n-scrollbar .n-scrollbar-container, .n-layout-scroll-container').forEach(({ scrollWidth, clientWidth }) => {
    if (scrollWidth > clientWidth) {
      found.add(`the page scrolls sideways by ${scrollWidth - clientWidth} px`);
    }
  });
  return [...found];
}

test('the list of pages is the whole site', () => {
  expect(paths.length).toBeGreaterThan(80);
});

for (const [size, viewport] of Object.entries({ desktop: { width: 1280, height: 900 }, phone: { width: 375, height: 812 } })) {
  for (let part = 0; part < PARTS; part++) {
    test(`every page has the solid cut card, ${size}, part ${part + 1}`, async ({ page }) => {
      test.setTimeout(240_000);
      await page.setViewportSize(viewport);
      const wrong: string[] = [];
      for (const path of pages.filter((_, i) => i % PARTS === part)) {
        await page.goto(path);
        await page.locator('.tool-title-compact, h1, .kt-cut-card, .not-found').first().waitFor({ state: 'attached' });
        await page.waitForTimeout(350);
        wrong.push(...(await page.evaluate(faults)).map(fault => `${path}: ${fault}`));
      }
      expect(wrong).toEqual([]);
    });
  }
}

/** How well the words of a tag can be read on what is behind them. */
test('WARNING can be read in Light', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('kt-theme', 'light'));
  await page.goto('/windows-event-lookup');
  const tag = page.getByText('Warning', { exact: true }).first();
  await tag.waitFor();
  const ratio = await tag.evaluate((element) => {
    const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    const chain: string[] = [];
    for (let box: HTMLElement | null = element as HTMLElement; box; box = box.parentElement) {
      chain.unshift(getComputedStyle(box).backgroundColor);
    }
    const light = (colors: string[]) => {
      colors.forEach((color) => {
        canvas.fillStyle = color;
        canvas.fillRect(0, 0, 1, 1);
      });
      const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3).map(value => value / 255).map(value => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const back = light(chain);
    const front = light([...chain, getComputedStyle(element).color]);
    return (Math.max(back, front) + 0.05) / (Math.min(back, front) + 0.05);
  });
  expect(ratio).toBeGreaterThan(4.5);
});
