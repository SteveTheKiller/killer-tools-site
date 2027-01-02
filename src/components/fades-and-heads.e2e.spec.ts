import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

async function open(page: Page, path: string, { theme = 'dark', lang = 'en', width = 1280 } = {}) {
  await page.setViewportSize({ width, height: 700 });
  await page.addInitScript(([theme, lang]) => {
    localStorage.setItem('kt-theme', theme);
    localStorage.setItem('locale', lang);
  }, [theme, lang]);
  await page.goto(path);
  await page.locator('.n-layout.content > .n-layout-scroll-container').waitFor();
}

/** How strong the fades at the top and the foot of the pane are, from 0 to 1. */
function fades(page: Page) {
  return page.locator('.n-layout.content').evaluate(pane => ['::before', '::after'].map(side => Number(getComputedStyle(pane, side).opacity)));
}

function scrollTo(page: Page, top: number) {
  return page.locator('.n-layout.content > .n-layout-scroll-container').evaluate((scroller, top) => {
    scroller.scrollTop = top < 0 ? scroller.scrollHeight : top;
  }, top);
}

for (const width of [1280, 390]) {
  test(`the page fades only where there is more of it, at ${width}px`, async ({ page }) => {
    await open(page, '/port-protocol-reference', { width });
    await expect.poll(() => fades(page)).toEqual([0, 1]);
    await scrollTo(page, 32);
    await expect.poll(() => fades(page)).toEqual([0.5, 1]);
    await scrollTo(page, 300);
    await expect.poll(() => fades(page)).toEqual([1, 1]);
    await scrollTo(page, -1);
    await expect.poll(() => fades(page)).toEqual([1, 0]);
  });
}

test('the fade is 64 pixels high, and an eighth of the pane in a low window', async ({ page }) => {
  await open(page, '/port-protocol-reference');
  const size = () => page.locator('.n-layout.content').evaluate(pane => Number.parseFloat(getComputedStyle(pane, '::after').getPropertyValue('--fade-size')));
  await expect.poll(size).toBe(64);
  await page.setViewportSize({ width: 1280, height: 380 });
  const eighth = await page.locator('.n-layout.content > .n-layout-scroll-container').evaluate(scroller => Math.round(scroller.clientHeight / 8));
  expect(eighth).toBeLessThan(64);
  await expect.poll(size).toBe(eighth);
});

test('the fade is the pane\'s own paper, so it can\'t be seen where there is nothing on the page, exposure', async ({ page }) => {
  await open(page, '/port-protocol-reference', { theme: 'exposure' });
  await expect.poll(() => page.locator('html').evaluate(html => html.style.getPropertyValue('--kt-ex-page'))).toContain('url');
  const [pane, ...fade] = await page.locator('.n-layout.content').evaluate(pane => [undefined, '::before', '::after'].map((side) => {
    const { backgroundImage, backgroundColor, backgroundBlendMode, backgroundAttachment, backgroundSize } = getComputedStyle(pane, side);
    return [backgroundImage, backgroundColor, backgroundBlendMode, backgroundAttachment, backgroundSize];
  }));
  expect(fade).toEqual([pane, pane]);
});

test('a page that fits has no fade', async ({ page }) => {
  await open(page, '/ip-lookup');
  await expect(page.locator('.search-tip')).toBeVisible();
  expect(await fades(page)).toEqual([0, 0]);
});

for (const lang of ['en', 'ar']) {
  test(`the fade leaves the scroll bar free and lets clicks through, ${lang}`, async ({ page }) => {
    await open(page, '/port-protocol-reference', { lang });
    await scrollTo(page, 300);
    const { bar, cut, clicks } = await page.locator('.n-layout.content').evaluate((pane) => {
      const scroller = pane.querySelector<HTMLElement>(':scope > .n-layout-scroll-container')!;
      const style = getComputedStyle(pane, '::before');
      return { bar: scroller.offsetWidth - scroller.clientWidth, cut: style.clipPath, clicks: style.pointerEvents };
    });
    expect(clicks).toBe('none');
    // inset(top right bottom left). The left one may be left out when it is the same as the right one.
    const [, right, , left = right] = cut.match(/^inset\((.*)\)$/)![1].replace(/calc\([^)]*\)/, 'c').split(' ');
    expect(lang === 'ar' ? left : right).toBe(`${bar}px`);
  });
}

for (const theme of ['greed', 'light']) {
  test(`every second row has a stripe between the outer edges of the headings, ${theme}`, async ({ page }) => {
    await open(page, '/exposure-equivalence', { theme });
    const { rows, outer, lefts } = await page.locator('.ee-table').evaluate((table) => {
      const paint = (cell: Element) => {
        const { content, backgroundImage, backgroundColor } = getComputedStyle(cell, '::before');
        return content === 'none' ? '' : backgroundImage === 'none' ? backgroundColor : backgroundImage;
      };
      const body = [...table.querySelectorAll('tbody tr')];
      const first = getComputedStyle(body[1].firstElementChild!, '::before');
      const row = body[1].getBoundingClientRect();
      const left = row.left + Number.parseFloat(first.left);
      const edges = [...table.querySelectorAll('.kt-head')].map((head) => {
        const { left, right } = head.getBoundingClientRect();
        const face = getComputedStyle(head, '::before');
        return [left + Number.parseFloat(face.left), right - Number.parseFloat(face.right)];
      });
      return {
        rows: body.map(row => ({ on: row.classList.contains('kt-row-on'), tone: paint(row.firstElementChild!), behind: getComputedStyle(row).backgroundColor })),
        outer: [[left, left + Number.parseFloat(first.width)], [edges[0][0], edges[edges.length - 1][1]]].map(pair => pair.map(Math.round)),
        lefts: [...table.querySelectorAll('tr')].map(row => [...row.children].map(cell => Math.round(cell.getBoundingClientRect().left)).join()),
      };
    });
    expect(outer[0]).toEqual(outer[1]);
    expect(new Set(lefts).size).toBe(1);
    const stripe = theme === 'light' ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.06)';
    // The highlighted row has the gradient of whatever else is selected
    const picked = rows.find(row => row.on)!.tone;
    expect(picked).toContain('gradient');
    expect(rows.map(row => row.tone)).toEqual(rows.map((row, i) => row.on ? picked : i % 2 ? stripe : ''));
    expect(new Set(rows.map(row => row.behind))).toEqual(new Set(['rgba(0, 0, 0, 0)']));
  });
}

test('no end of a stripe looks like another one near it, and none is upright', async ({ page }) => {
  await open(page, '/exposure-equivalence');
  // The shapes don't depend on the tool, so the table is made longer than any tool has it
  const ends = await page.locator('.ee-table tbody').evaluate((body) => {
    const row = body.querySelector('tr:not(.kt-row-on)')!;
    body.replaceChildren(...Array.from({ length: 400 }, () => row.cloneNode(true)));
    return [...body.children].filter((_, i) => i % 2).map((row) => {
      const [topLeft, topRight, bottomRight, bottomLeft] = getComputedStyle(row.firstElementChild!, '::before').clipPath.match(/polygon\((.*)\)/)![1].split(/,(?![^(]*\))/);
      const inset = (corner: string) => Math.abs([...corner.trim().replace(/ (?:0|0px|100%)$/, '').matchAll(/([+-]?) ?(-?[\d.]+)px/g)].reduce((sum, [, sign, number]) => sum + Number(number) * (sign === '-' ? -1 : 1), 0));
      return { left: [inset(topLeft), inset(bottomLeft)], right: [inset(topRight), inset(bottomRight)] };
    });
  });
  expect(ends).toHaveLength(200);
  for (const { left, right } of ends) {
    expect(Math.abs(left[0] - left[1])).toBeGreaterThanOrEqual(4);
    expect(Math.abs(right[0] - right[1])).toBeGreaterThanOrEqual(4);
  }
  // However far down you look, the stripes there don't follow the same order again
  const shapes = ends.map(end => JSON.stringify(end));
  for (let step = 1; step <= 150; step++) {
    const pairs = shapes.slice(step).filter((shape, i) => shape === shapes[i]).length;
    expect(pairs / (shapes.length - step), `every ${step} stripes`).toBeLessThan(0.25);
  }
});

test('the matches of a regular expression are a table like the others', async ({ page }) => {
  await open(page, '/regex-tester');
  const [regex, text] = await page.locator('textarea').all();
  await regex.fill('(\\w)(\\d)');
  await text.fill('a1 b2 c3 d4');
  await expect(page.locator('.rt-matches .kt-head')).toHaveCount(4);
  await expect(page.locator('.rt-matches .kt-rows > tr')).toHaveCount(4);
});

// The rows in each list or section, where that doesn't depend on the day or the device
const LISTS: [path: string, sections: number[] | null, typed?: string][] = [
  ['/base-converter', [6]],
  ['/case-converter', null, 'killer tools'],
  ['/color-converter', null],
  ['/crontab-generator', null],
  ['/date-converter', null],
  ['/device-information', null],
  ['/hash-text', [8]],
  ['/ipv4-range-expander', [4]],
  ['/ipv4-subnet-calculator', null],
  ['/ipv6-ula-generator', [3], '20:37:06:12:34:56'],
  ['/jwt-parser', [2, 3]],
  ['/keycode-info', null],
  ['/otp-generator', [2, 4]],
  ['/password-strength-analyser', null, 'killer'],
  ['/phone-parser-and-formatter', null, '+1 415 555 0132'],
  ['/temperature-converter', null],
  ['/text-to-nato-alphabet', [6], 'killer'],
  ['/url-parser', null],
  ['/user-agent-parser', null],
];
for (const theme of ['dark', 'light']) {
  test(`a list without headings has stripes and no lines, in each section for itself, ${theme}`, async ({ page }) => {
    test.setTimeout(180_000);
    for (const [path, sections, typed] of LISTS) {
      await open(page, path, { theme });
      if (typed) {
        await page.locator('.tool-content :is(input, textarea)').first().fill(typed);
      }
      await expect(page.locator('.tool-content .kt-rows').first(), path).toBeVisible();
      const lists = await page.locator('.tool-content .kt-rows').evaluateAll(lists => lists.map(list => [...list.children].map((row) => {
        const { borderTopWidth, borderBottomWidth } = getComputedStyle(row);
        const face = getComputedStyle(row.matches('tr') ? row.firstElementChild! : row, '::before');
        return `${borderTopWidth} ${borderBottomWidth} ${face.content === 'none' ? '' : face.backgroundColor}`;
      })));
      const stripe = theme === 'light' ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.06)';
      expect(lists, path).toEqual(lists.map(rows => rows.map((_, i) => `0px 0px ${rows.length > 2 && i % 2 ? stripe : ''}`)));
      if (sections) {
        expect(lists.map(rows => rows.length), path).toEqual(sections);
      }
    }
  });
}

test('an empty check box has the fill and the line of a text field', async ({ page }) => {
  for (const theme of ['dark', 'light']) {
    await open(page, '/chmod-calculator', { theme });
    const { box, field } = await page.locator('.ch-checkbox:not(.ch-checkbox-on)').first().evaluate((box) => {
      const { backgroundColor, borderTopColor } = getComputedStyle(box);
      const probe = document.createElement('i');
      probe.style.cssText = 'background: var(--kt-input); color: var(--kt-field-line)';
      document.body.append(probe);
      const field = getComputedStyle(probe);
      return { box: [backgroundColor, borderTopColor], field: [field.backgroundColor, field.color] };
    });
    expect(box, theme).toEqual(field);
  }
});

for (const [path, count] of [['/exposure-equivalence', 2], ['/chmod-calculator', 3]] as const) {
  test(`every column of ${path} has its own piece of paper as a heading`, async ({ page }) => {
    await open(page, path);
    const heads = page.locator('.kt-head');
    await expect(heads).toHaveCount(count);
    for (const head of await heads.all()) {
      const look = await head.evaluate((element) => {
        const face = getComputedStyle(element, '::after');
        const { height } = element.getBoundingClientRect();
        const { backgroundColor, borderBottomWidth } = getComputedStyle(element);
        return { height: Math.round(height), backgroundColor, borderBottomWidth, grain: face.backgroundImage !== 'none' };
      });
      expect(look).toEqual({ height: 32, backgroundColor: 'rgba(0, 0, 0, 0)', borderBottomWidth: '0px', grain: true });
    }
  });
}
