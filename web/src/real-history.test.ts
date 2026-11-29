import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { runIndex } from '../../src/miner/index.ts';
import { matchWindowed } from '../../src/core/match.ts';
import { hauntLevel } from '../../src/core/level.ts';
import { DEFAULT_MINER_CONFIG } from '../../src/core/types.ts';
import { DEMO_SNIPPET, DEMO_STONE_ID } from './demo-snippet.ts';

/** The research clone of psf/requests; set DEJA_BOO_REQUESTS to use another path. Skipped when it is absent or at another commit. */
const CLONE = resolve(process.env['DEJA_BOO_REQUESTS'] ?? '../probe/repos/requests');

function headOf(): string | undefined {
  if (!existsSync(CLONE)) return undefined;
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: CLONE, encoding: 'utf8' }).trim();
  } catch {
    return undefined;
  }
}

const head = headOf();

describe.skipIf(head === undefined || !head.startsWith('3c7baaa0'))('real history: requests at 3c7baaa0', () => {
  it('keeps the demo stone id and still blocks the demo snippet', async () => {
    const g = await runIndex(CLONE, DEFAULT_MINER_CONFIG);
    expect(new Set(g.tombstones.map(t => t.id)).size).toBe(g.tombstones.length);
    const stone = g.tombstones.find(t => t.id === DEMO_STONE_ID);
    expect(stone).toBeDefined();
    expect(stone!.buriedAt.startsWith('2020-02-18')).toBe(true);
    const { similarity } = matchWindowed(stone!, DEMO_SNIPPET.split('\n'));
    expect(similarity).toBeGreaterThanOrEqual(0.7);
    expect(hauntLevel(stone!, similarity)).toBe('block');
  }, 180_000);
});
