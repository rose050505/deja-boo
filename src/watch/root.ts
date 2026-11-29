import { resolve } from 'node:path';
import { git } from './head.js';

/**
 * The repository root of `cwd` (`git rev-parse --show-toplevel`), or `cwd` itself when it is not inside a work tree.
 * The graveyard, config and obituary files live in `<root>/.deja-boo/`, whatever subfolder a command runs from.
 * Invariant: the result is an absolute path; applying it to its own result changes nothing.
 */
export function repoRoot(cwd: string): string {
  const abs = resolve(cwd);
  const top = git(abs, ['rev-parse', '--show-toplevel'], { quiet: true });
  const line = top?.split('\n', 1)[0]?.trim();
  return line === undefined || line === '' ? abs : resolve(line);
}
