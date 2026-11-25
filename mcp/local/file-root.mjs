import { realpath } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import process from 'node:process';

// The local file tools may only touch paths under this folder.
export function fileRoot(env = process.env, cwd = process.cwd()) {
  return env.KILLERTOOLS_FILE_ROOT || cwd;
}

// Resolves a requested path to its real location and returns it only when it stays inside the root.
// Links are followed before the check, and a file that does not exist yet is judged by its nearest
// existing parent, so neither a link nor '..' can lead outside. Returns null otherwise.
export async function resolveInsideRoot(root, requested) {
  let realRoot;
  try {
    realRoot = await realpath(resolve(root));
  }
  catch {
    return null;
  }
  const target = resolve(realRoot, requested);
  let existing = target;
  const missing = [];
  for (;;) {
    try {
      existing = await realpath(existing);
      break;
    }
    catch (error) {
      if (error?.code !== 'ENOENT') {
        return null;
      }
      const parent = dirname(existing);
      if (parent === existing) {
        return null;
      }
      missing.unshift(existing.slice(parent.length).replace(/^[\\/]+/, ''));
      existing = parent;
    }
  }
  const real = missing.length ? join(existing, ...missing) : existing;
  const inside = relative(realRoot, real);
  const escapes = inside === '..' || inside.startsWith(`..${sep}`) || isAbsolute(inside);
  return escapes ? null : real;
}
