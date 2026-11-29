import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { readFileSync, existsSync } from 'node:fs';
import { BIG_GHOST_H, BIG_GHOST_RISE, BIG_GHOST_SINK, BIG_GHOST_W, CRACKED_STONE, PCT_GAP, PCT_W, PLAIN_STONES, SMALL_GHOST_H, SMALL_GHOST_SINK, SMALL_GHOST_W, artUrl, bigGhostExtent, bigGhostSpec, smallGhostSpec, stoneSprite } from './art.ts';
import { ghostOpacity } from './summon.ts';
import { GHOST_RISE, layoutStones } from './layout.ts';
import { centerInView } from './first-screen.ts';

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), 'utf8');
const css = read('./style.css');
const html = read('../index.html');
const view = read('./graveyard-view.ts');
const sim = fc.double({ min: 0, max: 1, noNaN: true });

describe('big ghost picture', () => {
  it('is 120 px tall with the ghost.webp aspect ratio (373x400), 112 px wide', () => {
    expect(BIG_GHOST_H).toBe(120);
    expect(BIG_GHOST_W).toBe(112);
    expect(Math.abs(BIG_GHOST_W / BIG_GHOST_H - 373 / 400)).toBeLessThan(0.005);
    expect(BIG_GHOST_SINK).toBe(20);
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
  it('small ghosts are the same picture at about 34x36 px, opacity = ghostOpacity(similarity), percentage right of the image', () => {
    expect([SMALL_GHOST_W, SMALL_GHOST_H]).toEqual([34, 36]);
    fc.assert(fc.property(sim, p => {
      const g = smallGhostSpec(p);
      expect(g.opacity).toBe(ghostOpacity(p));
      expect(g.href.endsWith('art/ghost.webp')).toBe(true);
      expect([g.width, g.height]).toEqual([SMALL_GHOST_W, SMALL_GHOST_H]);
      expect(g.y + g.height).toBe(SMALL_GHOST_SINK);
      expect(g.pctX).toBeGreaterThan(g.x + g.width);
      expect(g.pct).toBe(`${Math.round(p * 100)}%`);
    }));
  });
  it('the view draws every ghost as an <image> from the spec; the glyph is only a hidden fallback', () => {
    expect(view).toMatch(/big \? bigGhostSpec\(similarity\) : smallGhostSpec\(similarity\)/);
    expect(view).toMatch(/class: 'ghost-img', href: g\.href[\s\S]*opacity: g\.opacity/);
    expect(view).toMatch(/class: 'ghost-fallback'[\s\S]*GHOST_PATH/);
    expect(view).toContain("'pointer-events': 'none'");
    expect(view).toMatch(/ghostGlyph\(similarity, box, ghostScale\(index\+\+\)\)/);
    expect(css).toMatch(/\.ghost \.ghost-fallback \{ display: none; \}/);
    expect(css).toMatch(/\.ghost\.noimg \.ghost-fallback \{ display: inline; \}/);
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
  it('the extent is built from the 112x120 picture with 20 px sunk: 100 px above the stone, 112 + 8 + 60 px wide', () => {
    const e = bigGhostExtent({ x: 1000, y: 300, w: 40, h: 52 });
    expect(e.top).toBe(200);
    expect(e.bottom).toBe(352);
    expect(e.left).toBe(1020 - 56);
    expect(e.right).toBe(1020 + 56 + 8 + 60);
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
    for (const f of ['hero.webp', 'hero-800.webp', 'ghost.webp', 'horizon.webp', 'stone-round.webp', 'stone-gothic.webp', 'stone-cross.webp', 'stone-scroll.webp', 'stone-cracked.webp']) expect(existsSync(new URL(`../public/art/${f}`, import.meta.url))).toBe(true);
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
