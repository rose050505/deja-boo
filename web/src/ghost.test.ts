import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { BOO_END_MS, BOO_TEXT, GHOST_PARTS, LUNGE_SCALE, SHAKE_MS, ghostClasses, ghostMarkup, introPlan, replayPlan, runSchedule, schedule, type GhostLevel, type GhostPhase } from './ghost.ts';

const phases = fc.constantFrom<GhostPhase>('hidden', 'smoke', 'form', 'scare', 'settle', 'idle');
const levels = fc.constantFrom<GhostLevel>('block', 'warn', null);
const order = (steps: { phase: GhostPhase }[]): GhostPhase[] => steps.map(s => s.phase);

describe('ghost state classes', () => {
  it('a level adds exactly its class on the big ghost: lv-block only for a block, lv-warn only for a warn', () => {
    fc.assert(fc.property(phases, levels, fc.boolean(), (phase, level, reduced) => {
      const c = ghostClasses({ phase, level, size: 'big', reduced });
      return c.includes('lv-block') === (level === 'block') && c.includes('lv-warn') === (level === 'warn');
    }));
  });
  it('each phase maps to g-<phase>; the BOO pose (g-boo) only in scare and settle', () => {
    for (const p of ['hidden', 'smoke', 'form', 'scare', 'settle', 'idle'] as const) {
      const c = ghostClasses({ phase: p, level: null, size: 'big', reduced: false });
      expect(c).toContain(`g-${p}`);
      expect(c.includes('g-boo')).toBe(p === 'scare' || p === 'settle');
      expect(c.includes('g-entering')).toBe(p !== 'idle');
    }
  });
  it('reduced motion: only idle or the still BOO pose, always g-still', () => {
    fc.assert(fc.property(phases, levels, (phase, level) => {
      const c = ghostClasses({ phase, level, size: 'big', reduced: true });
      return !['g-hidden', 'g-smoke', 'g-form', 'g-settle'].some(x => c.includes(x)) && c.includes('g-still');
    }));
    expect(ghostClasses({ phase: 'scare', level: null, size: 'big', reduced: true })).toContain('g-boo');
  });
  it('small ghosts are only hidden, smoke or idle (never scare, form or settle) and carry no level', () => {
    fc.assert(fc.property(phases, levels, fc.boolean(), (phase, level, reduced) => {
      const c = ghostClasses({ phase, level, size: 'small', reduced });
      return !['g-scare', 'g-form', 'g-settle', 'g-boo'].some(x => c.includes(x)) && c.includes('g-small') && !c.some(x => x.startsWith('lv-'));
    }));
  });
});

describe('ghost entrance', () => {
  it('the phases come in order: hidden, smoke, form, scare, settle, idle, at 0, 0.3, 1.4, 1.65, 1.9 and 2.5 s', () => {
    const full = schedule('full');
    expect(order(full)).toEqual(['hidden', 'smoke', 'form', 'scare', 'settle', 'idle']);
    expect(full.map(s => s.at)).toEqual([0, 300, 1400, 1650, 1900, 2500]);
  });
  it('runSchedule enters every step once, in order, at its time', () => {
    const calls: [number, GhostPhase][] = [];
    const queue: [number, () => void][] = [];
    runSchedule(schedule('full'), (ms, fn) => queue.push([ms, fn]), p => calls.push([queue.length, p]));
    for (const [, fn] of [...queue].sort((a, b) => a[0] - b[0])) fn();
    expect(calls.map(c => c[1])).toEqual(['hidden', 'smoke', 'form', 'scare', 'settle', 'idle']);
    expect(queue.map(q => q[0])).toEqual([0, 300, 1400, 1650, 1900, 2500]);
  });
  it('the applied classes follow the sequence', () => {
    const seen = schedule('full').map(s => ghostClasses({ phase: s.phase, level: 'block', size: 'big', reduced: false }).find(c => /^g-(hidden|smoke|form|scare|settle|idle)$/.test(c)));
    expect(seen).toEqual(['g-hidden', 'g-smoke', 'g-form', 'g-scare', 'g-settle', 'g-idle']);
  });
  it('reduced motion skips straight to idle: no sequence on mount', () => {
    expect(introPlan('big', true, true)).toBeNull();
    expect(introPlan('big', false, false)).toBeNull();
    expect(introPlan('big', false, true)).toBe('full');
  });
  it('a click replays only the scare: scare, settle, idle, never hidden, smoke or form; and only from idle', () => {
    expect(order(schedule('replay'))).toEqual(['scare', 'settle', 'idle']);
    expect(schedule('replay').map(s => s.at)).toEqual([0, 250, 850]);
    expect(replayPlan('big', 'idle')).toBe('replay');
    for (const p of ['hidden', 'smoke', 'form', 'scare', 'settle'] as const) expect(replayPlan('big', p)).toBeNull();
  });
  it('small ghosts only fade in from smoke in 0.6 s and never get the scare', () => {
    expect(introPlan('small', false, true)).toBe('small');
    expect(order(schedule('small'))).toEqual(['smoke', 'idle']);
    expect(schedule('small')[1]!.at).toBe(600);
    for (const p of ['hidden', 'smoke', 'form', 'scare', 'settle', 'idle'] as const) expect(replayPlan('small', p)).toBeNull();
  });
  it('the scare fires the sound hook and the frame shake; the sequence is wired in ghost.ts and the keyframes use the shared --t-* timings', () => {
    const src = readFileSync(new URL('./ghost.ts', import.meta.url), 'utf8');
    const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');
    expect(src).toMatch(/if \(p === 'scare'\) \{ o\.onBoo\?\.\(\); shake\(\); \}/);
    expect(SHAKE_MS).toBe(150);
    expect(LUNGE_SCALE).toBe(1.6);
    for (const k of ['smoke', 'form', 'scare', 'settle']) expect(css).toContain(`var(--t-${k})`);
  });
  it('the filter only exists inside the entrance keyframes, and no turbulence filter is kept', () => {
    const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');
    const idle = css.replace(/@keyframes g-(smoke|form)[\s\S]*?\n  (\}|@keyframes)/g, '');
    expect(idle).not.toMatch(/\.ghost-anim[^{]*\{[^}]*filter:/);
    expect(css).not.toMatch(/feTurbulence|feDisplacementMap/);
  });
});

describe('ghost markup', () => {
  it('two instances never share an id', () => {
    const ids = (m: string): string[] => [...m.matchAll(/ id="([^"]+)"/g)].map(x => x[1]!);
    const a = ids(ghostMarkup('gh1', true));
    const b = ids(ghostMarkup('gh2', true));
    expect(a.length).toBeGreaterThan(0);
    expect(a.every(i => !b.includes(i))).toBe(true);
    expect(new Set(a).size).toBe(a.length);
    expect(ghostMarkup('gh1', true)).toMatch(/url\(#dbg-body-gh1\)/);
  });
  it('every part is a class, not an id, and the file has all of them', () => {
    const m = ghostMarkup('x', false);
    for (const p of GHOST_PARTS) { expect(m).toContain(`class="g-${p}"`); expect(m).not.toContain(` id="${p}"`); }
  });
  it('the BOO bubble is real text in Cinzel, only when asked for', () => {
    const m = ghostMarkup('x', true);
    expect(m).toMatch(new RegExp(`<text[^>]*font-family="Cinzel[^>]*>${BOO_TEXT}</text>`));
    expect(ghostMarkup('x', false)).not.toContain('<text');
    expect(BOO_TEXT).toBe('BOO!');
  });
  it('the left bubble is the right one mirrored about x 50: same text, text centre and path ends mirrored, tail on the left', () => {
    const r = ghostMarkup('x', 'right');
    const l = ghostMarkup('x', 'left');
    expect(ghostMarkup('x', true)).toBe(r);
    expect(l).toContain('g-bubble-l');
    expect(r).not.toContain('g-bubble-l');
    expect(l).toContain(`>${BOO_TEXT}</text>`);
    expect(l).toMatch(/<text x="10"/);
    expect(r).toMatch(/<text x="90"/);
    const xs = (s: string): number[] => [...s.match(/<g class="g-bubble[^>]*><path d="([^"]*)"/)![1]!.matchAll(/[MHL](-?\d+)/g)].map(m => Number(m[1]));
    expect(xs(l)).toEqual(xs(r).map(x => 100 - x));
  });
  it('the stamp lands after the bubble is gone', () => {
    expect(BOO_END_MS).toBe(2500);
  });
});
