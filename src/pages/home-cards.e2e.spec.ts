import { expect, test } from '@playwright/test';

for (const { width, lang } of [
  { width: 1280, lang: 'en' },
  { width: 1280, lang: 'de' },
  { width: 1280, lang: 'ar' },
  { width: 800, lang: 'en' },
  { width: 375, lang: 'de' },
  { width: 375, lang: 'th' },
  { width: 320, lang: 'ar' },
]) {
  test(`every tool card is cut from paper and its words stay inside the cut, ${width} px, ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(lang => localStorage.setItem('locale', lang), lang);
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.locator('.tc-card').first().waitFor();
    await page.evaluate(() => document.fonts.ready);

    const cards = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.kt-cut-face')].map((card) => {
      const box = card.getBoundingClientRect();
      const style = getComputedStyle(card);
      // Drawn as a beveled background where the browser can, and as a clip path elsewhere
      const drawn = style.clipPath !== 'none' || (CSS.supports('corner-shape', 'bevel') && !style.getPropertyValue('corner-top-left-shape').includes('round') && style.borderTopLeftRadius !== '0px');
      const shape = style.getPropertyValue('--cut-card');
      const [, points = ''] = /polygon\((.*)\)/.exec(shape) ?? [];
      // Each value is a length, a percentage, or calc(100% - a length)
      const corners = points.split(/,(?![^(]*\))/).map(point => (point.trim().match(/calc\([^)]*\)|\S+/g) ?? []).map((value, axis) => {
        const px = Number.parseFloat(/([\d.]+)px/.exec(value)?.[1] ?? '0');
        return value.includes('100%') ? (axis ? box.height : box.width) - px : px;
      }));
      const inside = (x: number, y: number) => corners.every(([ax, ay], i) => {
        const [bx, by] = corners[(i + 1) % corners.length];
        return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0;
      });
      const cutWords = [...card.querySelectorAll('.tc-title, .tc-desc, .tc-new, .home-setup > span, img, svg')].filter((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const lines = element.matches('.tc-title, .tc-desc') ? [...range.getClientRects()].filter(line => line.bottom <= element.getBoundingClientRect().bottom + 1) : [element.getBoundingClientRect()];
        return lines.some(r => r.width && [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]].some(([x, y]) => !inside(x - box.left, y - box.top)));
      }).map(element => element.textContent || element.className.toString());
      // The KillerSetup row above the lists is a piece of its own
      const list = card.closest('.grid') ? [...document.querySelectorAll('.grid')].indexOf(card.closest('.grid')!) : -1;
      return { list, left: Math.round(box.left), top: Math.round(box.top), shape, drawn, corners: corners.length, border: style.borderTopWidth, shadow: style.boxShadow, cutWords };
    }));

    expect(cards.length).toBeGreaterThan(50);
    expect(cards.flatMap(card => card.cutWords)).toEqual([]);
    expect(cards.filter(card => !card.drawn || card.corners !== 4 || card.border !== '0px' || card.shadow !== 'none')).toEqual([]);
    // In a list, no card has the shape of the one beside it or the one below it
    const alike = cards.filter((card, i) => {
      const beside = cards[i + 1]?.top === card.top ? cards[i + 1] : undefined;
      const below = cards.slice(i + 1).find(other => other.list === card.list && other.left === card.left);
      return card.shape === beside?.shape || card.shape === below?.shape;
    });
    expect(alike).toEqual([]);
  });
}

for (const theme of ['black', 'dark', 'light', 'blood', 'greed', 'cyanotic', 'ectoplasm', 'decay', 'malaise', 'sepulchre', 'delirium', 'mourning', 'trashpolka']) {
  test(`a tool card is clearly lighter or darker under the pointer and rises by one pixel, ${theme}`, async ({ page }) => {
    await page.addInitScript(theme => localStorage.setItem('kt-theme', theme), theme);
    await page.goto('/');
    const card = page.locator('.tc-card').nth(5);
    await card.waitFor();
    await card.scrollIntoViewIfNeeded();
    const look = () => card.evaluate((element) => {
      const luminance = (...colors: string[]) => {
        // The browser turns any color notation into bytes, and lays a see-through color over the one below it
        const canvas = document.createElement('canvas').getContext('2d')!;
        for (const color of colors) {
          canvas.fillStyle = color;
          canvas.fillRect(0, 0, 1, 1);
        }
        const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map(value => value / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const lightness = (y: number) => y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
      const paper = getComputedStyle(element).backgroundColor;
      // The title is on its marker stroke, which has its own test (marker-headings.e2e.spec.ts)
      const contrast = Math.min(...[...element.querySelectorAll('.tc-desc')].map((words) => {
        const [a, b] = [luminance(paper), luminance(paper, getComputedStyle(words).color)].sort((x, y) => y - x);
        return (a + 0.05) / (b + 0.05);
      }));
      const box = element.getBoundingClientRect();
      const page = lightness(luminance(getComputedStyle(document.querySelector('.n-layout.content')!).backgroundColor));
      return { lightness: lightness(luminance(paper)), page, contrast, top: box.top, left: box.left, width: box.width, height: box.height };
    });
    const rest = await look();
    await card.hover();
    await expect.poll(async () => (await look()).top).toBeCloseTo(rest.top - 1, 1);
    await expect.poll(async () => Math.abs((await look()).lightness - rest.lightness)).toBeGreaterThanOrEqual(11);
    const hover = await look();
    expect(hover.contrast).toBeGreaterThanOrEqual(4.5);
    // At rest and raised, the card stands out from the page it lies on
    expect(Math.abs(rest.lightness - rest.page)).toBeGreaterThanOrEqual(4);
    expect(Math.abs(hover.lightness - hover.page)).toBeGreaterThanOrEqual(5);
    expect([hover.left, hover.width, hover.height]).toEqual([rest.left, rest.width, rest.height]);
  });
}
