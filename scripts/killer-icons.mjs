// Brings the Killer icons this site uses in from the folder they are drawn in, unchanged, as src/icons/killer-icons.json.
// Run it after an icon changes there or a name is added here:  node scripts/killer-icons.mjs [folder]
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const from = resolve(process.argv[2] ?? join(root, '../code/Killer Branding/icons'));

const names = `
  mail-cross shield-list puzzle document-prompt license terminal-gear window-warning log-clock
  bug-search globe-search mail-open mail-check place space-more-across network-split home-network network-card network-socket power-plan
  computer ampersand rich-text window-code compare ticket keyboard tag phone-code call link window
  checklist alarm shrink grid-small document-braces regex database code indent
  document-numbers number-64 text palette calendar-clock digits braces markdown math percent roman-numeral warmth binary megaphone document-gear swap document-code
  lock-box list-numbered lock hash stamp key password document-certificate certificate sort fingerprint
  text-art smile align-text document-compare chart-bars
  webcam picture-search qr-code qr-scan signature picture
  aperture flask sliders contrast stopwatch
  unlock network-screen attachment letters-unicode
  search dice sun bug about heart move copy check refresh download upload eye eye-off camera camera-off microphone
  record pause play stop trash arrow-left arrow-right external-link success warning error loading
  bold italic strikethrough heading quote list text-wrap eraser undo redo
  bug-search-legs
`.trim().split(/\s+/);

const files = Object.fromEntries(readdirSync(from, { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .flatMap(({ name: group }) => readdirSync(join(from, group)).filter(file => file.endsWith('.svg')).map(file => [file.slice(0, -4), join(from, group, file)])));

const missing = names.filter(name => !files[name]);
if (missing.length > 0) {
  throw new Error(`No drawing in ${from} for: ${missing.join(', ')}`);
}

// Only what is inside the <svg>. KtIcon.vue draws the tag itself, so every drawing has to have the same field.
const icons = Object.fromEntries(names.map((name) => {
  const svg = readFileSync(files[name], 'utf8');
  const start = svg.indexOf('>') + 1;
  if (!svg.slice(0, start).includes(' viewBox="-2 -2 20 20"')) {
    throw new Error(`${name} has another field: ${svg.slice(0, start)}`);
  }
  return [name, svg.slice(start, svg.lastIndexOf('</svg>')).replace(/\r?\n/g, '')];
}));

writeFileSync(join(root, 'src/icons/killer-icons.json'), `${JSON.stringify(icons, null, 2)}\n`);
console.log(`${names.length} icons, ${Math.round(JSON.stringify(icons).length / 1024)} KB`);
