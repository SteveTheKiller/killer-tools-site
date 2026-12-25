import { expect, test } from '@playwright/test';

const notInApp = 'The camera isn\'t available in the Android app. Open killertools.net in your browser to use this tool.';

test.describe('Tool - Camera recorder', () => {
  test('in the Android app it says that the camera is not available, and never asks for it', async ({ page }) => {
    // The app's web view brings this bridge, and Capacitor tells the platform by it.
    await page.addInitScript(() => {
      Object.assign(window, { androidBridge: { postMessage() {} }, cameraRequests: 0 });
      const { mediaDevices } = navigator;
      if (mediaDevices) {
        mediaDevices.getUserMedia = async () => {
          (window as any).cameraRequests++;
          throw new DOMException('Permission denied', 'NotAllowedError');
        };
      }
    });
    await page.goto('/camera-recorder');

    await expect(page.getByText(notInApp)).toBeVisible();
    await expect(page.locator('.cr-wrap button')).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).cameraRequests)).toBe(0);
  });

  test('on the website it still offers the camera', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: Object.assign(new EventTarget(), {
          enumerateDevices: async () => [],
          getUserMedia: async () => { throw new DOMException('Permission denied', 'NotAllowedError'); },
        }),
      });
    });
    await page.goto('/camera-recorder');

    await expect(page.getByRole('button', { name: 'Grant permission' })).toBeVisible();
    await expect(page.getByText(notInApp)).toHaveCount(0);
  });
});
