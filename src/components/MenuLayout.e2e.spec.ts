import { expect, test } from '@playwright/test';

// Firefox draws text with ClearType only when the layer that scrolls has a solid background of its own.
// Chrome's menu has ClearType without it, and with it Chrome draws the text of the page gray.
// Headless Firefox never shows ClearType, so this looks at the background instead.
for (const theme of ['black', 'light', 'delirium', 'trashpolka']) {
  test(`The scrolling menu has the sidebar's background only in Firefox, in ${theme}`, async ({ page, browserName }) => {
    await page.addInitScript(theme => localStorage.setItem('kt-theme', theme), theme);
    await page.goto('/bcrypt');
    await expect(page.locator('html')).toHaveAttribute('data-kt-theme', theme);

    const [sidebar, menu] = await page.locator('#kt-sider, #kt-sider .n-scrollbar-content').evaluateAll(elements => elements.map((element) => {
      const { backgroundAttachment, backgroundColor, backgroundImage, backgroundPosition, backgroundRepeat, backgroundSize } = getComputedStyle(element);
      return { backgroundAttachment, backgroundColor, backgroundImage, backgroundPosition, backgroundRepeat, backgroundSize };
    }));

    expect(sidebar.backgroundImage).not.toBe('none');
    if (browserName === 'firefox') {
      // A gradient pinned to the window counts as see-through. Trash Polka's art stays pinned and counts as solid.
      expect(menu).toEqual({ ...sidebar, backgroundAttachment: theme === 'trashpolka' ? 'scroll, fixed, fixed' : 'scroll, scroll' });
    }
    else {
      expect(menu).toMatchObject({ backgroundColor: 'rgba(0, 0, 0, 0)', backgroundImage: 'none' });
    }
  });
}
