import { expect, test } from '@playwright/test';

for (const theme of ['dark', 'light', 'trashpolka']) {
  test(`the open tab's stroke fills it, and a closed one lifts as a loose piece, ${theme}`, async ({ page }) => {
    await page.addInitScript(theme => localStorage.setItem('kt-theme', theme), theme);
    await page.goto('/qrcode-generator');
    const [open, closed] = [page.locator('.kt-tab').nth(0), page.locator('.kt-tab').nth(1)];
    const stroke = (tab: typeof open) => tab.evaluate((tab) => {
      const name = tab.querySelector<HTMLElement>('.kt-tab-name')!;
      const svg = decodeURIComponent(name.style.getPropertyValue('--marker-stroke'));
      if (!svg) {
        return undefined;
      }
      const [, width, height] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)!.map(Number);
      const points = [...svg.matchAll(/[ML]([\d.-]+) ([\d.-]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
      const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
      const box = tab.getBoundingClientRect();
      const layer = getComputedStyle(name, '::before');
      return {
        whole: Math.abs(width - box.width) < 1 && Math.abs(height - box.height) < 1 && Math.abs(Number.parseFloat(layer.width) - box.width) < 1,
        left: Math.min(...xs),
        right: width - Math.max(...xs),
        top: Math.min(...ys),
        bottom: height - Math.max(...ys),
      };
    });
    await expect.poll(() => stroke(open)).toBeTruthy();
    const filled = (await stroke(open))!;
    expect(filled.whole).toBe(true);
    for (const side of ['left', 'right', 'top', 'bottom'] as const) {
      expect(filled[side], side).toBeGreaterThanOrEqual(2.5);
      expect(filled[side], side).toBeLessThanOrEqual(10);
    }
    expect(await stroke(closed)).toBeUndefined();

    const at = (await closed.boundingBox())!.y;
    await closed.hover();
    await expect.poll(() => closed.evaluate(tab => [getComputedStyle(tab).translate, getComputedStyle(tab, '::before').clipPath.startsWith('polygon'), getComputedStyle(tab, '::before').backgroundImage === 'none' && getComputedStyle(tab, '::after').backgroundImage.includes('gradient')])).toEqual(['0px -1px', true, true]);
    expect((await closed.boundingBox())!.y).toBeCloseTo(at - 1, 1);

    await closed.click();
    await expect.poll(() => stroke(closed)).toBeTruthy();
    await expect.poll(() => stroke(open)).toBeUndefined();
  });
}
