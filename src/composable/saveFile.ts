import type { VNode } from 'vue';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { useMessage } from 'naive-ui';
import { h } from 'vue';

interface DownloadsPlugin {
  /** `data` is plain base64. `picked` means that the user chose the place in Android's own dialog. */
  save: (file: { name: string, data: string }) => Promise<{ place: 'downloads' | 'picked' | 'cancelled' }>
}

// Android's web view ignores download links, so the app saves the file itself. DownloadsPlugin.java in the
// Android project is the other half.
const Downloads = registerPlugin<DownloadsPlugin>('Downloads');

// False in an Android app from before the plugin.
const canSaveFiles = !Capacitor.isNativePlatform() || Capacitor.isPluginAvailable('Downloads');

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function saveInBrowser(content: string | Blob, name: string) {
  const href = typeof content === 'string' ? content : URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
  if (typeof content !== 'string') {
    setTimeout(() => URL.revokeObjectURL(href), 60_000);
  }
}

/** Toolbar of an enlarged n-image. Its own Download button clicks a link without a name, which browsers refuse for a data URL. */
export function pictureToolbar(download: () => void) {
  return ({ nodes }: { nodes: Record<string, VNode> }) => [
    nodes.rotateCounterclockwise,
    nodes.rotateClockwise,
    nodes.resizeToOriginalSize,
    nodes.zoomOut,
    nodes.zoomIn,
    canSaveFiles && h('span', {
      style: 'display: contents',
      onClickCapture: (event: Event) => {
        event.stopPropagation();
        download();
      },
    }, [nodes.download]),
    nodes.close,
  ];
}

export function useSaveFile() {
  const message = useMessage();
  const { t } = useI18n();

  return {
    /** When false, show SaveFileNote in place of the button. */
    canSaveFiles,

    /** `content` is a base64 data URL or a Blob. Pass the Blob and not its URL: the site's security policy doesn't let a script read that back. */
    async saveFile(content: string | Blob, name: string) {
      if (!Capacitor.isNativePlatform()) {
        saveInBrowser(content, name);
        return;
      }

      try {
        const dataUrl = typeof content === 'string' ? content : await readAsDataUrl(content);
        const { place } = await Downloads.save({ name, data: dataUrl.slice(dataUrl.indexOf(',') + 1) });
        if (place === 'downloads') {
          message.success(t('components.saveFile.saved'));
        }
      }
      catch {
        message.error(t('components.saveFile.failed'));
      }
    },
  };
}
