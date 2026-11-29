import type { Thresholds, Tombstone } from '../../src/core/types.ts';
import { hasObituaryText } from '../../src/core/obituary.ts';
import { isRevertSubject } from '../../src/core/revert.ts';

/** `1 tombstone`, `0 tombstones`, `12 tombstones`. Invariant: singular exactly when n is 1. */
export const tombstoneCount = (n: number): string => `${n} tombstone${n === 1 ? '' : 's'}`;

/** What a card says when a match is as similar as a block needs but the level is only a warning. */
export const BLOCK_NEEDS_REASON = 'Block needs a reason (a Revert or an issue/PR link); this commit gives none, so it is a warning.';

/** The same evidence test as `hauntLevel`: a Revert, an issue or PR link, or obituary text. */
const hasEvidence = (t: Pick<Tombstone, 'causeOfDeath' | 'links' | 'obituary'>): boolean =>
  isRevertSubject(t.causeOfDeath) || t.links.length > 0 || hasObituaryText(t.obituary);

/**
 * The sentence explaining why a hit at or above the block threshold is only a warning; null otherwise.
 * Invariant: non-null only for level `warn` with similarity >= thresholds.block and a tombstone without evidence.
 */
export function warnReason(
  t: Pick<Tombstone, 'causeOfDeath' | 'links' | 'obituary'>,
  similarity: number,
  level: 'warn' | 'block',
  thresholds: Thresholds,
): string | null {
  return level === 'warn' && similarity >= thresholds.block && !hasEvidence(t) ? BLOCK_NEEDS_REASON : null;
}
