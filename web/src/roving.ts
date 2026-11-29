/** Stone ids in reading order: row by row, left to right inside a row (ties by y, then id). Invariant: a permutation of the input ids. */
export function readingOrder(stones: readonly { id: string; row: number; x: number; y: number }[]): string[] {
  return [...stones]
    .sort((a, b) => a.row - b.row || a.x - b.x || a.y - b.y || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map(s => s.id);
}

/**
 * The index to focus after `key` in a roving group of `count` items, or null when the key is not one the group handles.
 * Invariant: the result is null or lies in [0, count - 1]; arrows stop at the ends; Home and End jump to the ends.
 */
export function rovingTarget(count: number, current: number, key: string): number | null {
  if (count <= 0) return null;
  const last = count - 1;
  const at = Math.min(last, Math.max(0, current));
  switch (key) {
    case 'ArrowRight': case 'ArrowDown': return Math.min(last, at + 1);
    case 'ArrowLeft': case 'ArrowUp': return Math.max(0, at - 1);
    case 'Home': return 0;
    case 'End': return last;
    default: return null;
  }
}
