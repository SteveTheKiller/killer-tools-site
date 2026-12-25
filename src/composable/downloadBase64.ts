import type { Ref } from 'vue';
import _ from 'lodash';
import { useSaveFile } from './saveFile';

// Small bidirectional MIME ↔ extension map covering everything the app actually downloads.
// Replaces the `mime-types` npm package which depends on Node's `path` module and emits
// browser-compatibility warnings when bundled by Vite.
const mimeToExt: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/json': 'json',
  'application/zip': 'zip',
  'application/xml': 'xml',
  'application/octet-stream': 'bin',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/webp': 'webp',
  'image/bmp': 'bmp',
  'image/x-icon': 'ico',
  'text/plain': 'txt',
  'text/html': 'html',
  'text/css': 'css',
  'text/csv': 'csv',
  'text/markdown': 'md',
  'text/xml': 'xml',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

const extToMime: Record<string, string> = Object.fromEntries(
  Object.entries(mimeToExt).map(([mime, ext]) => [ext, mime]),
);

function getExtensionFromMimeType(mimeType: string): string | undefined {
  return mimeToExt[mimeType.toLowerCase()];
}

function getMimeTypeFromExtension(ext: string): string | undefined {
  return extToMime[ext.replace(/^\./, '').toLowerCase()];
}

export {
  getExtensionFromMimeType,
  getMimeTypeFromBase64,
  getMimeTypeFromExtension,
  previewImageFromBase64,
  useDownloadFileFromBase64,
  useDownloadFileFromBase64Refs,
};

const commonMimeTypesSignatures = {
  'JVBERi0': 'application/pdf',
  'R0lGODdh': 'image/gif',
  'R0lGODlh': 'image/gif',
  'iVBORw0KGgo': 'image/png',
  '/9j/': 'image/jpg',
};

function getMimeTypeFromBase64({ base64String }: { base64String: string }) {
  const [,mimeTypeFromBase64] = base64String.match(/data:(.*?);base64/i) ?? [];

  if (mimeTypeFromBase64) {
    return { mimeType: mimeTypeFromBase64 };
  }

  const inferredMimeType = _.find(commonMimeTypesSignatures, (_mimeType, signature) => base64String.startsWith(signature));

  if (inferredMimeType) {
    return { mimeType: inferredMimeType };
  }

  return { mimeType: undefined };
}

function getFileExtensionFromMimeType({
  mimeType,
  defaultExtension = 'txt',
}: {
  mimeType: string | undefined
  defaultExtension?: string
}) {
  if (mimeType) {
    return getExtensionFromMimeType(mimeType) ?? defaultExtension;
  }

  return defaultExtension;
}

function getFileFromBase64({ sourceValue, filename, extension, fileMimeType }: {
  sourceValue: string
  filename?: string
  extension?: string
  fileMimeType?: string
}) {
  if (sourceValue === '') {
    throw new Error('Base64 string is empty');
  }

  const defaultExtension = extension ?? 'txt';
  const { mimeType } = getMimeTypeFromBase64({ base64String: sourceValue });
  let base64String = sourceValue;
  // A type read from the first characters still leaves plain base64, which a link would take for an address.
  if (!/^\s*data:/i.test(sourceValue)) {
    const targetMimeType = mimeType ?? fileMimeType ?? getMimeTypeFromExtension(defaultExtension);
    base64String = `data:${targetMimeType};base64,${sourceValue}`;
  }

  const cleanExtension = extension ?? getFileExtensionFromMimeType({ mimeType, defaultExtension });
  let cleanFileName = filename ?? `file.${cleanExtension}`;
  if (extension && !cleanFileName.endsWith(`.${extension}`)) {
    cleanFileName = `${cleanFileName}.${cleanExtension}`;
  }

  return { dataUrl: base64String, name: cleanFileName };
}

function useDownloadFileFromBase64({
  source,
  filename,
  extension,
  fileMimeType,
}: {
  source: Ref<string>
  filename?: string
  extension?: string
  fileMimeType?: string
}) {
  const { saveFile } = useSaveFile();

  return {
    async download() {
      const { dataUrl, name } = getFileFromBase64({ sourceValue: source.value, filename, extension, fileMimeType });
      await saveFile(dataUrl, name);
    },
  };
}

function useDownloadFileFromBase64Refs({
  source,
  filename,
  extension,
}: {
  source: Ref<string>
  filename?: Ref<string>
  extension?: Ref<string>
}) {
  const { saveFile } = useSaveFile();

  return {
    async download() {
      const { dataUrl, name } = getFileFromBase64({ sourceValue: source.value, filename: filename?.value, extension: extension?.value });
      await saveFile(dataUrl, name);
    },
  };
}

function previewImageFromBase64(base64String: string): HTMLImageElement {
  if (base64String === '') {
    throw new Error('Base64 string is empty');
  }

  const img = document.createElement('img');
  img.src = base64String;

  const container = document.createElement('div');
  container.appendChild(img);

  const previewContainer = document.getElementById('previewContainer');
  if (previewContainer) {
    previewContainer.innerHTML = '';
    previewContainer.appendChild(container);
  }
  else {
    throw new Error('Preview container element not found');
  }

  return img;
}
