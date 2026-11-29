import type { Tombstone } from './types.js';

/** Result of `validateGraveyard`: the tombstones, or the first problem found. */
export type Validation = { ok: true; tombstones: Tombstone[] } | { ok: false; reason: string };

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const isStrArray = (x: unknown): x is string[] => Array.isArray(x) && x.every(isStr);
const isNumArray = (x: unknown): x is number[] => Array.isArray(x) && x.every(n => typeof n === 'number' && Number.isFinite(n));
const isDate = (x: unknown): boolean => isStr(x) && !Number.isNaN(Date.parse(x));

function tombstoneProblem(t: unknown): string | null {
  if (!isObj(t)) return 'is not an object';
  for (const k of ['id', 'path', 'language', 'commit', 'causeOfDeath'] as const) if (!isStr(t[k])) return `has no text field "${k}"`;
  if (!isDate(t['buriedAt'])) return 'has no valid "buriedAt" date';
  if (!isStrArray(t['lines'])) return '"lines" is not a list of text lines';
  if (!isNumArray(t['fingerprint'])) return '"fingerprint" is not a list of numbers';
  if (!Array.isArray(t['links']) || !t['links'].every(l => isObj(l) && isStr(l['type']) && isStr(l['ref']))) return '"links" is not a list of links';
  if (!Array.isArray(t['revivals'])) return '"revivals" is not a list';
  for (const r of t['revivals']) {
    if (!isObj(r) || !isStr(r['commit']) || !isDate(r['date']) || !isStr(r['subject']) || typeof r['similarity'] !== 'number' || typeof r['isRevert'] !== 'boolean') {
      return '"revivals" has an entry without commit, date, subject, similarity or isRevert';
    }
  }
  if (t['aliveAtHead'] !== undefined && typeof t['aliveAtHead'] !== 'boolean') return '"aliveAtHead" is not true or false';
  return null;
}

/**
 * Check that parsed JSON has the shape `deja-boo index` writes: an object with a `tombstones` list of well-formed records.
 * Invariant: ok only when every tombstone has the fields the page reads; never throws, whatever the input.
 */
export function validateGraveyard(json: unknown): Validation {
  if (!isObj(json)) return { ok: false, reason: 'the top level is not an object' };
  const list = json['tombstones'];
  if (!Array.isArray(list)) return { ok: false, reason: 'it has no "tombstones" list' };
  for (let i = 0; i < list.length; i++) {
    const p = tombstoneProblem(list[i]);
    if (p !== null) return { ok: false, reason: `tombstones[${i}] ${p}` };
  }
  return { ok: true, tombstones: list as Tombstone[] };
}

