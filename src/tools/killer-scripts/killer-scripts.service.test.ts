import { describe, expect, it } from 'vitest';
import { buildCopyCommand, pinnedScripts, scriptUrl } from './killer-scripts.service';

const commit = '16c98e0d097c02ef8cfeb102950d15d9238eb20a';
const hash = 'A'.repeat(64);

describe('buildCopyCommand', () => {
  it('downloads from the pinned commit, not a branch', () => {
    const command = buildCopyCommand({ name: 'BEAM.ps1', sha256: hash }, commit);
    expect(command).toContain(`https://raw.githubusercontent.com/SteveTheKiller/killer-scripts/${commit}/BEAM.ps1`);
    expect(command).not.toContain('/main/');
  });

  it('checks the SHA-256 before running the script and deletes a mismatch', () => {
    const command = buildCopyCommand({ name: 'BEAM.ps1', sha256: hash }, commit);
    const check = command.indexOf(`(Get-FileHash -Algorithm SHA256 $f).Hash -ne '${hash}'`);
    const run = command.lastIndexOf('& $f');
    expect(check).toBeGreaterThan(-1);
    expect(run).toBeGreaterThan(check);
    expect(command).toMatch(/Remove-Item -Force \$f; throw/);
  });

  it('refuses unexpected names, hashes and commits', () => {
    expect(() => buildCopyCommand({ name: 'a";calc;".ps1', sha256: hash }, commit)).toThrow();
    expect(() => buildCopyCommand({ name: 'BEAM.ps1', sha256: 'abc' }, commit)).toThrow();
    expect(() => buildCopyCommand({ name: 'BEAM.ps1', sha256: hash }, 'main')).toThrow();
  });
});

describe('pinned manifest', () => {
  it('pins a full commit and a SHA-256 for every script', () => {
    const { commit: pinned, scripts } = pinnedScripts();
    expect(pinned).toMatch(/^[0-9a-f]{40}$/);
    expect(scripts.length).toBeGreaterThan(0);
    for (const script of scripts) {
      expect(script.name).toMatch(/^[A-Z0-9_-]+\.ps1$/);
      expect(script.sha256).toMatch(/^[0-9A-F]{64}$/);
    }
  });

  it('builds file URLs at the pinned commit', () => {
    expect(scriptUrl('descriptions.json', commit)).toBe(`https://raw.githubusercontent.com/SteveTheKiller/killer-scripts/${commit}/descriptions.json`);
  });
});
