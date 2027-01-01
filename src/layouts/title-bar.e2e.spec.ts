import { expect, test } from '@playwright/test';

const LAYOUTS = [
  { width: 1280, lang: 'en', closed: false },
  { width: 1280, lang: 'en', closed: true },
  { width: 1280, lang: 'ar', closed: false },
  { width: 1280, lang: 'ar', closed: true },
  { width: 800, lang: 'en', closed: false },
  { width: 375, lang: 'en', closed: true },
  { width: 375, lang: 'ar', closed: true },
];

for (const { width, lang, closed } of LAYOUTS) {
  test(`the menu button has its own place in the title bar, ${width} px, ${lang}, menu ${closed ? 'closed' : 'open'}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(([lang, closed]) => {
      localStorage.setItem('locale', lang);
      localStorage.setItem('isMenuCollapsed', closed);
    }, [lang, String(closed)]);
    await page.goto('/speed-test');
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    // The page builds its frame a second time once it knows its tool
    await page.locator('.tool-title-compact').waitFor();
    const { button, icon, next, right, sidebar, search } = await page.evaluate(() => {
      const boxes = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].map(e => e.getBoundingClientRect()).filter(b => b.width).sort((a, b) => a.left - b.left);
      const button = boxes('.menu-button')[0];
      const all = boxes('.tb-row > *');
      if (document.dir === 'rtl') {
        all.reverse();
      }
      return { button, icon: boxes('.menu-button svg')[0], next: all[1], right: boxes('.navbar-buttons :is(.c-button, .kt-quad-button)'), sidebar: boxes('#kt-sider')[0], search: boxes('.palette-wrap')[0] };
    });
    const between = (a: DOMRect, b: DOMRect) => Math.max(a.left, b.left) - Math.min(a.right, b.right);
    const middle = (b: DOMRect) => [(b.left + b.right) / 2, (b.top + b.bottom) / 2];

    // As far from its neighbor as the buttons at the other end are from each other, and never over the menu.
    // On phones those are 4 px apart, which is too close for a piece with an edge, so it gets twice that.
    expect(between(button, next)).toBeCloseTo(width < 600 ? 8 : between(right[0], right[1]), 0);
    if (sidebar) {
      expect(between(button, sidebar)).toBeGreaterThanOrEqual(2);
    }
    // The icon in its middle, and the button on the bar's line
    expect(Math.abs(middle(icon)[0] - middle(button)[0])).toBeLessThanOrEqual(0.5);
    expect(Math.abs(middle(icon)[1] - middle(button)[1])).toBeLessThanOrEqual(0.5);
    expect(middle(button)[1]).toBeCloseTo(middle(search)[1], 0);
    expect(middle(button)[1]).toBeCloseTo(middle(right[0])[1], 0);
    expect(button.height).toBe(right[0].height);
  });
}

// The narrowest bars with KillerSetup's whole logo, and one pixel less, where only its box is left
for (const [width, lang, closed, whole] of [[1440, 'en', false, true], [1020, 'en', false, true], [1020, 'ar', false, true], [1019, 'en', false, false], [950, 'de', true, true], [949, 'de', true, false]] as const) {
  test(`KillerSetup's logo ${whole ? 'fills the height of' : 'is only its box in'} the title bar, ${width} px, ${lang}, menu ${closed ? 'closed' : 'open'}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(([lang, closed]) => {
      localStorage.setItem('locale', lang);
      localStorage.setItem('isMenuCollapsed', closed);
    }, [lang, String(closed)]);
    await page.goto('/speed-test');
    await page.locator('.tool-title-compact').waitFor();
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    const [bar, search, buttons] = [await box('.tb-row'), await box('.palette-wrap'), await box('.chrome-pickers')];
    // The search has its full width at every one of them
    expect(search.width).toBe(254);
    await expect(page.locator('.tb-app-mark')).toBeVisible({ visible: !whole });
    if (!whole) {
      return;
    }
    const logo = await box('.tb-setup-wm.on-dark');
    expect(logo.width).toBeCloseTo(206, 0);
    // What can be seen of the picture, with its border, is between 15 and 266 of its 340 pixels
    const [top, bottom] = [15, 266].map(edge => logo.y + logo.height * edge / 340);
    expect(bottom - top).toBeCloseTo(38.4, 1);
    expect(Math.abs((top + bottom) / 2 - (bar.y + bar.height / 2))).toBeLessThanOrEqual(0.5);
    expect(Math.max(buttons.x - logo.x - logo.width, logo.x - buttons.x - buttons.width)).toBeGreaterThanOrEqual(12);
  });
}

// The shape's four corners lie on the button's box or up to 1.2 px past it, never inside, and no side is level
test('the menu button is cut from paper, covers its box, and rises by one pixel under the pointer', async ({ page }) => {
  await page.goto('/speed-test');
  await page.locator('.tool-title-compact').waitFor();
  const button = page.locator('.menu-button');
  const corners = await button.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const [, points] = /polygon\((.*)\)$/.exec(getComputedStyle(element, '::before').clipPath)!;
    return points.split(/,(?![^(]*\))/).map(point => point.trim().match(/calc\([^)]*\)|\S+/g)!.map((value, axis) => {
      const side = (axis ? box.height : box.width) + 4;
      const share = /(-?[\d.]+)%/.exec(value);
      const px = /([+-]?)\s*([\d.]+)px/.exec(value);
      return side * (share ? +share[1] / 100 : 0) + (px ? +`${px[1]}${px[2]}` : 0) - 2;
    })).map(([x, y]) => [x, y, box.width, box.height]);
  });
  const [tl, tr, br, bl] = corners;
  const [, , w, h] = tl;
  const past = [-tl[0], -tl[1], tr[0] - w, -tr[1], br[0] - w, br[1] - h, -bl[0], bl[1] - h];
  for (const reach of past) {
    expect(reach).toBeGreaterThanOrEqual(-0.01);
    expect(reach).toBeLessThanOrEqual(1.21);
  }
  expect(tl[1]).not.toBeCloseTo(tr[1], 1);
  expect(bl[1]).not.toBeCloseTo(br[1], 1);

  const top = () => button.evaluate(element => element.getBoundingClientRect().top);
  const flat = await top();
  await button.hover();
  await expect.poll(top).toBe(flat - 1);
  await page.mouse.down();
  await expect.poll(top).toBe(flat);
});
