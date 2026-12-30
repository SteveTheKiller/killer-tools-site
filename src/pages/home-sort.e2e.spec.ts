import { readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const LANGUAGES = readdirSync('locales').filter(file => file.endsWith('.yml')).map(file => file.replace('.yml', ''));

test('the sort pieces fit a phone in every language, are large enough for a finger, and none is cut off', async ({ page }) => {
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
    const pieces = await page.locator('.home-sort button').evaluateAll(buttons => buttons.map((button) => {
      const box = button.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(button);
      const words = range.getBoundingClientRect();
      return { words: button.textContent!.trim(), left: box.left, right: box.right, height: box.height, width: box.width, cut: words.left < box.left + 6 || words.right > box.right - 6 };
    }));
    expect(pieces).toHaveLength(3);
    for (const piece of pieces) {
      expect(piece.words, lang).not.toBe('');
      expect(piece.left, lang).toBeGreaterThanOrEqual(6);
      expect(piece.right, lang).toBeLessThanOrEqual(314);
      expect(Math.min(piece.height, piece.width), lang).toBeGreaterThanOrEqual(40);
      expect(piece.cut, lang).toBe(false);
    }
  }
});

test('sorting works from the keyboard and says which order is picked', async ({ page }) => {
  await page.goto('/');
  const sort = page.getByRole('group', { name: 'All the tools' });
  const popular = sort.getByRole('button', { name: 'Popular' });
  const az = sort.getByRole('button', { name: 'A to Z' });
  await expect(popular).toHaveAttribute('aria-pressed', 'true');
  await popular.focus();
  await page.keyboard.press('Tab');
  await expect(az).toBeFocused();
  // The frame of the focused piece is in the accent, and the others have none
  expect(await az.evaluate((element) => {
    const accent = Object.assign(document.body.appendChild(document.createElement('i')), { style: 'color: var(--kt-accent)' });
    const frame = getComputedStyle(element, '::after');
    return frame.content === '""' && frame.backgroundColor === getComputedStyle(accent).color;
  })).toBe(true);
  expect(await sort.getByRole('button', { name: 'Z to A' }).evaluate(element => getComputedStyle(element, '::after').content)).toBe('none');
  await page.keyboard.press('Enter');
  await expect(az).toHaveAttribute('aria-pressed', 'true');
  await expect(popular).toHaveAttribute('aria-pressed', 'false');
  const names = await page.locator('.grid').last().locator('.tc-card').evaluateAll(cards => cards.slice(0, 12).map(card => card.querySelector('.tc-title')?.textContent ?? card.querySelector('img[alt]:not([alt=""])')?.getAttribute('alt') ?? ''));
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
});

for (const theme of ['black', 'dark', 'light', 'blood', 'greed', 'cyanotic', 'ectoplasm', 'decay', 'malaise', 'sepulchre', 'delirium', 'mourning', 'trashpolka']) {
  test(`the sort pieces can be read, and the picked one and the one under the pointer stand out, ${theme}`, async ({ page }) => {
    await page.addInitScript(theme => localStorage.setItem('kt-theme', theme), theme);
    await page.goto('/');
    await page.locator('.home-sort button').first().waitFor();
    // What the screen shows, from a picture: the words' color is known, and the piece's is the most common one in it
    const look = async (nr: number) => {
      const button = page.locator('.home-sort button').nth(nr);
      const picture = (await button.screenshot()).toString('base64');
      return button.evaluate(async (element, picture) => {
        const image = new Image();
        image.src = `data:image/png;base64,${picture}`;
        await image.decode();
        const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }).getContext('2d')!;
        canvas.drawImage(image, 0, 0);
        const luminance = (rgb: number[]) => {
          const [r, g, b] = rgb.map(value => value / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        // A strip above the words, inside the piece
        const { data } = canvas.getImageData(8, 5, image.width - 16, 2);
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
    const apart = (a: number[], b: number[]) => Math.hypot(...a.map((value, i) => value - b[i]));
    await page.mouse.move(5, 5);
    const picked = await look(0);
    const plain = await look(1);
    await page.locator('.home-sort button').nth(1).hover();
    await page.waitForTimeout(250);
    const hovered = await look(1);
    for (const state of [picked, plain, hovered]) {
      expect(state.contrast).toBeGreaterThanOrEqual(4.5);
    }
    expect(apart(picked.face, plain.face)).toBeGreaterThan(40);
    expect(apart(hovered.face, plain.face)).toBeGreaterThan(40);
    expect(apart(hovered.face, picked.face)).toBeGreaterThan(25);
    expect(await page.locator('.home-sort button').nth(1).evaluate(element => getComputedStyle(element).borderTopWidth)).toBe('0px');
  });
}
