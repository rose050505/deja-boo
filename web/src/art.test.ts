import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { readFileSync, existsSync } from 'node:fs';
import { BIG_GHOST_H, BIG_GHOST_RISE, BIG_GHOST_SINK, BIG_GHOST_W, PCT_GAP, PCT_W, artUrl, bigGhostExtent, bigGhostSpec, hasTexture, TEXTURE_MIN_W } from './art.ts';
import { ghostOpacity } from './summon.ts';
import { GHOST_RISE, layoutStones } from './layout.ts';
import { centerInView } from './first-screen.ts';

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), 'utf8');
const css = read('./style.css');
const html = read('../index.html');
const view = read('./graveyard-view.ts');
const sim = fc.double({ min: 0, max: 1, noNaN: true });

describe('big ghost picture', () => {
  it('is about 140 px tall with the ghost.webp aspect ratio (257x480)', () => {
    expect(BIG_GHOST_H).toBe(140);
    expect(Math.abs(BIG_GHOST_W / BIG_GHOST_H - 257 / 480)).toBeLessThan(0.005);
  });
  it('opacity equals ghostOpacity(similarity); the image bottom sinks into the stone; percentage is beside it', () => {
    fc.assert(fc.property(sim, p => {
      const g = bigGhostSpec(p);
      expect(g.opacity).toBe(ghostOpacity(p));
      expect(g.pct).toBe(`${Math.round(p * 100)}%`);
      expect(g.y + g.height).toBe(BIG_GHOST_SINK);
      expect(g.y + g.height).toBeGreaterThan(0);
      expect(g.pctX).toBe(g.x + g.width + PCT_GAP);
      expect(g.href.endsWith('art/ghost.webp')).toBe(true);
    }));
  });
  it('the view draws the big ghost as an <image> and keeps the glyph for the small ones', () => {
    expect(view).toMatch(/if \(big\) \{[\s\S]*s\('image'/);
    expect(view).toMatch(/class: 'ghost-body'[\s\S]*GHOST_PATH/);
    expect(view).toContain("'pointer-events': 'none'");
    expect(view).toMatch(/ghostGlyph\(similarity, box, ghostScale\(index\+\+\)\)/);
  });
  it('centring extent covers the stone, the whole picture and the percentage, sized from the image', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 5000 }), fc.integer({ min: 0, max: 5000 }), fc.integer({ min: 16, max: 52 }), (x, y, w) => {
      const box = { x, y, w, h: Math.round(w * 1.3) };
      const e = bigGhostExtent(box);
      const cx = x + w / 2;
      expect(e.top).toBe(y - BIG_GHOST_RISE);
      expect(e.bottom).toBe(y + box.h);
      expect(e.left).toBeLessThanOrEqual(cx - BIG_GHOST_W / 2);
      expect(e.right).toBeGreaterThanOrEqual(cx + BIG_GHOST_W / 2 + PCT_GAP + PCT_W);
      expect(e.left).toBeLessThanOrEqual(x);
      expect(e.right).toBeGreaterThanOrEqual(x + w);
    }));
  });
  it('1280x720 and 375x812: the ghost, stone and percentage fit and are inside the view after centring', () => {
    const box = { x: 1200, y: 400, w: 52, h: 68 };
    const e = bigGhostExtent(box);
    for (const [cw, ch, lw] of [[1280 - 48, Math.round(720 * 0.62), 150], [375 - 48, Math.round(812 * 0.62), 68], [1440 - 48, 450, 150]] as const) {
      const { left, top } = centerInView({ ...e, top: 48 + e.top, bottom: 48 + e.bottom }, cw, ch, lw);
      expect(e.right - e.left).toBeLessThanOrEqual(cw - lw);
      expect(e.bottom - e.top).toBeLessThanOrEqual(ch);
      expect(e.left - left).toBeGreaterThanOrEqual(0);
      expect(e.right - left).toBeLessThanOrEqual(cw - lw);
      expect(48 + e.top - top).toBeGreaterThanOrEqual(0);
      expect(48 + e.bottom - top).toBeLessThanOrEqual(ch);
    }
  });
  it('the layout leaves room above the first row for the whole picture', () => {
    expect(GHOST_RISE).toBeGreaterThanOrEqual(BIG_GHOST_RISE);
    const l = layoutStones([{ id: 'a', path: 'a.ts', buriedAt: '2020-01-01T00:00:00Z', causeOfDeath: 'x', lines: ['a'] }]);
    expect(Math.min(...l.stones.map(s => s.y))).toBeGreaterThanOrEqual(BIG_GHOST_RISE);
  });
  it('the percentage text and the rise animation stay in CSS/markup (text does not depend on the image)', () => {
    expect(css).toMatch(/\.ghost-pct\.big/);
    expect(css).toMatch(/\.ghost \{ animation: ghost-rise/);
    expect(css).toMatch(/\.ghost\.big \.ghost-img \{ filter: drop-shadow/);
  });
});

describe('stone texture', () => {
  it('only stones at least TEXTURE_MIN_W wide get the overlay (monotone)', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 80 }), w => hasTexture(w + 1) >= hasTexture(w)));
    expect(hasTexture(TEXTURE_MIN_W)).toBe(true);
    expect(hasTexture(TEXTURE_MIN_W - 1)).toBe(false);
  });
  it('the overlay does not catch pointer events and keeps the body strokes', () => {
    expect(view).toMatch(/class: 'tex', fill: 'url\(#stone-tex\)', 'pointer-events': 'none'/);
    expect(css).toMatch(/\.stone\.cracked \.body \{ stroke: var\(--blood\)/);
    expect(css).toMatch(/\.stone\.haunted \.body \{ stroke: var\(--ecto\)/);
  });
});

describe('artwork wiring', () => {
  it('all four files exist and are referenced through the base path, never an external URL', () => {
    for (const f of ['hero.webp', 'hero-800.webp', 'ghost.webp', 'horizon.webp', 'stone-texture.webp']) expect(existsSync(new URL(`../public/art/${f}`, import.meta.url))).toBe(true);
    expect(artUrl('ghost.webp')).toMatch(/art\/ghost\.webp$/);
    for (const text of [css, html, view]) expect(text).not.toMatch(/https?:\/\/[^"')\s]*\.webp/);
  });
  it('hero is a decorative picture with explicit size, high priority, a 800 px variant and preload', () => {
    expect(html).toMatch(/<img src="\/art\/hero\.webp" alt="" width="1344" height="756" fetchpriority="high"/);
    expect(html).toMatch(/<source media="\(max-width: 799px\)" srcset="\/art\/hero-800\.webp"/);
    expect(html).toMatch(/<link rel="preload" as="image" href="\/art\/hero\.webp"[^>]*fetchpriority="high"/);
    expect(html).toMatch(/<div class="sky" aria-hidden="true">/);
  });
  it('a failed hero falls back to the old sky gradient', () => {
    expect(html).toContain("classList.add('no-art')");
    expect(css).toMatch(/\.sky\.no-art \.sky-art, \.sky\.no-art \.sky-scrim \{ display: none; \}/);
  });
  it('the CSS moon is dropped when the picture shows; horizon is the wrap background (not in the scrolling content)', () => {
    expect(css).toMatch(/\.sky:not\(\.no-art\) \.moon \{ display: none; \}/);
    expect(css).toMatch(/\.gy-wrap \{[\s\S]*?url\("\/art\/horizon\.webp"\) center bottom \/ cover/);
  });
});
