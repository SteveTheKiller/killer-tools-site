import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// Every tool in the list, so a new one is looked at without being named here. The apps have pages of their own.
const list = readFileSync('src/tools/index.ts', 'utf8');
const TOOLS = readdirSync('src/tools', { withFileTypes: true })
  .filter(entry => entry.isDirectory() && list.includes(`'./${entry.name}'`))
  .map(entry => readFileSync(`src/tools/${entry.name}/index.ts`, 'utf8'))
  .filter(index => !/path: '\/(?:killendar|killer-(?:bench|notes|pdf|scan|shell|shot))'/.test(index))
  .map(index => index.match(/path: '([^']+)'/)?.[1])
  .filter((path): path is string => !!path);

const CAP = 860;
const WIDEST = 1600;

for (const width of [1280, 1720, 2560]) {
  test(`a field above its own list ends where the list does, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/base-converter', '/case-converter', '/date-converter', '/ipv4-range-expander', '/ipv6-ula-generator']) {
      await page.goto(path);
      if (path === '/ipv6-ula-generator') {
        await page.locator('.tool-content input').first().fill('20:37:06:12:34:56');
      }
      await page.locator('.tool-content .kt-terminal').waitFor();
      const [fields, list] = await page.locator('.tool-content').evaluate(content => ['.kt-field, .kt-cut:not(.kt-cut-bare)', '.kt-terminal'].map(parts => Math.round(Math.max(...[...content.querySelectorAll(parts)].map(part => part.getBoundingClientRect().right)))));
      expect(fields, path).toBe(list);
    }
  });
}

for (const { lang, width } of [{ lang: 'en', width: 1720 }, { lang: 'ar', width: 1720 }, { lang: 'de', width: 2200 }, { lang: 'en', width: 390 }]) {
  test(`every tool starts at the same edge and no search is wider than its cap, ${lang} at ${width}px`, async ({ page }) => {
    // Firefox needs three minutes for all the pages
    test.setTimeout(400_000);
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(lang => localStorage.setItem('locale', lang), lang);
    // Only the layout is looked at, so nothing is fetched from elsewhere
    await page.route(url => url.hostname !== 'localhost', route => route.abort());
    expect(TOOLS.length).toBeGreaterThan(70);
    const off: string[] = [];
    for (const path of TOOLS) {
      await page.goto(path);
      await page.locator('.tool-content > *').first().waitFor({ state: 'attached' });
      const seen = await page.evaluate(() => {
        const content = document.querySelector('.tool-content')!;
        const rtl = document.documentElement.dir === 'rtl';
        const pane = content.parentElement!.getBoundingClientRect();
        const start = (box: DOMRect) => Math.round(rtl ? pane.right - box.right : box.left - pane.left);
        const boxes = (elements: Iterable<Element>) => [...elements].map(element => element.getBoundingClientRect()).filter(box => box.width > 0);
        const parts = [...content.children].flatMap(element => getComputedStyle(element).display === 'contents' ? [...element.children] : [element]);
        const search = content.querySelectorAll(':scope > * > .c-input-text:not(.multiline), :scope > * > :has(> .c-input-text:not(.multiline))');
        return {
          start: Math.min(...boxes(parts).map(start)),
          // Nothing is centered inside a tool either. What lies outside belongs to a dial, which is cut off there.
          shown: Math.min(...boxes([...content.querySelectorAll('*')].filter(element => getComputedStyle(element).backgroundColor !== 'rgba(0, 0, 0, 0)' || element.matches('.kt-field, .kt-cut') || [...element.childNodes].some(node => node.nodeType === 3 && node.textContent!.trim()))).map(start).filter(left => left >= -1)),
          widest: Math.max(...boxes(parts).map(box => Math.round(box.width))),
          search: Math.max(0, ...boxes([...search, ...content.querySelectorAll(':scope > * > :is([class$="-controls"], [class$="-input-area"])')]).map(box => Math.round(box.width))),
          // A field and its buttons are in one row
          rows: Math.max(0, ...[...search].filter(row => !row.matches('.c-input-text') && getComputedStyle(row).display === 'flex').map(row => new Set(boxes(row.children).map(box => Math.round((box.top + box.bottom) / 8))).size)),
        };
      });
      if (seen.start !== 0 || (Number.isFinite(seen.shown) && seen.shown > 20) || seen.widest > WIDEST || seen.search > CAP || (width > 1000 && seen.rows > 1)) {
        off.push(`${path} ${JSON.stringify(seen)}`);
      }
    }
    expect(off).toEqual([]);
  });
}
