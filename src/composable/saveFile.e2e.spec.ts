import type { Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const cannotSave = 'This version of the Android app can\'t save files. Open killertools.net in your browser to download this.';
const saved = 'Saved to your Downloads folder.';
const failed = 'The file couldn\'t be saved.';

const onePixelPng = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

interface SavedFile { name: string, data: string }

// The app's web view brings androidBridge, and Capacitor lists the app's own plugins beside it.
// An app from before the Downloads plugin has the bridge and not the plugin.
async function insideApp(page: Page, { answer }: { answer?: 'downloads' | 'cancelled' | 'error' } = {}) {
  await page.addInitScript((answer) => {
    const files: { name: string, data: string }[] = [];
    Object.assign(window, { androidBridge: { postMessage() {} }, savedFiles: files });
    if (answer) {
      Object.assign(window, {
        Capacitor: {
          PluginHeaders: [{ name: 'Downloads', methods: [{ name: 'save', rtype: 'promise' }] }],
          nativePromise: async (_plugin: string, _method: string, file: { name: string, data: string }) => {
            files.push(file);
            if (answer === 'error') {
              throw new Error('No space left on device');
            }
            return { place: answer };
          },
        },
      });
    }
  }, answer);
}

function savedFiles(page: Page): Promise<SavedFile[]> {
  return page.evaluate(() => (window as any).savedFiles);
}

async function drawSignature(page: Page) {
  const canvas = page.locator('canvas').first();
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.3);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5, { steps: 5 });
  await page.mouse.up();
}

const tools = [
  {
    path: '/svg-placeholder-generator',
    button: 'Download svg',
    file: 'file.svg',
    starts: '<svg',
    prepare: async (_page: Page) => {},
  },
  {
    // Pasted as it often comes: plain base64, without "data:image/png;base64," in front.
    path: '/base64-file-converter',
    button: 'Download file',
    file: 'file.png',
    starts: '\x89PNG',
    prepare: async (page: Page) => page.locator('.bf-textarea').first().fill(onePixelPng),
  },
  {
    path: '/qrcode-generator',
    button: 'Download PNG',
    file: 'qr-code.png',
    starts: '\x89PNG',
    prepare: async (_page: Page) => {},
  },
  {
    path: '/signature-creator',
    button: 'Download transparent PNG',
    file: 'signature.png',
    starts: '\x89PNG',
    prepare: drawSignature,
  },
] as const;

for (const { path, button, file, starts, prepare } of tools) {
  test.describe(`Saving a file from ${path}`, () => {
    test('the website downloads it', async ({ page }) => {
      await page.goto(path);
      await prepare(page);
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: button }).click();

      expect((await download).suggestedFilename()).toBe(file);
      expect((await readFile(await (await download).path())).subarray(0, starts.length).toString('latin1')).toBe(starts);
      await expect(page.getByText(saved)).toHaveCount(0);
    });

    test('the Android app saves it and says where', async ({ page }) => {
      await insideApp(page, { answer: 'downloads' });
      await page.goto(path);
      await prepare(page);
      await page.getByRole('button', { name: button }).click();

      await expect(page.getByText(saved)).toBeVisible();
      const files = await savedFiles(page);
      expect(files.map(({ name }) => name)).toEqual([file]);
      expect(atob(files[0].data).slice(0, starts.length)).toBe(starts);
    });

    test('an Android app that can\'t save says so and offers no button', async ({ page }) => {
      await insideApp(page);
      await page.goto(path);
      await prepare(page);

      await expect(page.getByText(cannotSave)).toBeVisible();
      await expect(page.getByRole('button', { name: button })).toHaveCount(0);
    });
  });
}

test.describe('Saving a picture without its background from /signature-creator', () => {
  // The real remover downloads a large model. Only the dev server serves it as a file of its own, which a stand-in can replace.
  test.skip(!process.env.NO_WEB_SERVER, 'Run with test:e2e:dev');

  const button = 'Download PNG (no background)';

  async function removeBackground(page: Page) {
    await page.route(/imgly_background-removal/, route => route.fulfill({
      contentType: 'text/javascript',
      body: `export const removeBackground = async () => new Blob([Uint8Array.from(atob('${onePixelPng}'), c => c.charCodeAt(0))], { type: 'image/png' });`,
    }));
    await page.goto('/signature-creator');
    await page.getByRole('button', { name: 'Remove Background', exact: true }).click();
    await page.locator('input[type=file]').setInputFiles({ name: 'my.photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('a picture') });
    await page.getByRole('button', { name: '⚡ Remove background' }).click();
    await expect(page.locator('img[src^="blob:"]')).toBeVisible();
  }

  test('the website downloads it', async ({ page }) => {
    await removeBackground(page);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: button }).click();

    expect((await download).suggestedFilename()).toBe('my.photo-no-bg.png');
    expect((await readFile(await (await download).path())).toString('base64')).toBe(onePixelPng);
  });

  test('the Android app saves it', async ({ page }) => {
    await insideApp(page, { answer: 'downloads' });
    await removeBackground(page);
    await page.getByRole('button', { name: button }).click();

    await expect(page.getByText(saved)).toBeVisible();
    expect(await savedFiles(page)).toEqual([{ name: 'my.photo-no-bg.png', data: onePixelPng }]);
  });

  test('an Android app that can\'t save says so and offers no button', async ({ page }) => {
    await insideApp(page);
    await removeBackground(page);

    await expect(page.getByText(cannotSave)).toBeVisible();
    await expect(page.getByRole('button', { name: button })).toHaveCount(0);
  });
});

for (const [path, file] of [['/qrcode-generator', 'qr-code.png'], ['/password-generator', 'password-qr.png']]) {
  test.describe(`The enlarged QR code in ${path}`, () => {
    const toolbar = '.n-image-preview-toolbar .n-base-icon';

    async function enlarge(page: Page) {
      await page.goto(path);
      await page.locator('.qr-image img').first().click();
      await expect(page.locator(toolbar).first()).toBeVisible();
    }

    test('the website downloads it', async ({ page }) => {
      await enlarge(page);
      await expect(page.locator(toolbar)).toHaveCount(7);
      const download = page.waitForEvent('download');
      await page.locator(toolbar).nth(5).click();

      expect((await download).suggestedFilename()).toBe(file);
    });

    test('the Android app saves it', async ({ page }) => {
      await insideApp(page, { answer: 'downloads' });
      await enlarge(page);
      await page.locator(toolbar).nth(5).click();

      await expect(page.getByText(saved)).toBeVisible();
      expect((await savedFiles(page)).map(({ name }) => name)).toEqual([file]);
    });

    test('an Android app that can\'t save shows no Download button there', async ({ page }) => {
      await insideApp(page);
      await enlarge(page);

      await expect(page.locator(toolbar)).toHaveCount(6);
    });
  });
}

test.describe('Saving a file in the Android app', () => {
  test('says when it didn\'t work', async ({ page }) => {
    await insideApp(page, { answer: 'error' });
    await page.goto('/svg-placeholder-generator');
    await page.getByRole('button', { name: 'Download svg' }).click();

    await expect(page.getByText(failed)).toBeVisible();
  });

  test('says nothing when the user cancels', async ({ page }) => {
    await insideApp(page, { answer: 'cancelled' });
    await page.goto('/svg-placeholder-generator');
    await page.getByRole('button', { name: 'Download svg' }).click();

    await expect.poll(async () => (await savedFiles(page)).length).toBe(1);
    await expect(page.getByText(saved)).toHaveCount(0);
    await expect(page.getByText(failed)).toHaveCount(0);
  });
});
