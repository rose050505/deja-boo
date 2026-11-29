import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { readFileSync, existsSync } from 'node:fs';
import { pctSide, BOO_REACH, BIG_GHOST_GAP, BIG_GHOST_H, BIG_GHOST_PEAK_LEFT, BIG_GHOST_PEAK_RISE, BIG_GHOST_RISE, BIG_GHOST_W, CRACKED_STONE, GHOST_HEM_Y, GHOST_TOP_Y, GHOST_VB_H, PCT_GAP, PCT_W, PLAIN_STONES, SMALL_GHOST_GAP, SMALL_GHOST_H, SMALL_GHOST_W, artUrl, bigGhostExtent, bigGhostSpec, smallGhostSpec, stoneSprite } from './art.ts';
import { ghostOpacity } from './summon.ts';
import { GHOST_RISE, layoutStones } from './layout.ts';
import { centerInView } from './first-screen.ts';

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), 'utf8');
const css = read('./style.css');
const html = read('../index.html');
const view = read('./graveyard-view.ts');
const sim = fc.double({ min: 0, max: 1, noNaN: true });

describe('ghost (inline ghost.svg)', () => {
  it('big ghost is 120 px tall with the ghost.svg aspect (116x112): 124 px wide; small is about 34 px wide', () => {
    expect([BIG_GHOST_H, BIG_GHOST_W]).toEqual([120, 124]);
    expect([SMALL_GHOST_W, SMALL_GHOST_H]).toEqual([34, 33]);
  });
  it('opacity equals ghostOpacity(similarity); the hem floats just above the stone; the percentage is beside the box', () => {
    fc.assert(fc.property(sim, p => {
      for (const [g, gap, h] of [[bigGhostSpec(p), BIG_GHOST_GAP, BIG_GHOST_H], [smallGhostSpec(p), SMALL_GHOST_GAP, SMALL_GHOST_H]] as const) {
        expect(g.opacity).toBe(ghostOpacity(p));
        expect(g.pct).toBe(`${Math.round(p * 100)}%`);
        const hem = g.y + (GHOST_HEM_Y * h) / GHOST_VB_H;
        expect(hem).toBeCloseTo(-gap, 6);
        expect(g.pctX).toBeGreaterThan(g.x + g.width);
        expect(g).not.toHaveProperty('href');
      }
    }));
  });
  it('the page top of the big ghost, bob included, stays inside BIG_GHOST_RISE', () => {
    const g = bigGhostSpec(1);
    const top = g.y + (GHOST_TOP_Y * BIG_GHOST_H) / GHOST_VB_H - 3;
    expect(-top).toBeLessThanOrEqual(BIG_GHOST_RISE);
  });
  it('centring extent covers the stone, the ghost box above it and the percentage', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 5000 }), fc.integer({ min: 0, max: 5000 }), fc.integer({ min: 16, max: 52 }), (x, y, w) => {
      const box = { x, y, w, h: Math.round(w * 1.3) };
      const e = bigGhostExtent(box);
      const cx = x + w / 2;
      expect(e.top).toBe(y - BIG_GHOST_PEAK_RISE);
      expect(e.bottom).toBe(y + box.h);
      expect(e.left).toBeLessThanOrEqual(cx - BIG_GHOST_PEAK_LEFT);
      expect(e.right).toBeGreaterThanOrEqual(cx + BIG_GHOST_W / 2 + PCT_GAP + PCT_W);
      expect(e.left).toBeLessThanOrEqual(x);
      expect(e.right).toBeGreaterThanOrEqual(x + w);
    }));
  });
  it('1280x720, 375x812 and 1440x900: the ghost, stone and percentage fit and are inside the view after centring (the percentage side follows the width)', () => {
    const box = { x: 1200, y: 400, w: 52, h: 68 };
    // Scroll-area widths of the real page: viewport minus the main padding (2 x 24) and the panel padding (2 x 32, or 2 x 16 below 600 px).
    for (const [cw, ch, lw] of [[1280 - 48 - 64, Math.round(720 * 0.62), 150], [375 - 48 - 32, Math.round(812 * 0.62), 80], [1440 - 48 - 64, 450, 150]] as const) {
      const side = pctSide(box.x + box.w / 2, 2600, cw - lw);
      const e = bigGhostExtent(box, side);
      const { left, top } = centerInView({ ...e, top: 72 + e.top, bottom: 72 + e.bottom }, cw, ch, lw);
      expect(e.right - e.left).toBeLessThanOrEqual(cw - lw);
      expect(e.bottom - e.top).toBeLessThanOrEqual(ch);
      expect(e.left - left).toBeGreaterThanOrEqual(0);
      expect(e.right - left).toBeLessThanOrEqual(cw - lw);
      expect(72 + e.top - top).toBeGreaterThanOrEqual(0);
      expect(72 + e.bottom - top).toBeLessThanOrEqual(ch);
    }
  });
  it('the percentage goes left of the ghost when the right side has no room, and stays right when it fits', () => {
    expect(pctSide(1200, 2600, 1200 - 150)).toBe('right');
    expect(pctSide(1200, 2600, 295 - 80)).toBe('left');
    // The svg's right edge counts too, even on a wide screen.
    expect(pctSide(2590, 2600, 1000)).toBe('left');
    // No room on either side of the svg: keep the default.
    expect(pctSide(10, 2600, 100)).toBe('right');
  });
  it('the BOO bubble rides the percentage side: 375x812 (215 px visible) puts both on the left, 1440 keeps both on the right', () => {
    expect(pctSide(1200, 2600, 295 - 80)).toBe('left');
    expect(pctSide(1200, 2600, 1440 - 48 - 64 - 150)).toBe('right');
    expect(BOO_REACH).toBeLessThan(BIG_GHOST_W / 2 + PCT_GAP + PCT_W);
  });
  it('property: on the chosen side the bubble at the 1.6x peak lies inside the extent, and inside the visible width whenever the picture fits at all', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 2600 }), fc.integer({ min: 200, max: 1500 }), (cx, visible) => {
      const side = pctSide(cx, 2600, visible);
      const e = bigGhostExtent({ x: cx - 26, y: 300, w: 52, h: 68 }, side);
      if (side === 'right') expect(e.right).toBeGreaterThanOrEqual(cx + BOO_REACH);
      else expect(e.left).toBeLessThanOrEqual(cx - BOO_REACH);
      const roomed = side === 'left' ? cx - BOO_REACH >= 0 : cx + BOO_REACH <= 2600;
      if (roomed && visible >= e.right - e.left) expect(e.right - e.left).toBeLessThanOrEqual(visible);
    }));
  });
  it('property: the left percentage lies left of the ghost box and inside the extent; the right one lies right of it', () => {
    fc.assert(fc.property(sim, p => {
      const l = bigGhostSpec(p, 'left');
      const r = bigGhostSpec(p, 'right');
      expect(l.pctAnchor).toBe('end');
      expect(l.pctX).toBeLessThan(l.x);
      expect(r.pctAnchor).toBe('start');
      expect(r.pctX).toBeGreaterThan(r.x + r.width);
      const box = { x: 1000, y: 400, w: 40, h: 52 };
      const e = bigGhostExtent(box, 'left');
      expect(e.left).toBeLessThanOrEqual(1020 + l.pctX - PCT_W);
      expect(e.right - e.left).toBeLessThan(bigGhostExtent(box, 'right').right - bigGhostExtent(box, 'right').left);
    }));
  });
  it('the layout leaves room above the first row for the whole ghost', () => {
    expect(GHOST_RISE).toBeGreaterThanOrEqual(BIG_GHOST_RISE);
    const l = layoutStones([{ id: 'a', path: 'a.ts', buriedAt: '2020-01-01T00:00:00Z', causeOfDeath: 'x', lines: ['a'] }]);
    expect(Math.min(...l.stones.map(s => s.y))).toBeGreaterThanOrEqual(BIG_GHOST_RISE);
  });
  it('the sky above the first row holds the 1.6x peak of the lunge (the scroll area never cuts it)', () => {
    expect(view).toMatch(/const SKY = 72;/);
    expect(css).toMatch(/\.gy-inner \{[^}]*padding-top: 72px/);
    expect(72 + GHOST_RISE).toBeGreaterThanOrEqual(BIG_GHOST_PEAK_RISE);
    // Measured: hem 2 px above the stone, box 120 px tall, scaled 1.6x about 60% of its height, lifted 6%.
    const top = -(BIG_GHOST_GAP + (98 * BIG_GHOST_H) / 112);
    const origin = top + 0.6 * BIG_GHOST_H;
    const peakTop = origin + (top - origin) * 1.6 - 0.06 * BIG_GHOST_H * 1.6;
    expect(-peakTop).toBeLessThanOrEqual(BIG_GHOST_PEAK_RISE);
    expect(BIG_GHOST_W / 2 * 1.6 + 0.04 * BIG_GHOST_W).toBeLessThanOrEqual(BIG_GHOST_PEAK_LEFT);
  });
  it('the view mounts the inline svg (no image, no glyph fallback); the raster ghost and GHOST_PATH are gone', () => {
    expect(view).toMatch(/mountGhost\(anim,/);
    expect(view).not.toMatch(/ghost\.webp|GHOST_PATH|ghost-fallback|ghost-img|noimg/);
    expect(css).not.toMatch(/ghost-fallback|ghost-img|noimg/);
    expect(existsSync(new URL('../public/art/ghost.webp', import.meta.url))).toBe(false);
    expect(existsSync(new URL('../public/art/ghost.svg', import.meta.url))).toBe(true);
  });
  it('the percentage stays in the markup (text does not depend on the drawing)', () => {
    expect(css).toMatch(/\.ghost-pct\.big/);
    expect(view).toMatch(/class: big \? 'ghost-pct big' : 'ghost-pct'/);
  });
});

describe('tombstone sprites', () => {
  const ids = fc.string({ minLength: 1, maxLength: 40 });
  it('property: the choice is stable, cracked stones always get the cracked sprite, the others one of the four plain designs', () => {
    fc.assert(fc.property(ids, id => {
      expect(stoneSprite(id, true)).toBe(CRACKED_STONE);
      expect(stoneSprite(id, false)).toBe(stoneSprite(id, false));
      expect(PLAIN_STONES).toContain(stoneSprite(id, false));
    }));
  });
  it('all four plain designs are used across many ids', () => {
    const seen = new Set(Array.from({ length: 200 }, (_, i) => stoneSprite(`id-${i}`, false)));
    expect(seen.size).toBe(4);
  });
  it('the view draws one <image> per stone, bottom-aligned, under an invisible hit path; no texture code is left', () => {
    expect(view).toMatch(/class: 'sprite', href: artUrl\(stoneSprite\(t\.id, cracked\)\)[\s\S]*preserveAspectRatio: 'xMidYMax meet'/);
    expect(view).toMatch(/class: 'body', fill: 'url\(#stone-grad\)', 'pointer-events': 'all'/);
    expect(view).not.toMatch(/stone-tex|hasTexture|stone-texture/);
    expect(view).not.toMatch(/class: 'crack'/);
  });
  it('the gradient body is the fallback: hidden only after the sprite loaded; a failed sprite is removed', () => {
    expect(css).toMatch(/\.stone\.has-sprite \.body \{ fill: transparent; stroke: none; \}/);
    expect(view).toMatch(/'load'[\s\S]*'has-sprite'[\s\S]*, true\)/);
    expect(view).toMatch(/'error'[\s\S]*t\.remove\(\)/);
  });
  it('hover lifts 2 px with an ecto shadow, focus keeps a visible ring, haunted glows; no per-stone animation loop', () => {
    expect(css).toMatch(/\.stone:hover \.sprite \{ translate: 0 -2px; filter: drop-shadow\(0 0 6px rgba\(124, 255, 178/);
    expect(css).toMatch(/\.stone:focus-visible \.sprite \{ filter: drop-shadow\(0 0 2px var\(--ecto\)\)/);
    expect(css).toMatch(/\.stone\.has-sprite:focus-visible \.body \{ stroke: var\(--ecto\)/);
    expect(css).toMatch(/\.stone\.haunted \.sprite \{ filter: drop-shadow/);
    expect(css).not.toMatch(/infinite[^;]*\n?[^}]*\.stone/);
    expect(css).not.toMatch(/\.stone[^{]*\{[^}]*animation:[^}]*infinite/);
  });
  it('the crack flash is a red drop-shadow pulse on haunted cracked stones', () => {
    expect(css).toMatch(/\.stone\.haunted\.cracked \.sprite \{ animation: crack-flash/);
    expect(css).toMatch(/@keyframes crack-flash \{[^\n]*rgba\(255, 70, 50/);
  });
});

describe('artwork wiring', () => {
  it('every artwork file exists and are referenced through the base path, never an external URL', () => {
    for (const f of ['hero.webp', 'hero-800.webp', 'ghost.svg', 'horizon.webp', 'stone-round.webp', 'stone-gothic.webp', 'stone-cross.webp', 'stone-scroll.webp', 'stone-cracked.webp']) expect(existsSync(new URL(`../public/art/${f}`, import.meta.url))).toBe(true);
    expect(artUrl('stone-round.webp')).toMatch(/art\/stone-round\.webp$/);
    for (const text of [css, html, view]) expect(text).not.toMatch(/https?:\/\/[^"')\s]*\.webp/);
  });
  it('hero is a decorative picture with explicit size, high priority, a 800 px variant and preload', () => {
    expect(html).toMatch(/<img src="\/art\/hero\.webp" alt="" width="1344" height="606" fetchpriority="high"/);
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
