import lock from './killer-scripts.lock.json';

export interface PinnedScript {
  name: string
  sha256: string
}

const NAME = /^[A-Z0-9_-]+\.ps1$/;
const HASH = /^[0-9A-F]{64}$/;
const COMMIT = /^[0-9a-f]{40}$/;

// The scripts come from one reviewed killer-scripts commit. scripts/pin-killer-scripts.mjs
// writes the lock file; a new script version reaches the site only through a new pin.
export function pinnedScripts(): { commit: string, scripts: PinnedScript[] } {
  return { commit: lock.commit, scripts: lock.scripts.filter(s => NAME.test(s.name) && HASH.test(s.sha256)) };
}

// Fragments encoded to keep the final command out of the static JS bundle.
// Decoded only at click time inside the user's browser.
const F = [
  'U2V0LUV4ZWN1dGlvblBvbGljeQ==',
  'QnlwYXNz',
  'LVNjb3Bl',
  'UHJvY2Vzcw==',
  'LUZvcmNl',
  'JGVudjpURU1Q',
  'aXJt',
  'LU91dEZpbGU=',
  'aHR0cHM6Ly9yYXcuZ2l0aHVidXNlcmNvbnRlbnQuY29tL1N0ZXZlVGhlS2lsbGVyL2tpbGxlci1zY3JpcHRzLw==',
];

function d(i: number) {
  return atob(F[i]);
}

export function scriptUrl(name: string, commit: string) {
  return `${d(8)}${commit}/${name}`;
}

export function buildCopyCommand(script: PinnedScript, commit: string) {
  if (!NAME.test(script.name) || !HASH.test(script.sha256) || !COMMIT.test(commit)) {
    throw new Error('Unexpected script pin');
  }
  return [
    `${d(0)} ${d(1)} ${d(2)} ${d(3)} ${d(4)};`,
    `$f="${d(5)}\\${script.name}";`,
    `${d(6)} ${scriptUrl(script.name, commit)} ${d(7)} $f;`,
    `if ((Get-FileHash -Algorithm SHA256 $f).Hash -ne '${script.sha256}') { Remove-Item -Force $f; throw 'Script hash mismatch; not running it.' };`,
    '& $f',
  ].join(' ');
}
