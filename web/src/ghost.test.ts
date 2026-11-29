import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { BOO_TEXT, GHOST_PARTS, ghostClasses, ghostMarkup, type GhostLevel, type GhostPhase } from './ghost.ts';

const phases = fc.constantFrom<GhostPhase>('hidden', 'rise', 'boo', 'idle');
const levels = fc.constantFrom<GhostLevel>('block', 'warn', null);

describe('ghost state classes', () => {
  it('a level adds exactly its class on the big ghost: lv-block only for a block, lv-warn only for a warn', () => {
    fc.assert(fc.property(phases, levels, fc.boolean(), (phase, level, reduced) => {
      const c = ghostClasses({ phase, level, size: 'big', reduced });
      return c.includes('lv-block') === (level === 'block') && c.includes('lv-warn') === (level === 'warn');
    }));
  });
  it('phase classes: hidden, rise, boo, idle each map to g-<phase>', () => {
    for (const p of ['hidden', 'rise', 'boo', 'idle'] as const) expect(ghostClasses({ phase: p, level: null, size: 'big', reduced: false })).toContain(`g-${p}`);
  });
  it('reduced motion: never hidden or rising, always g-still', () => {
    fc.assert(fc.property(phases, levels, (phase, level) => {
      const c = ghostClasses({ phase, level, size: 'big', reduced: true });
      return !c.includes('g-hidden') && !c.includes('g-rise') && c.includes('g-still');
    }));
    expect(ghostClasses({ phase: 'boo', level: null, size: 'big', reduced: true })).toContain('g-boo');
  });
  it('small ghosts are idle only and carry no level', () => {
    fc.assert(fc.property(phases, levels, fc.boolean(), (phase, level, reduced) => {
      const c = ghostClasses({ phase, level, size: 'small', reduced });
      return c.includes('g-idle') && c.includes('g-small') && !c.some(x => x.startsWith('lv-'));
    }));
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
});
