// Pins the Killer Scripts tool to one killer-scripts commit and records each script's SHA-256.
// Usage: node scripts/pin-killer-scripts.mjs <40-character commit SHA>
// Review the commit's scripts before pinning it; the site will tell technicians to run them.
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import process from 'node:process';

const commit = process.argv[2] ?? '';
if (!/^[0-9a-f]{40}$/.test(commit)) {
  console.error('Pass the full 40-character killer-scripts commit SHA.');
  process.exit(1);
}
const base = `https://raw.githubusercontent.com/SteveTheKiller/killer-scripts/${commit}/`;

async function get(name) {
  const response = await fetch(base + name);
  if (!response.ok) {
    throw new Error(`${name}: HTTP ${response.status}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

const descriptions = JSON.parse((await get('descriptions.json')).toString('utf8'));
const names = Object.keys(descriptions).filter(name => /^[A-Z0-9_-]+\.ps1$/.test(name)).sort();
const scripts = [];
for (const name of names) {
  scripts.push({ name, sha256: createHash('sha256').update(await get(name)).digest('hex').toUpperCase() });
}
const output = new URL('../src/tools/killer-scripts/killer-scripts.lock.json', import.meta.url);
await writeFile(output, `${JSON.stringify({ commit, scripts }, null, 2)}\n`);
console.log(`Pinned ${scripts.length} scripts at ${commit}.`);
