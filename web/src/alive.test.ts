import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { HERO_H, HERO_RATIO, HERO_W } from './hero-art.ts';
import { readFileSync } from 'node:fs';
import { CAST_MS, castDelay, countTargets, countValue, coverBox, smokePuffs, meterModel, parallaxOffset, parseObjectPosition, pupilOffset, staggerDelay } from './alive.ts';
import { THRESHOLDS } from './summon.ts';
import { BLOCK_THRESHOLD, WARN_THRESHOLD } from '../../src/core/level.ts';
import { headlineNumbers } from './first-screen.ts';
import type { SiteStats } from './data.ts';

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), 'utf8');
const css = read('./style.css');
const html = read('../index.html');
const stats = JSON.parse(read('../public/stats.json')) as SiteStats;
const unit = fc.double({ min: 0, max: 1, noNaN: true });

describe('similarity meter', () => {
  it('markers equal the matcher config, never other numbers', () => {
    const m = meterModel(0.95, THRESHOLDS, 'block');
    expect(m.warnPct).toBe(WARN_THRESHOLD * 100);
    expect(m.blockPct).toBe(BLOCK_THRESHOLD * 100);
    fc.assert(fc.property(unit, unit, (a, b) => {
      const th = { warn: Math.min(a, b), block: Math.max(a, b) };
      const r = meterModel(0.5, th, 'warn');
      return r.warnPct === Math.round(th.warn * 100) && r.blockPct === Math.round(th.block * 100);
    }));
  });
  it('fill is blood only for a block; the text equivalent names value and both thresholds', () => {
    expect(meterModel(0.95, THRESHOLDS, 'block').fill).toBe('block');
    expect(meterModel(0.95, THRESHOLDS, 'warn').fill).toBe('warn');
    expect(meterModel(0.95, THRESHOLDS, 'block').text).toBe('95% similar; block threshold 70%, warn threshold 50%');
    fc.assert(fc.property(unit, p => { const m = meterModel(p, THRESHOLDS, 'warn'); return m.pct >= 0 && m.pct <= 100; }));
  });
  it('the page draws the markers from the model, with no hard-coded threshold numbers', () => {
    const main = read('./main.ts');
    expect(main).toMatch(/meterModel\(hit\.similarity, THRESHOLDS, hit\.level\)/);
    expect(main).toMatch(/left:\$\{m\.warnPct\}%/);
    expect(main).toMatch(/left:\$\{m\.blockPct\}%/);
    expect(css).toMatch(/\.meter-fill\.block \{ background: var\(--blood\)/);
  });
});

describe('count-up', () => {
  it('property: starts at 0, ends exactly at the target, monotone, never above it', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 5_000_000 }), unit, unit, (to, a, b) => {
      const [lo, hi] = a < b ? [a, b] : [b, a];
      return countValue(to, 0) === 0 && countValue(to, 1) === to && countValue(to, 2) === to && countValue(to, lo) <= countValue(to, hi) && countValue(to, hi) <= to;
    }));
  });
  it('final values equal the numbers from stats.json', () => {
    const n = headlineNumbers(stats);
    const c = countTargets(stats);
    expect(c.commits).toBe(stats.commits);
    expect(c.comebacks).toBe(stats.revivalsAllTombstones ?? stats.revivals);
    expect(c.viaRevert).toBe(stats.revivalsViaRevertAllTombstones ?? stats.revivalsViaRevert);
    expect(c).toEqual({ commits: n.commits, comebacks: n.comebacks ?? stats.revivals, viaRevert: n.viaRevert ?? stats.revivalsViaRevert });
  });
  it('the final value is the accessible text; the animated copy is aria-hidden', () => {
    const main = read('./main.ts');
    expect(main).toMatch(/class: 'sr-only' \}, fmt\(value\)/);
    expect(main).toMatch(/class: 'count', 'aria-hidden': 'true'/);
  });
});

describe('motion helpers', () => {
  it('stagger is 60 ms per sibling; parallax is 0.15 x scroll, capped, never negative', () => {
    expect(staggerDelay(0)).toBe(0);
    expect(staggerDelay(3)).toBe(180);
    fc.assert(fc.property(fc.double({ min: -1e4, max: 1e5, noNaN: true }), fc.integer({ min: 0, max: 2000 }), (y, lim) => {
      const p = parallaxOffset(y, lim);
      return p >= 0 && p <= lim && (y <= 0 ? p === 0 : p <= y * 0.15 + 1e-9);
    }));
  });
  it('the cast takes 0.6 s at most and nothing under reduced motion', () => {
    expect(CAST_MS).toBeLessThanOrEqual(600);
    expect(castDelay(true)).toBe(0);
    expect(castDelay(false)).toBe(CAST_MS);
  });
  it('coverBox covers the box and keeps the aspect, like object-fit: cover', () => {
    fc.assert(fc.property(fc.integer({ min: 200, max: 2400 }), fc.integer({ min: 200, max: 1200 }), unit, unit, (w, h, px, py) => {
      const b = coverBox(w, h, HERO_W, HERO_H, px, py);
      return b.x <= 1e-9 && b.y <= 1e-9 && b.x + b.w >= w - 1e-9 && b.y + b.h >= h - 1e-9 && Math.abs(b.w / b.h - HERO_RATIO) < 1e-9;
    }));
    const right = coverBox(1440, 468, HERO_W, HERO_H, 1, 0.56);
    expect(right.x + right.w).toBeCloseTo(1440, 6);
    const band = coverBox(375, 375 / HERO_RATIO, HERO_W, HERO_H, 0.7, 0);
    expect(band.w).toBeCloseTo(375, 6);
    expect(band.x).toBeCloseTo(0, 6);
  });
  it('parses the computed object-position', () => {
    expect(parseObjectPosition('100% 30%')).toEqual([1, 0.3]);
    expect(parseObjectPosition('70% 0%')).toEqual([0.7, 0]);
    expect(parseObjectPosition('nonsense')).toEqual([0.5, 0.5]);
  });
  it('pupils move at most 2 px, not at all at zero distance, toward the pointer', () => {
    expect(pupilOffset(0, 0)).toEqual({ x: 0, y: 0 });
    fc.assert(fc.property(fc.double({ min: -3000, max: 3000, noNaN: true }), fc.double({ min: -3000, max: 3000, noNaN: true }), (dx, dy) => {
      const o = pupilOffset(dx, dy, 2);
      return Math.hypot(o.x, o.y) <= 2 + 1e-9 && o.x * dx >= 0 && o.y * dy >= 0;
    }));
  });
  it('smoke puffs: 5 to 8 deterministic circles that rise; the wisp comes first, all are gone before 2.2 s', () => {
    expect(smokePuffs(7)).toEqual(smokePuffs(7));
    fc.assert(fc.property(fc.integer({ min: -5, max: 40 }), n => {
      const d = smokePuffs(n);
      return d.length >= 5 && d.length <= 8 && d.every(p => p.dy < 0 && p.r > 0 && p.delay + p.dur <= 2200) && d[0]!.delay === 0 && new Set(d.map(p => p.tone)).size === 2;
    }));
  });
});

describe('page: the hero ghost and reduced motion', () => {
  it('the hero ghost is a button with its label', () => {
    expect(html).toMatch(/<button id="hero-ghost"[^>]*type="button"[^>]*aria-label="Make the ghost say boo"/);
  });
  it('no fireflies or moon glow are hidden without JS or by default: the reveal hiding rule needs html.js-reveal and no-preference', () => {
    const noPref = css.slice(css.indexOf('@media (prefers-reduced-motion: no-preference)'), css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(noPref).toContain('.js-reveal .reveal:not(.in)');
    expect(css.replace(noPref, '')).not.toContain('.js-reveal');
  });
  it('under reduced motion: no fireflies, cast ring or smoke puffs; animations off; the script skips the reveal, parallax and intro', () => {
    const reduce = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduce).toMatch(/\.fireflies, \.cast, \.puffs \{ display: none; \}/);
    expect(reduce).toMatch(/animation: none !important/);
    const motion = read('./motion.ts');
    expect(motion).toMatch(/if \(reduced \|\| typeof IntersectionObserver/);
    expect(read('./hero.ts')).toMatch(/if \(!prefersReduced\(\)\) initParallax/);
  });
  it('the primary button shimmers while idle and glows on hover and focus', () => {
    expect(css).toMatch(/\.btn\.primary::after \{ animation: shimmer/);
    expect(css).toMatch(/\.btn\.primary:hover, \.btn\.primary:focus-visible \{ box-shadow/);
  });
  it('the stone tooltip is an item card with REVERT badge and the key hint, Esc and keyboard kept', () => {
    const view = read('./graveyard-view.ts');
    expect(view).toMatch(/'tip-badge' \}, 'REVERT'/);
    expect(view).toContain('Press Enter to open');
    expect(view).toMatch(/e\.key === 'Escape'/);
    expect(css).toMatch(/\.tip-epitaph \{ font: italic [^;]*Georgia/);
  });
});
