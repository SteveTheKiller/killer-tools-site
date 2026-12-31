import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 } });

const moving = (icon: Locator) => icon.evaluate(svg => svg.getAnimations({ subtree: true }).length > 0);
/** The picture's address, once it is really drawn. */
function drawing(icon: Locator) {
  return icon.evaluate(async (image: HTMLImageElement) => {
    await image.decode();
    return image.src;
  });
}

async function search(page: Page, name: string) {
  await expect(page.locator('.palette-btn')).toBeVisible();
  await page.keyboard.press('Control+k');
  await page.locator('.palette-card input').fill(name);
  return page.locator('.cp-option', { hasText: name }).first();
}

test('a tool has the same icon in the sidebar, on its card, in the search and on its own page', async ({ page }) => {
  await page.goto('/domain-lookup');
  const header = page.locator('.tool-header-icon');
  const own = await drawing(header);
  expect(own.length).toBeGreaterThan(100);
  expect((await header.boundingBox())!.width).toBe(48);
  expect(await drawing(page.locator('.n-menu-item-content--selected .kt-icon'))).toBe(own);

  const found = (await search(page, 'Domain Lookup')).locator('.kt-icon');
  expect(await drawing(found)).toBe(own);
  expect((await found.boundingBox())!.width).toBe(32);

  await page.goto('/');
  const card = page.locator('.tc-link[href="/domain-lookup"] .kt-icon').first();
  expect(await drawing(card)).toBe(own);
  const box = (await card.boundingBox())!;
  expect([box.width, box.height]).toEqual([32, 32]);
  const row = (await page.locator('.n-menu .kt-icon').first().boundingBox())!;
  expect([row.width, row.height]).toEqual([20, 20]);
});

test('no icon is faded', async ({ page }) => {
  for (const path of ['/', '/cve-lookup', '/json-converter', '/uuid-generator']) {
    await page.goto(path);
    await expect(page.locator('.kt-icon').first()).toBeVisible();
    expect(await page.evaluate(() => [...document.querySelectorAll('.kt-icon')].filter(icon => icon.checkVisibility()).filter((icon) => {
      for (let at: Element | null = icon; at; at = at.parentElement) {
        if (Number(getComputedStyle(at).opacity) < 1 && !at.matches(':disabled, .disabled')) {
          return true;
        }
      }
      return false;
    }).map(icon => icon.parentElement!.className))).toEqual([]);
  }
});

test('the bug on CVE Lookup runs under the pointer and with the keyboard, and no other icon moves', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('.tc-link[href="/cve-lookup"]').first();
  const bug = card.locator('.kt-icon').first();
  await card.scrollIntoViewIfNeeded();
  expect(await moving(bug)).toBe(false);
  await card.locator('.tc-desc').hover();
  await expect.poll(() => moving(bug)).toBe(true);

  const other = page.locator('.tc-link[href="/domain-lookup"]').first();
  await other.hover();
  await expect.poll(() => moving(bug)).toBe(false);
  expect(await moving(other.locator('.kt-icon').first())).toBe(false);

  await page.mouse.move(2, 2);
  await page.keyboard.press('Shift');
  await card.focus();
  await expect.poll(() => moving(bug)).toBe(true);
  await card.blur();
  await expect.poll(() => moving(bug)).toBe(false);
});

test('the bug runs in the search on the row that is picked or pointed at', async ({ page }) => {
  await page.goto('/about');
  const found = await search(page, 'CVE Lookup');
  const bug = found.locator('.kt-icon');
  await expect(found).toBeVisible();
  for (let i = 0; i < 12 && await found.getAttribute('aria-selected') !== 'true'; i++) {
    await page.keyboard.press('ArrowDown');
  }
  await expect(found).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => moving(bug)).toBe(true);

  await page.keyboard.press('ArrowDown');
  await expect(found).toHaveAttribute('aria-selected', 'false');
  await expect.poll(() => moving(bug)).toBe(false);
  await found.hover();
  await expect.poll(() => moving(bug)).toBe(true);
});

/** Whether two pictures of the icon, a moment apart, differ. */
async function runs(page: Page, icon: Locator) {
  await page.waitForTimeout(400);
  const first = await icon.screenshot();
  await page.waitForTimeout(130);
  return !first.equals(await icon.screenshot());
}

// "Animation effects" is off on many Windows computers, and the browser then asks every page for less motion. The bug is
// small and only runs under the pointer, so it runs there too, as in the apps.
test.describe('with animations turned off in the system', () => {
  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

  test('the bug runs on the card', async ({ page }) => {
    await page.goto('/');
    const card = page.locator('.tc-link[href="/cve-lookup"]').first();
    const bug = card.locator('.kt-icon').first();
    await card.scrollIntoViewIfNeeded();
    expect(await runs(page, bug)).toBe(false);
    await card.locator('.tc-desc').hover();
    expect(await runs(page, bug)).toBe(true);
    await page.mouse.move(2, 2);
    expect(await runs(page, bug)).toBe(false);
  });

  test('the bug runs in the search', async ({ page }) => {
    await page.goto('/about');
    const found = await search(page, 'CVE Lookup');
    await found.hover();
    expect(await runs(page, found.locator('.kt-icon'))).toBe(true);
  });

  for (const path of ['/about', '/cve-lookup']) {
    test(`the bug runs in the sidebar under the pointer and with the keyboard, on ${path}`, async ({ page }) => {
      await page.goto(path);
      const row = page.locator('.n-menu-item-content', { hasText: 'CVE Lookup' }).first();
      const bug = row.locator('.kt-icon');
      await page.mouse.move(700, 5);
      expect(await runs(page, bug)).toBe(false);
      // At the far end of the row, away from the icon and the words
      const { width, height } = (await row.boundingBox())!;
      await row.hover({ position: { x: width - 12, y: height / 2 } });
      expect(await runs(page, bug)).toBe(true);
      await page.mouse.move(700, 5);
      expect(await runs(page, bug)).toBe(false);

      await page.keyboard.press('Shift');
      await row.locator('a').focus();
      expect(await runs(page, bug)).toBe(true);
      await row.locator('a').blur();
      expect(await runs(page, bug)).toBe(false);
    });
  }

  test('the bug beside the title runs under the pointer, also when the page came from another tool', async ({ page }) => {
    await page.goto('/domain-lookup');
    await page.locator('.tool-header-icon').waitFor();
    await page.locator('.n-menu-item-content a', { hasText: 'CVE Lookup' }).first().click();
    await expect(page.locator('.tool-title-compact')).toHaveText('CVE Lookup');
    const bug = page.locator('.tool-header-icon');
    await page.mouse.move(700, 5);
    expect(await runs(page, bug)).toBe(false);
    await bug.hover();
    expect(await runs(page, bug)).toBe(true);
    await page.mouse.move(700, 5);
    expect(await runs(page, bug)).toBe(false);
  });
});
