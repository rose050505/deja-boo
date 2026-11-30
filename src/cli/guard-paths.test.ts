import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from 'vitest';
import * as fc from 'fast-check';
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runIndexCommand, SHALLOW_WARNING, zeroWarning } from './index-command.js';
import { runCheck } from './check-command.js';
import { decideHook } from './hook-command.js';
import { aliveNote, pickReplay, runTry } from './try-command.js';
import { corruptLine, DEFAULT_THRESHOLDS, readGraveyard } from '../watch/load.js';
import { repoRoot } from '../watch/root.js';
import { git } from '../watch/head.js';
import { createGraveyardSource } from '../mcp/source.js';
import { validateGraveyard } from '../core/validate.js';
import { NEXT_STEP } from './comebacks.js';
import { fingerprintLines } from '../core/match.js';
import { findRevenants } from '../core/watch.js';
import { DEFAULT_MINER_CONFIG } from '../core/types.js';
import type { Graveyard, Tombstone } from '../core/types.js';

const BUILDER = fileURLToPath(new URL('../test-fixtures/haunted-http.sh', import.meta.url));
const q = (s: string): string => `"${s}"`;

let dir: string;
let repo: string;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'deja-boo-guard-'));
  repo = join(dir, 'repo');
  execFileSync('bash', [BUILDER, repo], { stdio: 'ignore' });
  // Index from a subfolder: the graveyard must land in the repository root.
  mkdirSync(join(repo, 'haunted_http'), { recursive: true });
  await runIndexCommand([join(repo, 'haunted_http'), '--grace-days', '0']);
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** Capture process.stderr writes made while `fn` runs. */
async function captureStderr(fn: () => Promise<unknown> | unknown): Promise<string> {
  const chunks: string[] = [];
  const spy = vi.spyOn(process.stderr, 'write').mockImplementation(((c: string | Uint8Array) => { chunks.push(String(c)); return true; }) as typeof process.stderr.write);
  const out = vi.spyOn(console, 'log').mockImplementation(() => undefined);
  try { await fn(); } finally { spy.mockRestore(); out.mockRestore(); }
  return chunks.join('');
}

describe('subfolders (item 6)', () => {
  it('index from a subfolder writes <root>/.deja-boo and no second one', () => {
    expect(existsSync(join(repo, '.deja-boo/graveyard.json'))).toBe(true);
    expect(existsSync(join(repo, 'haunted_http/.deja-boo'))).toBe(false);
  });

  it('repoRoot is the top level from any depth, and the folder itself outside a repository', () => {
    expect(repoRoot(join(repo, 'haunted_http'))).toBe(repoRoot(repo));
    expect(repoRoot(repoRoot(join(repo, 'haunted_http')))).toBe(repoRoot(repo));
    const plain = mkdtempSync(join(tmpdir(), 'deja-boo-plain-'));
    try { expect(repoRoot(plain)).toBe(plain); } finally { rmSync(plain, { recursive: true, force: true }); }
  });

  it('check from a subfolder finds the graveyard, compares with HEAD and skips on root-relative paths', () => {
    const sub = join(repo, 'haunted_http');
    const head = execFileSync('git', ['show', 'HEAD:haunted_http/adapter.py'], { cwd: repo }).toString();
    const r = runCheck(head, 'adapter.py', sub);
    expect(r.exitCode).toBe(0);
    expect(r.stderr).toContain('compared with HEAD');
    expect(runCheck('x\n', 'adapter.py', sub).exitCode).not.toBe(3);
  });

  it('the hook finds the graveyard and the file from an event whose cwd is a subfolder', () => {
    const g = readGraveyard(repo);
    expect(g.kind).toBe('ok');
    if (g.kind !== 'ok') return;
    const t = g.graveyard.tombstones.find(x => /^revert/i.test(x.causeOfDeath))!;
    const text = t.lines.join('\n');
    const event = JSON.stringify({ cwd: join(repo, 'haunted_http'), tool_name: 'fs_write', tool_input: { path: 'brand-new.py', text } });
    const r = decideHook(event, { readFile: () => undefined, graveyard: g.graveyard, root: repo, config: { thresholds: { ...DEFAULT_THRESHOLDS } } });
    expect(r.exitCode).toBe(2);
    // dist/ is skipped by path relative to the root, not to the subfolder
    const skipped = JSON.stringify({ cwd: join(repo, 'haunted_http'), tool_name: 'fs_write', tool_input: { path: '../dist/brand-new.py', text } });
    expect(decideHook(skipped, { readFile: () => undefined, graveyard: g.graveyard, root: repo, config: { thresholds: { ...DEFAULT_THRESHOLDS } } }).exitCode).toBe(0);
  });
});

describe('corrupt graveyard (item 7)', () => {
  let bad: string;
  beforeEach(() => {
    bad = mkdtempSync(join(tmpdir(), 'deja-boo-bad-'));
    mkdirSync(join(bad, '.deja-boo'));
  });
  afterEach(() => rmSync(bad, { recursive: true, force: true }));
  const put = (text: string): void => writeFileSync(join(bad, '.deja-boo/graveyard.json'), text);

  it('missing is missing; conflict markers, invalid JSON and a wrong shape are corrupt with a reason', () => {
    rmSync(join(bad, '.deja-boo'), { recursive: true });
    expect(readGraveyard(bad).kind).toBe('missing');
    mkdirSync(join(bad, '.deja-boo'));
    put('{\n<<<<<<< HEAD\n"tombstones": []\n=======\n"tombstones": [1]\n>>>>>>> x\n}');
    expect(readGraveyard(bad)).toEqual({ kind: 'corrupt', reason: 'not valid JSON, it has merge-conflict markers' });
    put('{nope');
    expect(readGraveyard(bad)).toEqual({ kind: 'corrupt', reason: 'not valid JSON' });
    put('{"tombstones":[{"id":"a"}]}');
    const r = readGraveyard(bad);
    expect(r.kind === 'corrupt' && r.reason).toMatch(/^tombstones\[0\]/);
  });

  it('check: one line, exit 3, no stack trace, for every kind of corruption', () => {
    for (const text of ['{nope', '<<<<<<< HEAD\n{}', '{"tombstones":[{"id":"a"}]}', '[]', 'null', '{"tombstones":[{"id":"a","path":"p","language":"x","commit":"c","causeOfDeath":"d","buriedAt":"2020-01-01","lines":1}]}']) {
      put(text);
      const r = runCheck('x\n', undefined, bad);
      expect(r.exitCode).toBe(3);
      expect(r.stdout).toBe('');
      expect(r.stderr).toMatch(/^deja-boo: graveyard corrupt \(.+\); run deja-boo index\n$/);
      expect(r.stderr).not.toMatch(/TypeError|\n.*\bat /);
    }
  });

  it('hook: exit 1 (visible, not blocking) with the same line; no write is checked, nothing throws', () => {
    put('<<<<<<< HEAD');
    const g = readGraveyard(bad);
    expect(g.kind).toBe('corrupt');
    const ev = JSON.stringify({ cwd: bad, tool_name: 'fs_write', tool_input: { path: 'a.ts', text: 'const a = 1;\nconst b = 2;\n' } });
    const r = decideHook(ev, { readFile: () => undefined, graveyard: undefined, ...(g.kind === 'corrupt' ? { corrupt: g.reason } : {}), config: { thresholds: { ...DEFAULT_THRESHOLDS } } });
    expect(r).toEqual({ exitCode: 1, stderr: `${corruptLine('not valid JSON, it has merge-conflict markers')}\n` });
  });

  it('property: any JSON that is not a graveyard is corrupt or valid, never a throw, and the reason is one line', () => {
    fc.assert(fc.property(fc.jsonValue(), j => {
      put(JSON.stringify(j));
      const r = readGraveyard(bad);
      if (r.kind === 'corrupt') expect(r.reason).not.toContain('\n');
      expect(r.kind === 'ok').toBe(validateGraveyard(j).ok);
    }), { numRuns: 60 });
  });
});

describe('MCP source reload (item 9)', () => {
  it('re-reads only when the file changed', () => {
    const d = mkdtempSync(join(tmpdir(), 'deja-boo-src-'));
    try {
      mkdirSync(join(d, '.deja-boo'));
      const file = join(d, '.deja-boo/graveyard.json');
      const src = createGraveyardSource(d);
      expect(src.current().graveyard.kind).toBe('missing');
      expect(src.current().reloaded).toBe(false);
      writeFileSync(file, JSON.stringify({ tombstones: [], stats: {} }));
      const a = src.current();
      expect(a.reloaded).toBe(true);
      expect(a.graveyard.kind === 'ok' && a.graveyard.graveyard.tombstones).toHaveLength(0);
      expect(src.current().reloaded).toBe(false);
      writeFileSync(file, '{broken');
      utimesSync(file, new Date(2030, 1, 1), new Date(2030, 1, 1));
      const b = src.current();
      expect(b.reloaded).toBe(true);
      expect(b.graveyard.kind).toBe('corrupt');
      writeFileSync(file, JSON.stringify({ tombstones: [], stats: {} }));
      utimesSync(file, new Date(2031, 1, 1), new Date(2031, 1, 1));
      expect(src.current().graveyard.kind).toBe('ok');
    } finally { rmSync(d, { recursive: true, force: true }); }
  });
});

describe('shallow clones and empty results (item 5)', () => {
  it('warns on a --depth 1 clone with the fix, and on 0 tombstones', async () => {
    const shallow = join(dir, 'shallow');
    execFileSync('git', ['clone', '-q', '--depth', '1', `file://${repo}`, shallow]);
    const err = await captureStderr(() => runIndexCommand([shallow]));
    expect(err).toContain(SHALLOW_WARNING);
    expect(SHALLOW_WARNING).toContain('git fetch --unshallow');
    expect(err).toMatch(/0 tombstones found/);
  });

  it('a complete clone with nothing buried warns about 0 tombstones but not about shallowness', async () => {
    const empty = join(dir, 'tiny');
    mkdirSync(empty);
    execSync('git init -q && git config user.email a@b.c && git config user.name n && echo hi > a.txt && git add . && git commit -q -m one', { cwd: empty });
    const err = await captureStderr(() => runIndexCommand([empty]));
    expect(err).toContain(zeroWarning(1, 4));
    expect(err).not.toContain(SHALLOW_WARNING);
  });

  it('a normal index run prints neither warning', async () => {
    const err = await captureStderr(() => runIndexCommand([repo, '--grace-days', '0']));
    expect(err).toBe('');
  });
});

describe('git errors are not silent (item 10)', () => {
  it('prints one stderr line per distinct failure, returns undefined, and stays quiet for an expected miss', async () => {
    const notRepo = mkdtempSync(join(tmpdir(), 'deja-boo-nogit-'));
    try {
      const err = await captureStderr(() => {
        expect(git(notRepo, ['show', 'HEAD:nope'])).toBeUndefined();
        expect(git(notRepo, ['show', 'HEAD:nope'])).toBeUndefined();
        expect(git(repo, ['show', 'HEAD:no/such/file'], { expected: /does not exist|exists on disk/ })).toBeUndefined();
      });
      expect(err.trimEnd().split('\n')).toHaveLength(1);
      expect(err).toMatch(/^deja-boo: git show failed \(exit 128\): fatal: not a git repository/);
    } finally { rmSync(notRepo, { recursive: true, force: true }); }
  });
});

describe('deja-boo try (item 11)', () => {
  it('replays the newest Revert of this repository through the normal check and says it was a replay', () => {
    const r = runTry(join(repo, 'haunted_http'));
    expect(r.exitCode).toBe(0);
    const g = readGraveyard(repo);
    if (g.kind !== 'ok') throw new Error('graveyard');
    const revert = g.graveyard.tombstones.find(t => /^revert/i.test(t.causeOfDeath))!;
    for (const part of [revert.id, revert.commit, revert.buriedAt, 'cause:', revert.causeOfDeath.split('\n')[0]!, 'BLOCK', 'the most recent Revert']) expect(r.stdout).toContain(part);
    expect(r.stdout).toMatch(/This was a replay of a real burial from this repository's history/);
    expect(r.stdout.trimEnd().endsWith('or by the write hook.')).toBe(true);
  });

  it('leaves no temporary file behind', () => {
    const before = existsSync(tmpdir()) ? execSync(`ls -d ${q(tmpdir())}/deja-boo-try-* 2>/dev/null || true`).toString() : '';
    runTry(repo);
    expect(execSync(`ls -d ${q(tmpdir())}/deja-boo-try-* 2>/dev/null || true`).toString()).toBe(before);
  });

  it('prefers a Revert, then a comeback, then the largest, and only a stone that raises an alarm', () => {
    const g = readGraveyard(repo);
    if (g.kind !== 'ok') throw new Error('graveyard');
    const all = g.graveyard.tombstones;
    const th = { ...DEFAULT_THRESHOLDS };
    expect(pickReplay(g.graveyard, th)?.kind).toBe('Revert');
    const noRevert = { ...g.graveyard, tombstones: all.map(t => ({ ...t, causeOfDeath: 'remove it' })) };
    // without a Revert the stones that came back go first (alive at HEAD, they raise nothing; the choice must still be an alarming stone)
    const pick = pickReplay(noRevert, th);
    if (pick !== undefined) expect(['comeback', 'largest']).toContain(pick.kind);
    expect(pickReplay({ ...g.graveyard, tombstones: [] }, th)).toBeUndefined();
  });

  it('fallbacks: comeback beats size; size is used when nothing came back (graveyards built by hand)', () => {
    const mk = (id: string, n: number, over: Record<string, unknown> = {}): Tombstone => {
      const lines = Array.from({ length: n }, (_, i) => `  const ${id}${i} = ${id}Call${i}(arg${i}, ${i * 7}, opts.${id});`);
      return {
        id, path: `src/${id}.ts`, language: 'typescript', buriedAt: '2024-01-01T00:00:00Z', buriedAtTimestamp: 1704067200, commit: id.padEnd(40, '0'), author: 'a@b.c',
        causeOfDeath: 'drop it', links: [], revivals: [], deaths: [], lines, fingerprint: fingerprintLines(lines, { ...DEFAULT_MINER_CONFIG, language: 'typescript' }), ...over,
      };
    };
    const yard = (...tombstones: Tombstone[]): Graveyard => ({ tombstones, stats: {} as Graveyard['stats'] });
    const small = mk('small', 10);
    const big = mk('big', 40);
    const back = mk('back', 10, { revivals: [{ commit: 'f'.repeat(40), date: '2024-06-01T00:00:00Z', subject: 'again', similarity: 0.9, isRevert: false, isMergeArtifact: false, patchId: 'p' }] });
    const th = { ...DEFAULT_THRESHOLDS };
    expect(pickReplay(yard(small, big), th)).toMatchObject({ kind: 'largest', tombstone: { id: 'big' } });
    expect(pickReplay(yard(small, big, back), th)).toMatchObject({ kind: 'comeback', tombstone: { id: 'back' } });
    expect(pickReplay(yard(small, big, mk('rev', 10, { causeOfDeath: 'Revert "x"', buriedAtTimestamp: 1 })), th)).toMatchObject({ kind: 'Revert' });
  });

  it('prefers a stone that is not alive at HEAD inside each group, and falls back to an alive one with a note', () => {
    const mk = (id: string, over: Record<string, unknown> = {}): Tombstone => {
      const lines = Array.from({ length: 10 }, (_, i) => `  const ${id}${i} = ${id}Call${i}(arg${i}, ${i * 7}, opts.${id});`);
      return {
        id, path: `src/${id}.ts`, language: 'typescript', buriedAt: '2024-01-01T00:00:00Z', buriedAtTimestamp: 1704067200, commit: id.padEnd(40, '0'), author: 'a@b.c',
        causeOfDeath: 'Revert "x"', links: [], revivals: [], deaths: [], lines, fingerprint: fingerprintLines(lines, { ...DEFAULT_MINER_CONFIG, language: 'typescript' }), ...over,
      };
    };
    const yard = (...tombstones: Tombstone[]): Graveyard => ({ tombstones, stats: {} as Graveyard['stats'] });
    const th = { ...DEFAULT_THRESHOLDS };
    const newerAlive = mk('alive', { aliveAtHead: true, buriedAtTimestamp: 1800000000 });
    const olderDead = mk('dead', { aliveAtHead: false, buriedAtTimestamp: 1 });
    expect(pickReplay(yard(newerAlive, olderDead), th)).toMatchObject({ kind: 'Revert', tombstone: { id: 'dead' } });
    expect(pickReplay(yard(newerAlive), th)).toMatchObject({ kind: 'Revert', tombstone: { id: 'alive' } });
    // a dead non-Revert does not outrank an alive Revert: group order stays
    const deadPlain = mk('plain', { causeOfDeath: 'drop it', aliveAtHead: false });
    expect(pickReplay(yard(newerAlive, deadPlain), th)).toMatchObject({ kind: 'Revert', tombstone: { id: 'alive' } });
    expect(aliveNote(newerAlive)).toContain('still in the tree at HEAD');
    expect(aliveNote(newerAlive)).toContain('is clean');
    expect(aliveNote(olderDead)).toBe('');
  });

  it('only replays a stone that check shows first when two stones share the same lines', () => {
    const lines = Array.from({ length: 10 }, (_, i) => `  const dup${i} = dupCall${i}(arg${i}, ${i * 7}, opts.dup);`);
    const mk = (id: string, over: Record<string, unknown> = {}): Tombstone => ({
      id, path: 'src/dup.ts', language: 'typescript', buriedAt: '2024-01-01T00:00:00Z', buriedAtTimestamp: 1, commit: id.padEnd(40, '0'), author: 'a@b.c',
      causeOfDeath: 'Revert "x"', links: [], revivals: [], deaths: [], lines, fingerprint: fingerprintLines(lines, { ...DEFAULT_MINER_CONFIG, language: 'typescript' }), ...over,
    });
    const yard = (...tombstones: Tombstone[]): Graveyard => ({ tombstones, stats: {} as Graveyard['stats'] });
    const th = { ...DEFAULT_THRESHOLDS };
    const top = mk('aaa', { causeOfDeath: 'Apply format guidelines', buriedAtTimestamp: 1 });
    const second = mk('zzz', { buriedAtTimestamp: 1800000000 });
    // equal similarity: check lists the lower id first, so the newer Revert 'zzz' is not the replay
    expect(findRevenants(yard(top, second), lines, th)[0]?.tombstone.id).toBe('aaa');
    expect(pickReplay(yard(top, second), th)).toMatchObject({ kind: 'largest', tombstone: { id: 'aaa' } });
    // when the top hit is itself a Revert, it is the Revert pick even though it is older
    const topRevert = mk('aaa', { buriedAtTimestamp: 1 });
    expect(pickReplay(yard(topRevert, second), th)).toMatchObject({ kind: 'Revert', tombstone: { id: 'aaa' } });
  });

  it('missing graveyard: exit 3, nothing replayed', () => {
    const plain = mkdtempSync(join(tmpdir(), 'deja-boo-notry-'));
    try {
      const r = runTry(plain);
      expect(r.exitCode).toBe(3);
      expect(r.stdout).toBe('');
      expect(r.stderr).toContain('no graveyard');
    } finally { rmSync(plain, { recursive: true, force: true }); }
  });

  it('the index summary suggests try first', () => {
    expect(NEXT_STEP.startsWith('Next: deja-boo try')).toBe(true);
    expect(readFileSync(join(repo, '.deja-boo/graveyard.json'), 'utf8').length).toBeGreaterThan(10);
  });
});
