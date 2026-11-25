// Self-hosts the background remover's model and onnxruntime files at one pinned version.
//   node scripts/bg-removal-assets.mjs pin     Download the pinned version and record every file's SHA-256
//                                              in src/tools/signature-creator/bg-removal-assets.json.
//   node scripts/bg-removal-assets.mjs ensure  Place the files in public/bg-removal/<version>/, refusing
//                                              any file whose SHA-256 differs from the committed manifest.
// The build runs `ensure` through vite.config.ts. Files are cached in node_modules/.cache/bg-removal.
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export const VERSION = '1.7.0';
// The CPU onnxruntime files and the default ("medium") model, which is all the signature tool loads.
export const KEYS = ['/models/isnet_fp16', '/onnxruntime-web/ort-wasm-simd-threaded.wasm', '/onnxruntime-web/ort-wasm-simd-threaded.mjs'];
const CDN = `https://staticimgly.com/@imgly/background-removal-data/${VERSION}/dist/`;
const root = fileURLToPath(new URL('..', import.meta.url));
const manifestPath = join(root, 'src/tools/signature-creator/bg-removal-assets.json');
const cacheDir = join(root, 'node_modules/.cache/bg-removal', VERSION);
export const publicDir = join(root, 'public/bg-removal', VERSION);

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

async function download(name) {
  const response = await fetch(CDN + name);
  if (!response.ok) {
    throw new Error(`${name}: HTTP ${response.status}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function readIfPresent(path) {
  try {
    return await readFile(path);
  }
  catch {
    return null;
  }
}

async function writeAtomic(path, bytes) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(`${path}.part`, bytes);
  await rename(`${path}.part`, path);
}

export async function pin() {
  const resourcesBytes = await download('resources.json');
  const resources = JSON.parse(resourcesBytes.toString('utf8'));
  const files = { 'resources.json': sha256(resourcesBytes) };
  for (const key of KEYS) {
    if (!resources[key]) {
      throw new Error(`${key} is missing from resources.json`);
    }
    for (const chunk of resources[key].chunks) {
      const bytes = await download(chunk.name);
      const digest = sha256(bytes);
      if (digest !== chunk.hash) {
        throw new Error(`${chunk.name} does not match the hash imgly published for it`);
      }
      files[chunk.name] = digest;
      await writeAtomic(join(cacheDir, chunk.name), bytes);
    }
  }
  await writeAtomic(join(cacheDir, 'resources.json'), resourcesBytes);
  await writeFile(manifestPath, `${JSON.stringify({ version: VERSION, files }, null, 2)}\n`);
  return Object.keys(files).length;
}

export async function ensure(log = () => {}) {
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  if (manifest.version !== VERSION) {
    throw new Error(`bg-removal-assets.json pins ${manifest.version}, the script pins ${VERSION}`);
  }
  let fetched = 0;
  for (const [name, expected] of Object.entries(manifest.files)) {
    const target = join(publicDir, name);
    const present = await readIfPresent(target);
    if (present && sha256(present) === expected) {
      continue;
    }
    let bytes = await readIfPresent(join(cacheDir, name));
    if (!bytes || sha256(bytes) !== expected) {
      log(`Downloading background remover file ${name}`);
      bytes = await download(name);
      fetched++;
    }
    if (sha256(bytes) !== expected) {
      throw new Error(`Background remover file ${name} failed its SHA-256 check; refusing to self-host it.`);
    }
    await writeAtomic(join(cacheDir, name), bytes);
    await writeAtomic(target, bytes);
  }
  return fetched;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const command = process.argv[2];
  if (command === 'pin') {
    console.log(`Pinned ${await pin()} files for background removal ${VERSION}.`);
  }
  else if (command === 'ensure') {
    await ensure(console.log);
    console.log(`Background removal ${VERSION} files are in place.`);
  }
  else {
    console.error('Usage: node scripts/bg-removal-assets.mjs pin|ensure');
    process.exit(1);
  }
}
