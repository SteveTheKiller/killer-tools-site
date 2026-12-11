import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';

// Reads QR codes from local PNG, JPEG and BMP files with the same KillerTools decoder the website runs in the browser.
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

// Baseline and progressive Huffman JPEG (ITU-T T.81), 8-bit grayscale, YCbCr or Adobe RGB.
const zigzag = Uint8Array.from([0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63]);
const idctTable = new Float64Array(64);
for (let x = 0; x < 8; x++) {
  for (let u = 0; u < 8; u++) {
    idctTable[x * 8 + u] = (u === 0 ? Math.SQRT1_2 : 1) * Math.cos((2 * x + 1) * u * Math.PI / 16) / 2;
  }
}

function huffmanTable(counts, symbols) {
  const maxcode = new Int32Array(17).fill(-1);
  const mincode = new Int32Array(17);
  const valptr = new Int32Array(17);
  let code = 0;
  let index = 0;
  for (let length = 1; length <= 16; length++) {
    valptr[length] = index;
    mincode[length] = code;
    code += counts[length - 1];
    index += counts[length - 1];
    if (counts[length - 1]) {
      maxcode[length] = code - 1;
    }
    code <<= 1;
  }
  return { maxcode, mincode, valptr, symbols };
}

function inverseDct(block, quant, plane, at, stride) {
  const work = new Float64Array(64);
  for (let row = 0; row < 8; row++) {
    for (let x = 0; x < 8; x++) {
      let sum = 0;
      for (let u = 0; u < 8; u++) {
        sum += idctTable[x * 8 + u] * block[row * 8 + u] * quant[row * 8 + u];
      }
      work[row * 8 + x] = sum;
    }
  }
  for (let x = 0; x < 8; x++) {
    for (let y = 0; y < 8; y++) {
      let sum = 0;
      for (let v = 0; v < 8; v++) {
        sum += idctTable[y * 8 + v] * work[v * 8 + x];
      }
      const value = Math.round(sum + 128);
      plane[at + y * stride + x] = value < 0 ? 0 : value > 255 ? 255 : value;
    }
  }
}

export function decodeJpeg(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xFF || bytes[1] !== 0xD8) {
    fail('The file is not a JPEG image.');
  }
  const quantTables = [];
  const dcTables = [];
  const acTables = [];
  let frame;
  let restartInterval = 0;
  let adobeTransform = -1;
  let at = 2;
  while (at < bytes.length - 1) {
    if (bytes[at] !== 0xFF) {
      at++;
      continue;
    }
    const marker = bytes[at + 1];
    at += 2;
    if (marker === 0xFF) {
      at--;
      continue;
    }
    if (marker === 0xD9) {
      break;
    }
    if ((marker >= 0xD0 && marker <= 0xD7) || marker === 0x01 || marker === 0x00) {
      continue;
    }
    if (at + 2 > bytes.length) {
      fail('The JPEG image is truncated.');
    }
    const end = at + bytes.readUInt16BE(at);
    if (end > bytes.length) {
      fail('The JPEG image is truncated.');
    }
    const segment = bytes.subarray(at + 2, end);
    if (marker === 0xDB) {
      for (let i = 0; i < segment.length;) {
        const wide = segment[i] >> 4;
        const table = new Int32Array(64);
        for (let k = 0; k < 64; k++) {
          table[zigzag[k]] = wide ? segment.readUInt16BE(i + 1 + k * 2) : segment[i + 1 + k];
        }
        quantTables[segment[i] & 15] = table;
        i += 1 + (wide ? 128 : 64);
      }
    }
    else if (marker === 0xC4) {
      for (let i = 0; i < segment.length;) {
        const counts = segment.subarray(i + 1, i + 17);
        const total = counts.reduce((sum, count) => sum + count, 0);
        const table = huffmanTable(counts, segment.subarray(i + 17, i + 17 + total));
        (segment[i] >> 4 ? acTables : dcTables)[segment[i] & 15] = table;
        i += 17 + total;
      }
    }
    else if (marker === 0xC0 || marker === 0xC1 || marker === 0xC2) {
      if (segment[0] !== 8) {
        fail('Only 8-bit JPEG images are supported.');
      }
      const height = segment.readUInt16BE(1);
      const width = segment.readUInt16BE(3);
      checkSize(width, height);
      const components = [];
      for (let i = 0; i < segment[5]; i++) {
        const base = 6 + i * 3;
        components.push({ id: segment[base], h: segment[base + 1] >> 4 || 1, v: segment[base + 1] & 15 || 1, quant: segment[base + 2], pred: 0 });
      }
      if (![1, 3].includes(components.length)) {
        fail('CMYK JPEG images are not supported.');
      }
      const hmax = Math.max(...components.map(c => c.h));
      const vmax = Math.max(...components.map(c => c.v));
      const mcusPerLine = Math.ceil(width / (8 * hmax));
      const mcusPerColumn = Math.ceil(height / (8 * vmax));
      for (const component of components) {
        component.blocksPerLine = Math.ceil(Math.ceil(width * component.h / hmax) / 8);
        component.blocksPerColumn = Math.ceil(Math.ceil(height * component.v / vmax) / 8);
        component.stride = mcusPerLine * component.h;
        component.coefficients = new Int16Array(component.stride * mcusPerColumn * component.v * 64);
      }
      frame = { width, height, progressive: marker === 0xC2, components, hmax, vmax, mcusPerLine, mcusPerColumn };
    }
    else if ((marker >= 0xC3 && marker <= 0xCF) && marker !== 0xC4 && marker !== 0xC8 && marker !== 0xCC) {
      fail('Lossless, hierarchical and arithmetic-coded JPEG images are not supported.');
    }
    else if (marker === 0xDD) {
      restartInterval = segment.readUInt16BE(0);
    }
    else if (marker === 0xEE && segment.toString('latin1', 0, 5) === 'Adobe' && segment.length >= 12) {
      adobeTransform = segment[11];
    }
    else if (marker === 0xDA) {
      if (!frame) {
        fail('The JPEG image is invalid.');
      }
      const scanComponents = [];
      for (let i = 0; i < segment[0]; i++) {
        const component = frame.components.find(c => c.id === segment[1 + i * 2]) ?? fail('The JPEG image is invalid.');
        component.dc = dcTables[segment[2 + i * 2] >> 4];
        component.ac = acTables[segment[2 + i * 2] & 15];
        scanComponents.push(component);
      }
      const tail = 1 + segment[0] * 2;
      at = decodeScan(bytes, end, frame, scanComponents, restartInterval, segment[tail], segment[tail + 1], segment[tail + 2] >> 4, segment[tail + 2] & 15);
      continue;
    }
    at = end;
  }
  if (!frame) {
    fail('The JPEG image is invalid.');
  }
  return jpegPixels(frame, quantTables, adobeTransform);
}

function decodeScan(bytes, start, frame, components, restartInterval, spectralStart, spectralEnd, approxHigh, approxLow) {
  let pos = start;
  let bits = 0;
  let bitCount = 0;
  let eobrun = 0;
  const readBit = () => {
    if (bitCount === 0) {
      if (pos >= bytes.length) {
        bits = 0;
      }
      else if (bytes[pos] === 0xFF) {
        if (bytes[pos + 1] === 0) {
          bits = 0xFF;
          pos += 2;
        }
        else {
          bits = 0;
        }
      }
      else {
        bits = bytes[pos++];
      }
      bitCount = 8;
    }
    bitCount--;
    return (bits >> bitCount) & 1;
  };
  const receive = (length) => {
    let value = 0;
    for (let i = 0; i < length; i++) {
      value = (value << 1) | readBit();
    }
    return value;
  };
  const extend = (value, length) => value < 1 << (length - 1) ? value - (1 << length) + 1 : value;
  const decode = (table) => {
    if (!table) {
      fail('The JPEG image is invalid.');
    }
    let code = readBit();
    for (let length = 1; length <= 16; length++) {
      if (code <= table.maxcode[length]) {
        return table.symbols[table.valptr[length] + code - table.mincode[length]];
      }
      code = (code << 1) | readBit();
    }
    fail('The JPEG image is invalid.');
  };

  const baseline = (component, block, offset) => {
    const length = decode(component.dc);
    component.pred += length ? extend(receive(length), length) : 0;
    block[offset] = component.pred;
    for (let k = 1; k < 64;) {
      const symbol = decode(component.ac);
      const size = symbol & 15;
      if (!size) {
        if (symbol >> 4 !== 15) {
          break;
        }
        k += 16;
        continue;
      }
      k += symbol >> 4;
      if (k > 63) {
        break;
      }
      block[offset + zigzag[k]] = extend(receive(size), size);
      k++;
    }
  };
  const dcFirst = (component, block, offset) => {
    const length = decode(component.dc);
    component.pred += length ? extend(receive(length), length) : 0;
    block[offset] = component.pred * (1 << approxLow);
  };
  const dcRefine = (component, block, offset) => {
    if (readBit()) {
      block[offset] |= 1 << approxLow;
    }
  };
  const acFirst = (component, block, offset) => {
    if (eobrun > 0) {
      eobrun--;
      return;
    }
    for (let k = spectralStart; k <= spectralEnd;) {
      const symbol = decode(component.ac);
      const size = symbol & 15;
      const run = symbol >> 4;
      if (!size) {
        if (run < 15) {
          eobrun = (1 << run) - 1 + (run ? receive(run) : 0);
          break;
        }
        k += 16;
        continue;
      }
      k += run;
      if (k > 63) {
        break;
      }
      block[offset + zigzag[k]] = extend(receive(size), size) * (1 << approxLow);
      k++;
    }
  };
  const acRefine = (component, block, offset) => {
    const plus = 1 << approxLow;
    const minus = -1 << approxLow;
    const correct = (index) => {
      if (readBit() && (block[index] & plus) === 0) {
        block[index] += block[index] >= 0 ? plus : minus;
      }
    };
    let k = spectralStart;
    if (eobrun <= 0) {
      for (; k <= spectralEnd;) {
        const symbol = decode(component.ac);
        let run = symbol >> 4;
        const size = symbol & 15;
        let value = 0;
        if (size) {
          value = readBit() ? plus : minus;
        }
        else if (run !== 15) {
          eobrun = (1 << run) + (run ? receive(run) : 0);
          break;
        }
        while (k <= spectralEnd) {
          const index = offset + zigzag[k];
          if (block[index] !== 0) {
            correct(index);
          }
          else if (--run < 0) {
            break;
          }
          k++;
        }
        if (value && k <= spectralEnd) {
          block[offset + zigzag[k]] = value;
        }
        k++;
      }
    }
    if (eobrun > 0) {
      for (; k <= spectralEnd; k++) {
        const index = offset + zigzag[k];
        if (block[index] !== 0) {
          correct(index);
        }
      }
      eobrun--;
    }
  };

  const method = !frame.progressive
    ? baseline
    : spectralStart === 0
      ? (approxHigh === 0 ? dcFirst : dcRefine)
      : (approxHigh === 0 ? acFirst : acRefine);
  const blockOffset = (component, row, column) => (row * component.stride + column) * 64;
  const single = components.length === 1;
  const total = single
    ? components[0].blocksPerLine * components[0].blocksPerColumn
    : frame.mcusPerLine * frame.mcusPerColumn;
  for (const component of components) {
    component.pred = 0;
  }
  for (let mcu = 0; mcu < total; mcu++) {
    if (restartInterval && mcu > 0 && mcu % restartInterval === 0) {
      bitCount = 0;
      while (pos < bytes.length - 1 && !(bytes[pos] === 0xFF && bytes[pos + 1] >= 0xD0 && bytes[pos + 1] <= 0xD7)) {
        pos++;
      }
      pos += 2;
      eobrun = 0;
      for (const component of components) {
        component.pred = 0;
      }
    }
    if (single) {
      const component = components[0];
      const row = Math.floor(mcu / component.blocksPerLine);
      method(component, component.coefficients, blockOffset(component, row, mcu % component.blocksPerLine));
    }
    else {
      const mcuRow = Math.floor(mcu / frame.mcusPerLine);
      const mcuColumn = mcu % frame.mcusPerLine;
      for (const component of components) {
        for (let y = 0; y < component.v; y++) {
          for (let x = 0; x < component.h; x++) {
            method(component, component.coefficients, blockOffset(component, mcuRow * component.v + y, mcuColumn * component.h + x));
          }
        }
      }
    }
  }
  while (pos < bytes.length - 1 && !(bytes[pos] === 0xFF && bytes[pos + 1] !== 0 && (bytes[pos + 1] < 0xD0 || bytes[pos + 1] > 0xD7))) {
    pos++;
  }
  return pos;
}

function jpegPixels(frame, quantTables, adobeTransform) {
  const { width, height, components, hmax, vmax } = frame;
  const planes = components.map((component) => {
    const quant = quantTables[component.quant] ?? fail('The JPEG image is invalid.');
    const stride = component.stride * 8;
    const rows = component.coefficients.length / 64 / component.stride;
    const plane = new Uint8Array(stride * rows * 8);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < component.stride; column++) {
        const offset = (row * component.stride + column) * 64;
        inverseDct(component.coefficients.subarray(offset, offset + 64), quant, plane, row * 8 * stride + column * 8, stride);
      }
    }
    return { plane, stride, sx: component.h / hmax, sy: component.v / vmax };
  });
  const rgb = components.length === 3 && (adobeTransform === 0 || (components[0].id === 82 && components[1].id === 71 && components[2].id === 66));
  const rgba = new Uint8Array(width * height * 4);
  const clamp = value => value < 0 ? 0 : value > 255 ? 255 : Math.round(value);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      const [a, b, c] = planes.map(p => p.plane[Math.floor(y * p.sy) * p.stride + Math.floor(x * p.sx)]);
      if (planes.length === 1) {
        rgba[at] = rgba[at + 1] = rgba[at + 2] = a;
      }
      else if (rgb) {
        rgba[at] = a;
        rgba[at + 1] = b;
        rgba[at + 2] = c;
      }
      else {
        rgba[at] = clamp(a + 1.402 * (c - 128));
        rgba[at + 1] = clamp(a - 0.344136 * (b - 128) - 0.714136 * (c - 128));
        rgba[at + 2] = clamp(a + 1.772 * (b - 128));
      }
      rgba[at + 3] = 255;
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
  const image = bytes.length >= 2 && bytes.toString('latin1', 0, 2) === 'BM'
    ? decodeBmp(bytes)
    : bytes.length >= 2 && bytes[0] === 0xFF && bytes[1] === 0xD8 ? decodeJpeg(bytes) : decodePng(bytes);
  const gray = toGray(image);
  reader ??= loadReader().catch((error) => {
    reader = undefined;
    throw error;
  });
  const read = await reader;
  return JSON.parse(read(Buffer.from(gray).toString('base64'), image.width, image.height));
}
