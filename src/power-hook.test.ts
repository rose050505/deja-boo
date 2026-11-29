import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const guard = JSON.parse(readFileSync(join(ROOT, 'power/hooks/deja-boo-guard.json'), 'utf8')) as { hooks: { action: { command: string } }[] };
const COMMAND = guard.hooks[0]!.action.command;

let dir = '';
const stub = (path: string, body: string): void => {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, `#!/bin/sh\n${body}\n`);
  chmodSync(path, 0o755);
};

/** Run the hook command with `PATH` limited to `bins` plus symlinks to the few system tools it needs (so a real npx or deja-boo on this machine is invisible), in `cwd`, with an event on stdin. */
function run(bins: string[], cwd: string): { status: number | null; stderr: string; stdout: string } {
  const r = spawnSync('/bin/sh', ['-c', COMMAND], { cwd, input: '{"tool_name":"fs_write"}', encoding: 'utf8', env: { PATH: [...bins, join(dir, 'sys')].join(':'), HOME: dir } });
  return { status: r.status, stderr: r.stderr, stdout: r.stdout };
}

describe('power guard hook command', () => {
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'deja-boo-power-'));
    mkdirSync(join(dir, 'sys'));
    for (const tool of ['sh', 'git', 'cat', 'head']) {
      const found = spawnSync('sh', ['-c', `command -v ${tool}`], { encoding: 'utf8' }).stdout.trim();
      if (found !== '') symlinkSync(found, join(dir, 'sys', tool));
    }
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('runs a globally installed deja-boo first and never calls npx', () => {
    stub(join(dir, 'g/deja-boo'), 'echo "global $1 $(cat | head -c 5)"; exit 2');
    stub(join(dir, 'g/npx'), 'echo npx-was-called >&2; exit 0');
    const r = run([join(dir, 'g')], dir);
    expect(r.status).toBe(2);
    expect(r.stdout).toBe('global hook {"too\n');
    expect(r.stderr).not.toContain('npx-was-called');
  });

  it("runs the project's node_modules/.bin/deja-boo when there is no global one", () => {
    const proj = join(dir, 'proj');
    stub(join(proj, 'node_modules/.bin/deja-boo'), 'echo "local $1"; exit 0');
    stub(join(dir, 'n/npx'), 'echo npx-was-called >&2; exit 0');
    const r = run([join(dir, 'n')], proj);
    expect(r.stdout).toBe('local hook\n');
    expect(r.status).toBe(0);
    expect(r.stderr).not.toContain('npx-was-called');
  });

  it('falls back to npx and passes its exit code 0, 1 and 2 through', () => {
    for (const code of [0, 1, 2]) {
      stub(join(dir, `x${code}/npx`), `echo "npx $*" >&2; exit ${code}`);
      const r = run([join(dir, `x${code}`)], dir);
      expect(r.status).toBe(code);
      expect(r.stderr).toBe('npx -y github:rose050505/deja-boo hook\n');
    }
  });

  it('prints one line and exits 1 when nothing local exists and npx fails (offline: exit 128)', () => {
    stub(join(dir, 'off/npx'), 'exit 128');
    const r = run([join(dir, 'off')], dir);
    expect(r.status).toBe(1);
    expect(r.stderr.trimEnd().split('\n')).toHaveLength(1);
    expect(r.stderr).toMatch(/^deja-boo: the guard could not run .*exit 128.*not checked/);
  });

  it('prints the same line when npx is missing altogether', () => {
    const r = run([join(dir, 'empty')], dir);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/guard could not run .*exit 127/);
  });
});
