import { readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const LANGUAGES = readdirSync('locales').filter(file => file.endsWith('.yml')).map(file => file.replace('.yml', ''));

test('the sort switch is one row on a phone in every language, large enough for a finger, and no word is cut off', async ({ page }) => {
  // 30 languages take Firefox more than a minute and a half
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  await page.locator('.home-sort button').first().waitFor();
  expect(LANGUAGES.length).toBeGreaterThanOrEqual(30);
  for (const lang of LANGUAGES) {
    await page.evaluate(lang => localStorage.setItem('locale', lang), lang);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.locator('.home-sort button').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    const words = await page.locator('.home-sort button').evaluateAll(buttons => buttons.map((button) => {
      const box = button.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(button);
      const text = range.getBoundingClientRect();
      return { text: button.textContent!.trim(), left: box.left, right: box.right, top: box.top, height: box.height, width: box.width, cut: text.left < box.left + 4 || text.right > box.right - 4 };
    }));
    expect(words).toHaveLength(3);
    for (const word of words) {
      expect(word.text, lang).not.toBe('');
      expect(word.left, lang).toBeGreaterThanOrEqual(6);
      expect(word.right, lang).toBeLessThanOrEqual(314);
      expect(word.top, lang).toBe(words[0].top);
      expect(Math.min(word.height, word.width), lang).toBeGreaterThanOrEqual(40);
      expect(word.cut, lang).toBe(false);
    }
  }
});

/** The piece's four corners from the clip over the words, as [x, y]. */
const corners = (clip: string) => [...clip.matchAll(/([-\d.]+)px ([-\d.]+)px/g)].map(([, x, y]) => [Number(x), Number(y)]);

test('sorting works from the keyboard and says which order is picked, and the piece slides there', async ({ page }) => {
  await page.goto('/');
  const sort = page.getByRole('group', { name: 'All the tools' });
  const popular = sort.getByRole('button', { name: 'Popular' });
  const az = sort.getByRole('button', { name: 'A to Z' });
  const piece = () => page.locator('.home-sort .kt-switch-piece').evaluate(element => getComputedStyle(element).clipPath);
  const covers = async (name: string) => {
    const [[left], [right]] = corners(await piece());
    const word = await sort.getByRole('button', { name }).evaluate((element: HTMLElement) => ({ left: element.offsetLeft, right: element.offsetLeft + element.offsetWidth }));
    return Math.abs(left - word.left) <= 8 && Math.abs(right - word.right) <= 8;
  };
  await expect(popular).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => covers('Popular')).toBe(true);
  await popular.focus();
  await page.keyboard.press('Tab');
  await expect(az).toBeFocused();
  expect(await az.evaluate((element) => {
    const accent = Object.assign(document.body.appendChild(document.createElement('i')), { style: 'color: var(--kt-accent)' });
    const { outlineStyle, outlineColor } = getComputedStyle(element);
    return outlineStyle === 'solid' && outlineColor === getComputedStyle(accent).color;
  })).toBe(true);
  // The first moment after the key, the piece is on its way
  await page.waitForTimeout(100);
  const seen = await page.evaluate(async () => {
    const piece = document.querySelector('.home-sort .kt-switch-piece')!;
    const places: string[] = [];
    (document.activeElement as HTMLElement).click();
    for (let i = 0; i < 24; i++) {
      await new Promise(requestAnimationFrame);
      places.push(getComputedStyle(piece).clipPath);
    }
    return places;
  });
  // Where it was, where it is going and something between. A busy computer draws few of the steps.
  expect(new Set(seen).size).toBeGreaterThan(2);
  await expect.poll(() => covers('A to Z')).toBe(true);
  await expect(az).toHaveAttribute('aria-pressed', 'true');
  await expect(popular).toHaveAttribute('aria-pressed', 'false');
  const names = await page.locator('.grid').last().locator('.tc-card').evaluateAll(cards => cards.slice(0, 12).map(card => card.querySelector('.tc-title')?.textContent ?? card.querySelector('img[alt]:not([alt=""])')?.getAttribute('alt') ?? ''));
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
});

test('the piece slides with animations turned off in the system too', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('.home-sort .kt-switch-moves').waitFor();
  const [before, during, after] = await page.evaluate(async () => {
    const piece = document.querySelector('.home-sort .kt-switch-piece')!;
    const place = () => getComputedStyle(piece).clipPath;
    const before = place();
    document.querySelector<HTMLElement>('.home-sort button[aria-pressed="false"]')!.click();
    await new Promise(requestAnimationFrame);
    // Stopped halfway, so that a busy computer can't skip it
    const slide = piece.getAnimations()[0];
    slide?.pause();
    if (slide) {
      slide.currentTime = 40;
    }
    const during = place();
    slide?.finish();
    return [before, during, place()];
  });
  expect(new Set([before, during, after]).size).toBe(3);
});

for (const theme of ['black', 'dark', 'light', 'blood', 'greed', 'cyanotic', 'ectoplasm', 'decay', 'malaise', 'sepulchre', 'delirium', 'mourning', 'trashpolka']) {
  test(`the words of the sort switch can be read, and the picked one stands out, ${theme}`, async ({ page }) => {
    await page.addInitScript(theme => localStorage.setItem('kt-theme', theme), theme);
    await page.goto('/');
    await page.locator('.home-sort .kt-switch-moves').waitFor();
    // What the screen shows, from a picture: a strip right above the words, and the color of the words that lie on top there
    const look = async (nr: number, top: string) => {
      const picture = (await page.locator('.home-sort button').nth(nr).screenshot()).toString('base64');
      return page.locator(top).nth(nr).evaluate(async (element, picture) => {
        const image = new Image();
        image.src = `data:image/png;base64,${picture}`;
        await image.decode();
        const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }).getContext('2d')!;
        canvas.drawImage(image, 0, 0);
        const luminance = (rgb: number[]) => {
          const [r, g, b] = rgb.map(value => value / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const { data } = canvas.getImageData(8, 8, image.width - 16, 2);
        const face = [0, 1, 2].map(c => [...data].filter((_, i) => i % 4 === c).reduce((sum, value) => sum + value, 0) / (data.length / 4));
        canvas.fillStyle = `rgb(${face.join(',')})`;
        canvas.fillRect(0, 0, 1, 1);
        canvas.fillStyle = getComputedStyle(element).color;
        canvas.fillRect(0, 0, 1, 1);
        const words = [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
        const [a, b] = [luminance(face), luminance(words)].sort((x, y) => y - x);
        return { face, contrast: (a + 0.05) / (b + 0.05) };
      }, picture);
    };
    await page.mouse.move(5, 5);
    const picked = await look(0, '.home-sort .kt-switch-piece .kt-switch-word');
    const plain = await look(1, '.home-sort button');
    await page.locator('.home-sort button').nth(1).hover();
    const hovered = await look(1, '.home-sort button');
    expect(picked.contrast).toBeGreaterThanOrEqual(4.5);
    expect(plain.contrast).toBeGreaterThanOrEqual(4.5);
    expect(hovered.contrast).toBeGreaterThan(plain.contrast * 1.2);
    expect(Math.hypot(...picked.face.map((value, i) => value - plain.face[i]))).toBeGreaterThan(40);
  });
}
