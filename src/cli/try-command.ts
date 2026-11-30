import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import type { Graveyard, Thresholds, Tombstone } from '../core/types.js';
import { DEFAULT_MIN_HASHES } from '../core/types.js';
import { isRevertSubject } from '../core/revert.js';
import { isSkippedPath, resolveSkipPatterns } from '../core/skip.js';
import { findRevenants } from '../core/watch.js';
import { corruptLine, loadConfig, NO_GRAVEYARD, readGraveyard } from '../watch/load.js';
import { repoRoot } from '../watch/root.js';
import { runCheck } from './check-command.js';

export type ReplayKind = 'Revert' | 'comeback' | 'largest';

export interface Replay { tombstone: Tombstone; kind: ReplayKind }

const newestFirst = (a: Tombstone, b: Tombstone): number =>
  b.buriedAtTimestamp - a.buriedAtTimestamp || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Date (ms) of the newest counted comeback of a tombstone; merge artifacts do not count. */
const lastComeback = (t: Tombstone): number =>
  t.revivals.filter(r => !r.isMergeArtifact).reduce((m, r) => Math.max(m, Date.parse(r.date)), Number.NEGATIVE_INFINITY);

/**
 * The burial `try` replays: the newest Revert tombstone, else the tombstone with the newest comeback, else the largest tombstone.
 * Within each group a tombstone that is not alive at HEAD wins over one that is. Only a tombstone that `check` would show first for its own lines (the top hit of `findRevenants` under `thresholds`) is chosen, so the intro and the first BLOCK name the same tombstone.
 * Invariant: the choice is a function of the graveyard alone (same graveyard, same pick); the result, when present, is the first hit when its lines are checked against the same graveyard.
 */
export function pickReplay(graveyard: Graveyard, thresholds: Thresholds, minHashes: number = DEFAULT_MIN_HASHES): Replay | undefined {
  const skip = resolveSkipPatterns();
  const usable = graveyard.tombstones.filter(t => t.lines.length > 0 && !isSkippedPath(basename(t.path), skip));
  const raises = (t: Tombstone): boolean => {
    const hits = findRevenants(graveyard, t.lines, thresholds, undefined, { minHashes });
    return hits[0]?.tombstone.id === t.id;
  };
  const groups: { kind: ReplayKind; list: Tombstone[] }[] = [
    { kind: 'Revert', list: usable.filter(t => isRevertSubject(t.causeOfDeath)).sort(newestFirst) },
    { kind: 'comeback', list: usable.filter(t => lastComeback(t) > Number.NEGATIVE_INFINITY).sort((a, b) => lastComeback(b) - lastComeback(a) || newestFirst(a, b)) },
    { kind: 'largest', list: [...usable].sort((a, b) => b.lines.length - a.lines.length || newestFirst(a, b)) },
  ];
  for (const { kind, list } of groups) {
    const found = list.find(t => t.aliveAtHead !== true && raises(t)) ?? list.find(raises);
    if (found !== undefined) return { tombstone: found, kind };
  }
  return undefined;
}

const KIND_TEXT: Record<ReplayKind, string> = {
  Revert: 'the most recent Revert in the history',
  comeback: 'the most recent comeback in the history (no Revert raised an alarm)',
  largest: 'the largest buried block (there is no Revert or comeback)',
};

/** The intro line for a replay of a tombstone that is alive at HEAD; empty for a dead one. */
export function aliveNote(t: Tombstone): string {
  return t.aliveAtHead === true ? `Note: this code was later added back and is still in the tree at HEAD, so deja-boo check on ${t.path} is clean.\n` : '';
}

export interface TryResult { exitCode: 0 | 1 | 3; stdout: string; stderr: string }

/**
 * Replay a real burial of the repository that contains `cwd`: write the picked tombstone's deleted lines to a temporary file and run the normal `check` on it.
 * Exit 0 when the replay raised an alarm, 3 when the graveyard is missing or corrupt, 1 when no tombstone raises one.
 * Invariant: the temporary file is removed; stdout ends by saying it was a replay, never a claim about the user's own code.
 */
export function runTry(cwd: string): TryResult {
  const root = repoRoot(cwd);
  const loaded = readGraveyard(root);
  if (loaded.kind === 'corrupt') return { exitCode: 3, stdout: '', stderr: `${corruptLine(loaded.reason)}\n` };
  if (loaded.kind === 'missing') return { exitCode: 3, stdout: '', stderr: `deja-boo: ${NO_GRAVEYARD}\n` };
  const { config } = loadConfig(root);
  const pick = pickReplay(loaded.graveyard, config.thresholds, config.minHashes ?? DEFAULT_MIN_HASHES);
  if (pick === undefined) {
    return { exitCode: 1, stdout: '', stderr: 'deja-boo: nothing to replay: no tombstone in this graveyard raises an alarm on its own lines (it may be empty; run deja-boo index).\n' };
  }
  const t = pick.tombstone;
  const dir = mkdtempSync(join(tmpdir(), 'deja-boo-try-'));
  try {
    const file = join(dir, basename(t.path));
    writeFileSync(file, t.lines.join('\n') + '\n', 'utf8');
    const r = runCheck(t.lines.join('\n') + '\n', file, root, { head: false });
    const alive = aliveNote(t);
    const intro = `Replaying ${KIND_TEXT[pick.kind]}: ${t.path}, buried ${t.buriedAt.slice(0, 10)} in ${t.commit.slice(0, 7)}.\nThe deleted lines were written to a temporary file and checked like any new code:\n${alive}\n`;
    const outro = `\nThis was a replay of a real burial from this repository's history, not code you wrote. Your own code is checked the same way: deja-boo check <file>, or by the write hook.\n`;
    return { exitCode: 0, stdout: `${intro}${r.stdout}${outro}`, stderr: r.stderr.replace(/^\u2713 clean:.*\n/m, '') };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Entry point for `deja-boo try`. */
export function runTryCommand(): void {
  const r = runTry(process.cwd());
  process.stdout.write(r.stdout);
  process.stderr.write(r.stderr);
  process.exitCode = r.exitCode;
}
