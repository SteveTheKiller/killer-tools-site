import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';

// Reads QR codes from local PNG and BMP files with the same KillerTools decoder the website runs in the browser.
export const maxImageBytes = 32_000_000;
const maxPixels = 16_000_000;
const runtimeRoot = new URL('./qr-reader-runtime/', import.meta.url);
let reader;

function fail(message) {
  throw new Error(message);
}

function checkSize(width, height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    fail('The image size is invalid.');
  }
  if (width * height > maxPixels) {
    fail('The image must contain at most 16 million pixels.');
  }
}

const adam7 = [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]];

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function unfilter(data, offset, rows, stride, bpp) {
  const out = Buffer.alloc(rows * stride);
  for (let y = 0; y < rows; y++) {
    const type = data[offset++];
    const row = y * stride;
    if (offset + stride > data.length) {
      fail('The PNG image data is truncated.');
    }
    for (let x = 0; x < stride; x++) {
      const raw = data[offset + x];
      const left = x >= bpp ? out[row + x - bpp] : 0;
      const up = y > 0 ? out[row - stride + x] : 0;
      const corner = y > 0 && x >= bpp ? out[row - stride + x - bpp] : 0;
      const value = type === 0 ? 0 : type === 1 ? left : type === 2 ? up : type === 3 ? (left + up) >> 1 : type === 4 ? paeth(left, up, corner) : fail('The PNG filter is invalid.');
      out[row + x] = (raw + value) & 255;
    }
    offset += stride;
  }
  return { out, offset };
}

export function decodePng(bytes) {
  if (bytes.length < 8 || bytes.readUInt32BE(0) !== 0x89504E47 || bytes.readUInt32BE(4) !== 0x0D0A1A0A) {
    fail('The file is not a PNG image.');
  }
  let width = 0;
  let height = 0;
  let depth = 0;
  let color = 0;
  let interlace = 0;
  let palette;
  let alpha;
  const idat = [];
  for (let at = 8; at + 8 <= bytes.length;) {
    const length = bytes.readUInt32BE(at);
    const type = bytes.toString('latin1', at + 4, at + 8);
    const body = bytes.subarray(at + 8, at + 8 + length);
    if (body.length !== length) {
      fail('The PNG image is truncated.');
    }
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      depth = body[8];
      color = body[9];
      interlace = body[12];
      checkSize(width, height);
    }
    else if (type === 'PLTE') {
      palette = body;
    }
    else if (type === 'tRNS') {
      alpha = body;
    }
    else if (type === 'IDAT') {
      idat.push(body);
    }
    else if (type === 'IEND') {
      break;
    }
    at += 12 + length;
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[color];
  if (!width || !channels || ![1, 2, 4, 8, 16].includes(depth) || (color === 3 && !palette)) {
    fail('The PNG format is not supported.');
  }
  const data = inflateSync(Buffer.concat(idat), { maxOutputLength: (width * channels * 2 + 1) * height + height * 8 + 64 });
  const bpp = Math.max(1, (channels * depth) >> 3);
  const rgba = new Uint8Array(width * height * 4);
  const max = (1 << depth) - 1;
  const sample = (row, index) => {
    if (depth === 16) {
      return row.readUInt16BE(index * 2);
    }
    if (depth === 8) {
      return row[index];
    }
    const bit = index * depth;
    return (row[bit >> 3] >> (8 - depth - (bit & 7))) & max;
  };
  const passes = interlace ? adam7 : [[0, 0, 1, 1]];
  let offset = 0;
  for (const [x0, y0, dx, dy] of passes) {
    const passWidth = Math.ceil((width - x0) / dx);
    const passHeight = Math.ceil((height - y0) / dy);
    if (passWidth <= 0 || passHeight <= 0) {
      continue;
    }
    const stride = Math.ceil(passWidth * channels * depth / 8);
    const pass = unfilter(data, offset, passHeight, stride, bpp);
    offset = pass.offset;
    for (let y = 0; y < passHeight; y++) {
      const row = pass.out.subarray(y * stride, (y + 1) * stride);
      for (let x = 0; x < passWidth; x++) {
        const at = (((y0 + y * dy) * width) + x0 + x * dx) * 4;
        const s = index => sample(row, x * channels + index);
        const scale = value => depth === 16 ? value >> 8 : depth === 8 ? value : Math.round(value * 255 / max);
        const keyed = (count) => {
          for (let index = 0; index < count; index++) {
            if (!alpha || alpha.length < count * 2 || s(index) !== alpha.readUInt16BE(index * 2)) {
              return false;
            }
          }
          return true;
        };
        if (color === 3) {
          const entry = s(0);
          rgba[at] = palette[entry * 3];
          rgba[at + 1] = palette[entry * 3 + 1];
          rgba[at + 2] = palette[entry * 3 + 2];
          rgba[at + 3] = alpha && entry < alpha.length ? alpha[entry] : 255;
        }
        else if (color === 0 || color === 4) {
          const gray = scale(s(0));
          rgba[at] = rgba[at + 1] = rgba[at + 2] = gray;
          rgba[at + 3] = color === 4 ? scale(s(1)) : keyed(1) ? 0 : 255;
        }
        else {
          rgba[at] = scale(s(0));
          rgba[at + 1] = scale(s(1));
          rgba[at + 2] = scale(s(2));
          rgba[at + 3] = color === 6 ? scale(s(3)) : keyed(3) ? 0 : 255;
        }
      }
    }
  }
  return { width, height, rgba };
}

export function decodeBmp(bytes) {
  if (bytes.length < 54 || bytes.toString('latin1', 0, 2) !== 'BM') {
    fail('The file is not a BMP image.');
  }
  const dataOffset = bytes.readUInt32LE(10);
  const headerSize = bytes.readUInt32LE(14);
  const width = bytes.readInt32LE(18);
  const signedHeight = bytes.readInt32LE(22);
  const bits = bytes.readUInt16LE(28);
  const compression = bytes.readUInt32LE(30);
  const height = Math.abs(signedHeight);
  checkSize(width, height);
  if (![8, 24, 32].includes(bits) || !(compression === 0 || (compression === 3 && bits === 32))) {
    fail('The BMP format is not supported.');
  }
  const stride = Math.ceil(width * bits / 32) * 4;
  if (dataOffset + stride * height > bytes.length) {
    fail('The BMP image is truncated.');
  }
  const paletteAt = 14 + headerSize;
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const row = dataOffset + (signedHeight > 0 ? height - 1 - y : y) * stride;
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      const pixel = bits === 8 ? paletteAt + bytes[row + x] * 4 : row + x * (bits >> 3);
      rgba[at] = bytes[pixel + 2];
      rgba[at + 1] = bytes[pixel + 1];
      rgba[at + 2] = bytes[pixel];
      rgba[at + 3] = 255;
    }
  }
  return { width, height, rgba };
}

// Same luminance and white background blend as the website's QR Code Reader.
export function toGray({ width, height, rgba }) {
  const gray = new Uint8Array(width * height);
  for (let i = 0; i < gray.length; i++) {
    const at = i * 4;
    const luma = (77 * rgba[at] + 150 * rgba[at + 1] + 29 * rgba[at + 2]) >> 8;
    gray[i] = Math.round((luma * rgba[at + 3] + 255 * (255 - rgba[at + 3])) / 255);
  }
  return gray;
}

async function loadReader() {
  const manifest = JSON.parse(await readFile(new URL('manifest.json', runtimeRoot), 'utf8'));
  if (!/^[a-f0-9]{64}$/.test(manifest.bundle)) {
    fail('The QR runtime manifest is invalid.');
  }
  const framework = new URL(`${manifest.bundle}/_framework/`, runtimeRoot);
  for (const [name, expected] of Object.entries(manifest.files)) {
    const actual = createHash('sha256').update(await readFile(new URL(name, framework))).digest('hex');
    if (actual !== expected) {
      fail('The QR runtime failed its integrity check.');
    }
  }
  const { dotnet } = await import(new URL('dotnet.js', framework).href);
  const runtime = await dotnet.create();
  const exports = await runtime.getAssemblyExports(runtime.getConfig().mainAssemblyName);
  return exports.KillerTools.Qr.Browser.Reader.Read;
}

export async function readQrImage(bytes) {
  const image = bytes.length >= 2 && bytes.toString('latin1', 0, 2) === 'BM' ? decodeBmp(bytes) : decodePng(bytes);
  const gray = toGray(image);
  reader ??= loadReader().catch((error) => {
    reader = undefined;
    throw error;
  });
  const read = await reader;
  return JSON.parse(read(Buffer.from(gray).toString('base64'), image.width, image.height));
}
