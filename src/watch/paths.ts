import { existsSync, realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, relative, resolve } from 'node:path';

/** `realpath` of the deepest part of `p` that exists, with the rest appended: symlinked temp dirs (macOS /var) compare equal to git's real paths. */
export function realish(p: string): string {
  const abs = resolve(p);
  if (existsSync(abs)) return realpathSync(abs);
  const parent = dirname(abs);
  return parent === abs ? abs : resolve(realish(parent), basename(abs));
}

/**
 * `path` (absolute, or relative to `cwd`) as a forward-slash path relative to `root`; null when it lies outside the root.
 * Invariant: never starts with `..`; null for the root itself.
 */
export function relativeToRoot(root: string, cwd: string, path: string): string | null {
  const abs = realish(isAbsolute(path) ? path : resolve(cwd, path));
  const rel = relative(realish(root), abs);
  if (rel === '' || rel.startsWith('..') || isAbsolute(rel)) return null;
  return rel.split('\\').join('/');
}
