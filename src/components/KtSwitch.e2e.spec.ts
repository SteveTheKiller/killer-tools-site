import { expect, test } from '@playwright/test';

const PAGES = ['/password-generator', '/qrcode-generator', '/uuid-generator', '/ulid-generator', '/dev-calculator', '/base64-string-converter', '/json-to-yaml-converter', '/port-protocol-reference', '/signature-creator'];

for (const path of ['/', '/password-generator']) {
  test(`in Light a switch is a shade darker than the page and has no line around it, ${path}`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('kt-theme', 'light'));
    await page.goto(path);
    const look = () => page.locator('.kt-switch').first().evaluate((one) => {
      const style = getComputedStyle(one);
      const probe = document.body.appendChild(document.createElement('i'));
      probe.style.color = 'var(--kt-bg)';
      const gray = (color: string) => Number(color.match(/[\d.]+/)![0]);
      return { line: style.backgroundImage.includes('image/svg'), darker: gray(getComputedStyle(probe).color) - gray(style.backgroundColor) };
    });
    expect(await look()).toEqual({ line: false, darker: 20 });
    // The other themes keep their line
    await page.evaluate(() => document.documentElement.setAttribute('data-kt-theme', 'dark'));
    expect((await look()).line).toBe(true);
  });
}

for (const lang of ['de', 'ru', 'th', 'ar']) {
  test(`no switch makes a tool page wider than a phone, and its piece covers the picked word, ${lang}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.addInitScript(lang => localStorage.setItem('locale', lang), lang);
    let switches = 0;
    for (const path of PAGES) {
      await page.goto(path);
      await page.locator('.tool-title-compact').waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      const { count, found } = await page.evaluate(() => {
        const found: string[] = [];
        const all = [...document.querySelectorAll<HTMLElement>('.kt-switch')].filter(one => one.offsetWidth);
        for (const one of all) {
          const box = one.getBoundingClientRect();
          const name = one.textContent!.trim().slice(0, 30);
          const words = [...one.querySelectorAll<HTMLElement>('button')];
          if (box.left < 0 || box.right > innerWidth) {
            found.push(`${name}: leaves the screen`);
          }
          if (new Set(words.map(word => word.offsetTop)).size > 1) {
            found.push(`${name}: more than one row`);
          }
          if (words.some(word => word.scrollWidth > word.clientWidth + 1)) {
            found.push(`${name}: a word is cut off`);
          }
          const picked = words.find(word => word.ariaPressed === 'true');
          const [left, right] = [...getComputedStyle(one.querySelector('.kt-switch-piece')!).clipPath.matchAll(/([-\d.]+)px [-\d.]+px/g)].map(match => Number(match[1]));
          if (picked && (Math.abs(left - picked.offsetLeft) > 8 || Math.abs(right - picked.offsetLeft - picked.offsetWidth) > 8)) {
            found.push(`${name}: the piece is at ${left} to ${right}, the word at ${picked.offsetLeft}`);
          }
        }
        return { count: all.length, found };
      });
      switches += count;
      expect(found, path).toEqual([]);
    }
    expect(switches).toBeGreaterThanOrEqual(8);
  });
}
