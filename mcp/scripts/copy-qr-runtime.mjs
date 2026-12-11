import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

// Copies the website's QR runtime beside dist/killermcp.mjs, verifying every file against the runtime manifest.
const source = fileURLToPath(new URL('../../public/qr-reader-runtime/', import.meta.url));
const output = fileURLToPath(new URL('../dist/qr-reader-runtime/', import.meta.url));
const manifest = JSON.parse(await readFile(join(source, 'manifest.json'), 'utf8'));
if (!/^[a-f0-9]{64}$/.test(manifest.bundle)) {
  throw new Error('Invalid QR runtime manifest');
}
await rm(output, { recursive: true, force: true });
const framework = join(output, manifest.bundle, '_framework');
await mkdir(framework, { recursive: true });
for (const [name, expected] of Object.entries(manifest.files)) {
  const destination = join(framework, name);
  await copyFile(join(source, manifest.bundle, '_framework', name), destination);
  if (createHash('sha256').update(await readFile(destination)).digest('hex') !== expected) {
    throw new Error(`QR runtime copy failed verification: ${name}`);
  }
}
await writeFile(join(output, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
process.stdout.write(`QR runtime ${manifest.bundle.slice(0, 12)} copied with ${Object.keys(manifest.files).length} files\n`);
