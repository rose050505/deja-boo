import { createHash } from 'node:crypto';
import type { RawBlock, Tombstone, MinerConfig, ParsedCommit } from '../core/types.js';
import { fingerprintLines } from '../core/match.js';
import { detectLanguage } from './language.js';
import { parseLinks } from './link-parser.js';

/**
 * Build a Tombstone from a surviving deleted block and its commit metadata.
 * Returns null if the fingerprint is empty or has fewer than config.minHashes distinct hashes (too short, or an idiom that fires on unrelated code).
 *
 * With `repoUrl`, bare references in the message get `<repoUrl>/issues/N`.
 * Also stores the identifier-renamed fingerprint (`idFingerprint`) that scores multi-identifier renames at check time.
 * `ordinal` is how many tombstones from the same `@@` hunk of the same commit and file came before this one. The first keeps the id
 * sha1(commit:path:@@ old start); later ones add `:ordinal`, so blocks of one hunk no longer collide.
 * Invariant: same inputs always produce the same id; ordinal 0 gives the id every earlier version gave; different ordinals give different ids.
 */
export function buildTombstone(
  block: RawBlock,
  meta: ParsedCommit['meta'],
  config: MinerConfig,
  repoUrl?: string,
  ordinal = 0,
): Tombstone | null {
  const language = detectLanguage(block.filePath);
  const fingerprint = fingerprintLines(block.lines, { ...config, language });

  if (fingerprint.length === 0 || fingerprint.length < config.minHashes) return null;

  // Stable id: sha1("${commit}:${path}:${@@ old start}"), plus ":${ordinal}" for the second and later block of a hunk.
  const id = createHash('sha1')
    .update(`${meta.hash}:${block.filePath}:${block.groupStart ?? block.hunkStart}${ordinal > 0 ? `:${ordinal}` : ''}`)
    .digest('hex');

  const causeOfDeath =
    meta.subject.trim().length === 0
      ? 'cause of death unknown'
      : `${meta.subject.trim()}${meta.body.trim().length > 0 ? '\n\n' + meta.body.trim() : ''}`;

  return {
    id,
    fingerprint: fingerprint.slice().sort((a, b) => a - b),
    idFingerprint: fingerprintLines(block.lines, { ...config, renameIds: true, language }),
    lines: block.lines,
    path: block.filePath,
    language,
    buriedAt: meta.authorDate,
    buriedAtTimestamp: meta.committerTimestamp,
    commit: meta.hash,
    author: meta.authorEmail,
    causeOfDeath,
    links: parseLinks(`${meta.subject}\n${meta.body}`, repoUrl),
    revivals: [],
    deaths: [],
  };
}
