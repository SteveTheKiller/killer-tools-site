import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

const SCRIPTS = { 'BEAM.ps1': { name: 'Beam', description: 'A script.' }, 'DEBLOAT.ps1': { name: 'Debloat', description: 'Another one.' }, 'ORCA.ps1': { name: 'Orca', description: 'And one more.' } };

async function killerScripts(page: Page, { theme = 'dark', accent = 'orange' } = {}) {
  await page.addInitScript(([theme, accent]) => {
    localStorage.setItem('kt-theme', theme);
    localStorage.setItem('kt-accent', accent);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });
  }, [theme, accent]);
  await page.route('**/killer-scripts/main/descriptions.json', route => route.fulfill({ json: SCRIPTS }));
  await page.goto('/killer-scripts');
  await page.locator('.ks-btn-copy').first().waitFor();
}

/** What the button's piece is painted with, and whether that is the color of the page's main buttons. */
function face(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((button) => {
    const main = Object.assign(document.body.appendChild(document.createElement('i')), { style: 'background: var(--kt-main)' });
    const [has, wants] = [getComputedStyle(button, '::before').backgroundImage, getComputedStyle(main).backgroundImage];
    main.remove();
    return { colored: has === wants, raised: getComputedStyle(button, '::after').content !== 'none', up: getComputedStyle(button).translate };
  });
}

test('Copy on a script\'s card is the colored button, Download beside it is gray, and "copied" still shows', async ({ page }) => {
  await killerScripts(page);
  await page.mouse.move(2, 2);
  expect(await face(page, '.ks-btn-copy')).toMatchObject({ colored: true, raised: true });
  expect(await face(page, '.ks-btn-dl')).toMatchObject({ colored: false, raised: false });
  // The visitor's accent and not each script's own
  const faces = await page.locator('.ks-btn-copy').evaluateAll(all => all.map(one => getComputedStyle(one, '::before').backgroundImage));
  expect(new Set(faces).size).toBe(1);

  const copy = page.locator('.ks-btn-copy').first();
  const width = (await copy.boundingBox())!.width;
  await copy.hover();
  await expect.poll(async () => (await face(page, '.ks-btn-copy')).up).toBe('0px -1px');
  await copy.click();
  await expect(copy).toHaveAccessibleName('Copied!');
  await expect(copy.locator('.ks-lbl-done')).toBeVisible();
  await expect(copy.locator('.ks-lbl-idle')).toBeHidden();
  expect((await copy.boundingBox())!.width).toBe(width);
});

test('in Trash Polka Copy is an outline in the accent', async ({ page }) => {
  await killerScripts(page, { theme: 'trashpolka' });
  await page.mouse.move(2, 2);
  const outline = await page.locator('.ks-btn-copy').first().evaluate((button) => {
    const accent = Object.assign(document.body.appendChild(document.createElement('i')), { style: 'color: var(--kt-accent)' });
    const [edge, face, wants] = [getComputedStyle(button, '::after').backgroundColor, getComputedStyle(button, '::before').backgroundColor, getComputedStyle(accent).color];
    accent.remove();
    return { edge: edge === wants, face };
  });
  expect(outline).toEqual({ edge: true, face: 'rgba(0, 0, 0, 0.55)' });
});

for (const [path, count] of [['/killer-modules', 2], ['/ascii-word-art', 1], ['/html-entities', 2], ['/og-meta-generator', 1], ['/roman-numeral-converter', 2], ['/text-to-binary', 2], ['/text-to-nato-alphabet', 1]] as const) {
  test(`copying is the colored button where a card has no other main one, ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.locator('.tool-content .kt-cut, .tool-content .kt-field').first().waitFor();
    const field = page.locator('.tool-content').locator('textarea:visible, input[type="text"]:visible, input:not([type]):visible').first();
    if (path !== '/killer-modules' && path !== '/roman-numeral-converter') {
      await field.fill('Killer');
    }
    await expect.poll(() => page.locator('.tool-content .kt-cut-main').count()).toBeGreaterThanOrEqual(count);
    expect(await page.locator('.tool-content .kt-cut-main').evaluateAll(all => all.filter(one => !/cop/i.test(one.textContent!)).length)).toBe(0);
  });
}
