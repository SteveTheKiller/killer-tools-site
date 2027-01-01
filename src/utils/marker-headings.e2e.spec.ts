import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

const PAGES = ['/', '/windows-event-lookup', '/exchange-ndr-lookup', '/base64-string-converter', '/ipv4-subnet-calculator', '/about', '/android', '/mcp', '/setup'];

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.locator('main h1, .tool-title-compact, .tc-title, .site-title, .page-top-name').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  // The strokes come at most 60 ms after the last change of the page
  await page.waitForTimeout(500);
}

/** Every heading on a stroke, and what is wrong with it. */
function problems(page: Page) {
  return page.evaluate(() => {
    const found: string[] = [];
    let count = 0;
    for (const heading of document.querySelectorAll<HTMLElement>('body *')) {
      const style = getComputedStyle(heading);
      if (!heading.offsetWidth || style.getPropertyValue('--marker').trim() !== '1' || (heading.parentElement && getComputedStyle(heading.parentElement).getPropertyValue('--marker').trim() === '1')) {
        continue;
      }
      count++;
      const name = heading.textContent!.trim();
      const range = document.createRange();
      range.selectNodeContents(heading);
      const words = range.getBoundingClientRect();
      const size = Number.parseFloat(style.fontSize);
      const stroke = { left: words.left - 7 * size / 13, right: words.right + 8 * size / 13, top: words.top - 3, bottom: words.bottom + 3 };
      // The ones further than a screen away get theirs when somebody scrolls near
      if (words.bottom > -innerHeight && words.top < 2 * innerHeight && !getComputedStyle(heading, '::before').backgroundImage.startsWith('url("data:image/svg')) {
        found.push(`${name}: no stroke`);
      }
      if (/KtAccent/.test(style.fontFamily)) {
        found.push(`${name}: Lacquer`);
      }
      // Nothing cuts the stroke off at a side
      for (let parent = heading.parentElement; parent; parent = parent.parentElement) {
        if (getComputedStyle(parent).overflowX !== 'visible') {
          const box = parent.getBoundingClientRect();
          if (stroke.left < box.left - 0.5 || stroke.right > box.right + 0.5) {
            found.push(`${name}: cut off by ${parent.className}`);
          }
          break;
        }
      }
      // It stays clear of the icon, the arrow or the badge beside it
      for (const other of heading.parentElement!.parentElement!.querySelectorAll('svg, img, .tc-new, .kt-cut-tag, [class*="-badge"]')) {
        const box = other.getBoundingClientRect();
        if (!heading.contains(other) && box.width && box.left < stroke.right - 0.5 && box.right > stroke.left + 0.5 && box.top < stroke.bottom - 3 && box.bottom > stroke.top + 3) {
          found.push(`${name}: over ${other.tagName} ${other.getAttribute('class')} by ${Math.min(stroke.right - box.left, box.right - stroke.left).toFixed(1)}`);
        }
      }
    }
    return { count, found };
  });
}

for (const [lang, width] of [['en', 1280], ['de', 1280], ['ar', 1280], ['th', 1280], ['de', 375], ['ar', 320]] as const) {
  test(`headings stand on a whole stroke that touches nothing beside it, ${lang} at ${width}px`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(lang => localStorage.setItem('locale', lang), lang);
    for (const path of PAGES) {
      await open(page, path);
      const { count, found } = await problems(page);
      expect(found, path).toEqual([]);
      expect(count, path).toBeGreaterThan(0);
      await page.evaluate(async () => {
        document.querySelectorAll('.n-layout-scroll-container').forEach(one => (one.scrollTop = one.scrollHeight));
        window.scrollTo(0, document.body.scrollHeight);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      expect((await problems(page)).found, `${path}, at its end`).toEqual([]);
    }
  });
}

for (const theme of ['black', 'dark', 'light', 'blood', 'greed', 'cyanotic', 'ectoplasm', 'decay', 'malaise', 'sepulchre', 'delirium', 'mourning', 'trashpolka']) {
  test(`the words on the strokes can be read, ${theme}`, async ({ page }) => {
    await page.addInitScript(theme => localStorage.setItem('kt-theme', theme), theme);
    await open(page, '/');
    const [words, ink] = await page.locator('.cat-name').first().evaluate((title) => {
      const probe = document.body.appendChild(document.createElement('i'));
      probe.style.color = getComputedStyle(title).getPropertyValue('--marker-ink');
      const light = (color: string) => {
        const [r, g, b] = color.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(c => c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return [light(getComputedStyle(title).color), light(getComputedStyle(probe).color)];
    });
    expect((Math.max(words, ink) + 0.05) / (Math.min(words, ink) + 0.05)).toBeGreaterThan(4);
  });
}

for (const theme of ['dark', 'light', 'malaise']) {
  test(`a heading further down has its stroke in the theme's ink too, ${theme}`, async ({ page }) => {
    await page.addInitScript(theme => localStorage.setItem('kt-theme', theme), theme);
    await open(page, '/mcp');
    const heading = page.locator('#data h2');
    await expect(heading).not.toHaveAttribute('data-marker', '');
    await heading.scrollIntoViewIfNeeded();
    await expect(heading).toHaveAttribute('data-marker', '');
    const fill = (one: typeof heading) => one.evaluate(element => decodeURIComponent(element.style.getPropertyValue('--marker-stroke')).match(/fill=\\?"([^"\\]*)/)?.[1]);
    expect(await fill(heading)).toMatch(/^#[\da-f]{6}$/i);
    expect(await fill(heading)).toBe(await fill(page.locator('.cat-name').first()));
  });
}

test('a stroke follows the theme, and the front page has its two in every theme', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('kt-theme', 'light'));
  await open(page, '/');
  const newest = page.locator('.home-newest');
  const title = page.locator('.cat-name').first();
  const stroke = () => title.evaluate(element => element.style.getPropertyValue('--marker-stroke'));
  await expect(newest).toHaveAttribute('data-marker', '');
  const light = await stroke();
  await page.evaluate(() => document.documentElement.setAttribute('data-kt-theme', 'bruised'));
  await expect.poll(stroke).not.toBe(light);
  await expect(newest).toHaveAttribute('data-marker', '');
  await expect(page.locator('.home-all-tools')).toHaveAttribute('data-marker', '');
});
