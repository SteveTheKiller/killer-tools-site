// @vitest-environment node
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fileRoot, resolveInsideRoot } from './file-root.mjs';

let base, root, outside, realRoot;

beforeAll(async () => {
  base = await mkdtemp(join(tmpdir(), 'kt-root-'));
  root = join(base, 'root');
  outside = join(base, 'outside');
  await mkdir(join(root, 'sub'), { recursive: true });
  await mkdir(outside);
  await writeFile(join(root, 'sub', 'a.txt'), 'a');
  await writeFile(join(outside, 'secret.txt'), 's');
  realRoot = await realpath(root);
});

afterAll(() => rm(base, { recursive: true, force: true }));

describe('resolveInsideRoot', () => {
  it('resolves existing files inside the root', async () => {
    expect(await resolveInsideRoot(root, join(root, 'sub', 'a.txt'))).toBe(join(realRoot, 'sub', 'a.txt'));
    expect(await resolveInsideRoot(root, 'sub/a.txt')).toBe(join(realRoot, 'sub', 'a.txt'));
  });

  it('resolves new files inside the root through their existing parent', async () => {
    expect(await resolveInsideRoot(root, join(root, 'sub', 'new.bin'))).toBe(join(realRoot, 'sub', 'new.bin'));
    expect(await resolveInsideRoot(root, '..notes.txt')).toBe(join(realRoot, '..notes.txt'));
  });

  it('refuses paths outside the root', async () => {
    for (const path of [join(outside, 'secret.txt'), join(root, '..', 'outside', 'secret.txt'), '../outside/secret.txt', join(`${root}-sibling`, 'x')]) {
      expect(await resolveInsideRoot(root, path)).toBeNull();
    }
  });

  it('does not let links leave the root', async (context) => {
    try {
      await symlink(outside, join(root, 'link'), 'junction');
    }
    catch {
      context.skip();
    }
    expect(await resolveInsideRoot(root, join(root, 'link', 'secret.txt'))).toBeNull();
    expect(await resolveInsideRoot(root, join(root, 'link', 'new.txt'))).toBeNull();
  });

  it.runIf(process.platform === 'win32')('refuses other drives and accepts a differently cased root', async () => {
    expect(await resolveInsideRoot(root, 'Z:\\elsewhere\\x.txt')).toBeNull();
    expect(await resolveInsideRoot(root.toUpperCase(), join(root, 'sub', 'a.txt'))).toBe(join(realRoot, 'sub', 'a.txt'));
  });
});

describe('fileRoot', () => {
  it('uses KILLERTOOLS_FILE_ROOT, then the working directory', () => {
    expect(fileRoot({ KILLERTOOLS_FILE_ROOT: 'C:\\files' }, 'C:\\cwd')).toBe('C:\\files');
    expect(fileRoot({}, 'C:\\cwd')).toBe('C:\\cwd');
  });
});
