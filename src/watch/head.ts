import { spawnSync } from 'node:child_process';
import { relativeToRoot } from './paths.js';
import { firstLine, gitWarn } from '../miner/git-warn.js';

/** What git says when a repository has no commit yet, or a path is not at HEAD: normal, not an error. */
export const EXPECTED_NO_HEAD = /ambiguous argument 'HEAD'|bad revision 'HEAD'|invalid object name 'HEAD'|unknown revision|does not have any commits yet/;
const EXPECTED_NOT_AT_HEAD = new RegExp(`exists on disk, but not in|does not exist in|^fatal: path .* does not exist|${EXPECTED_NO_HEAD.source}`, 'm');

/**
 * Run git in `cwd`; stdout, or undefined on failure.
 * A failure prints one stderr line (`deja-boo: git <cmd> failed: <first line of git's message>`, once per message) unless git's message matches `expected`
 * or `quiet` is set; the caller still gets undefined, so a failure is never silent and never fatal.
 */
export function git(cwd: string, args: string[], opts: { expected?: RegExp; quiet?: boolean } = {}): string | undefined {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, LC_ALL: 'C' } });
  if (r.error) {
    if (opts.quiet !== true) gitWarn(`could not run git ${args[0] ?? ''}: ${r.error.message}`);
    return undefined;
  }
  if (r.status !== 0) {
    const text = r.stderr ?? '';
    if (opts.quiet !== true && !(opts.expected?.test(text) ?? false)) gitWarn(`git ${args[0] ?? ''} failed (exit ${r.status}): ${firstLine(text)}`);
    return undefined;
  }
  return r.stdout;
}

/** Text of `relPath` (relative to `cwd`) at HEAD, or undefined when it is not tracked there or the repository has no commit; any other git failure also prints one stderr line. */
export function gitShowHead(cwd: string, relPath: string): string | undefined {
  return git(cwd, ['show', `HEAD:./${relPath}`], { expected: EXPECTED_NOT_AT_HEAD });
}

/**
 * HEAD's version of `path` (absolute, or relative to `cwd`) when the path lies inside `root`; undefined otherwise.
 * Invariant: a path outside `root` never reads from git.
 */
export function headVersionOf(root: string, path: string, cwd: string = root): string | undefined {
  const rel = relativeToRoot(root, cwd, path);
  return rel === null ? undefined : gitShowHead(root, rel);
}
