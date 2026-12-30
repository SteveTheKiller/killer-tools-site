import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// The pages that only send you to an app's own site
const APPS = /^(?:killer-(?:pdf|notes|scan|shell|bench|shot)|killendar)$/;

// Every tool's page. A button that keeps some old paint, or a box that cuts a piece off, shows up here.
const PATHS = readdirSync('src/tools', { withFileTypes: true })
  .filter(entry => entry.isDirectory() && !APPS.test(entry.name))
  .flatMap((entry) => {
    try {
      return readFileSync(`src/tools/${entry.name}/index.ts`, 'utf8').match(/path: '([^']+)'/)?.[1] ?? [];
    }
    catch {
      return [];
    }
  });
const GROUPS = 6;

for (const theme of ['dark', 'light']) {
  for (let group = 0; group < GROUPS; group++) {
    test(`every button and field is one clean piece of paper in ${theme}, part ${group + 1} of ${GROUPS}`, async ({ page }) => {
      test.setTimeout(240_000);
      expect(PATHS.length).toBeGreaterThan(70);
      await page.addInitScript(theme => localStorage.setItem('kt-theme', theme), theme);
      const wrong: string[] = [];
      for (const path of PATHS.filter((_, i) => i % GROUPS === group)) {
        await page.goto(path, { waitUntil: 'domcontentloaded' });
        // A folder that is no longer a tool gives the page for wrong addresses
        await page.locator('.tool-title-compact, h1, .not-found').first().waitFor({ timeout: 15_000 });
        await page.waitForTimeout(500);
        wrong.push(...await page.evaluate((path) => {
          const found: string[] = [];
          for (const button of document.querySelectorAll<HTMLElement>('.n-layout.content .kt-cut')) {
            if (!button.offsetWidth) {
              continue;
            }
            const name = `${path} .${button.className.split(' ')[0]} "${button.textContent?.trim().slice(0, 20)}"`;
            const style = getComputedStyle(button);
            const paint = {
              background: style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.backgroundImage !== 'none',
              border: Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderRightWidth) > 0,
              radius: style.borderTopLeftRadius !== '0px',
              shadow: style.boxShadow !== 'none' || style.filter !== 'none' || style.textShadow !== 'none',
            };
            found.push(...Object.entries(paint).filter(([, on]) => on).map(([part]) => `${name}: ${part}`));
            if (button.matches('.kt-cut-inside')) {
              continue;
            }
            // The slants reach up to 2px past the button
            const box = button.getBoundingClientRect();
            for (let parent = button.parentElement; parent && !parent.matches('.n-layout-scroll-container'); parent = parent.parentElement) {
              if (/hidden|clip/.test(getComputedStyle(parent).overflow)) {
                const edge = parent.getBoundingClientRect();
                if (box.left - edge.left < 1.5 || edge.right - box.right < 1.5 || box.top - edge.top < 1.5 || edge.bottom - box.bottom < 1.5) {
                  found.push(`${name}: cut off by .${parent.className.toString().split(' ')[0]}`);
                }
                break;
              }
            }
          }
          // A field in a field, a box behind the text in one, and corners rounder than the site's
          for (const inner of document.querySelectorAll<HTMLElement>('.n-layout.content .kt-field :is(input, textarea, .kt-field)')) {
            const style = getComputedStyle(inner);
            if (inner.offsetWidth && (inner.matches('.kt-field') || style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.borderTopWidth !== '0px')) {
              found.push(`${path} .${inner.className.split(' ')[0]}: a box inside a field`);
            }
          }
          for (const box of document.querySelectorAll<HTMLElement>('.n-layout.content :not(svg *)')) {
            const corner = getComputedStyle(box).borderTopLeftRadius;
            if (box.offsetWidth && !corner.includes('%') && Number.parseFloat(corner) > 2 && !box.matches('[class*="n-color-picker"], [class*="n-scrollbar"]')) {
              found.push(`${path} .${box.className.toString().split(' ')[0]}: corner of ${corner}`);
            }
          }
          return [...new Set(found)];
        }, path));
      }
      expect(wrong).toEqual([]);
    });
  }
}
