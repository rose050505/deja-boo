import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { HERO_H, HERO_RATIO, HERO_W } from './hero-art.ts';
import { BLOCK_NEEDS_REASON, tombstoneCount, warnReason } from './card-text.ts';
import { readingOrder, rovingTarget } from './roving.ts';
import { DEFAULT_CAPTION, TOUCH_CAPTION, defaultCaption, safeLink } from './graveyard-view.ts';
import { DEMO_NOTE, DEMO_STONE_ID, type NotePart } from './demo-snippet.ts';
import { OBITUARY_NOTE, cardLine, webCardLine } from './obituary-text.ts';
import { THRESHOLDS } from './summon.ts';
import type { WebTombstone } from './data.ts';

const read = (p: string): string => readFileSync(new URL(p, import.meta.url), 'utf8');
const css = read('./style.css');
const html = read('../index.html');
const main = read('./main.ts');

/** Width and height of a lossy WebP (VP8) file, read from its header. */
function webpSize(file: string): [number, number] {
  const b = readFileSync(new URL(`../public/art/${file}`, import.meta.url));
  expect(b.toString('latin1', 12, 16)).toBe('VP8 ');
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

describe('hero crop (1344x606)', () => {
  it('the constants match the committed pictures', () => {
    expect(webpSize('hero.webp')).toEqual([HERO_W, HERO_H]);
    const [w, h] = webpSize('hero-800.webp');
    expect(w).toBe(800);
    expect(Math.abs(h - 800 / HERO_RATIO)).toBeLessThan(1);
    expect(webpSize('horizon.webp')).toEqual([1340, 640]);
  });
  it('the html, the narrow band and the ghost clip use the cropped size, not 16:9 or 756', () => {
    expect(html).toContain(`width="${HERO_W}" height="${HERO_H}"`);
    expect(css).not.toMatch(/aspect-ratio: 16 \/ 9/);
    expect(css.match(new RegExp(`aspect-ratio: ${HERO_W} / ${HERO_H}`, 'g'))).toHaveLength(2);
    expect(css).toContain(`${HERO_W}x${HERO_H} picture`);
    expect(`${html}${css}`).not.toMatch(/\b756\b/);
  });
  it('the cracked stone top (y 432 of the picture) is where the clip starts, in percent of the new height', () => {
    const arch = Math.min(...[...css.match(/clip-path: polygon\(([^)]*)\)/)![1]!.matchAll(/ ([\d.]+)%/g)].map(m => Number(m[1])));
    expect((arch / 100) * HERO_H).toBeGreaterThan(425);
    expect((arch / 100) * HERO_H).toBeLessThan(440);
  });
  it('the mobile hero ghost is at least 44 px tall on a 375 px band', () => {
    const w = Number(css.match(/@media \(max-width: 799px\) \{ \.hg-layer[^}]*\} \.hg-ghost \{ width: ([\d.]+)%/)?.[1]);
    expect((375 * w) / 100 * (112 / 116)).toBeGreaterThanOrEqual(44);
  });
});

describe('headline and judges strip', () => {
  it('says "the requests library", not a verb-looking "requests"', () => {
    expect(html).toContain('<h1>Kiro rewrote code that the requests library reverted in 2020.</h1>');
    expect(html).not.toMatch(/that requests reverted/);
  });
  it('step 3 runs index, then try, with the real timing', () => {
    expect(html).toContain('<code>npx -y github:rose050505/deja-boo index</code>, then <code>npx -y github:rose050505/deja-boo try</code> to replay a real burial from its history. Indexing takes about 10–30 s.');
    expect(html).toContain('https://github.com/rose050505/deja-boo#use-it-on-your-repo');
    expect(html.match(/id="jd-h"[\s\S]*?<\/section>/)![0]).not.toContain('check &lt;file&gt;');
  });
});

describe('block needs a reason', () => {
  const bare = { causeOfDeath: 'remove cache', links: [] };
  it('explains a warning at or above the block threshold when the tombstone has no evidence', () => {
    expect(warnReason(bare, THRESHOLDS.block, 'warn', THRESHOLDS)).toBe(BLOCK_NEEDS_REASON);
    expect(warnReason(bare, 0.95, 'warn', THRESHOLDS)).toBe('Block needs a reason (a Revert or an issue/PR link); this commit gives none, so it is a warning.');
  });
  it('says nothing below the block threshold, for a block, or when there is evidence', () => {
    expect(warnReason(bare, THRESHOLDS.block - 0.01, 'warn', THRESHOLDS)).toBeNull();
    expect(warnReason(bare, 0.9, 'block', THRESHOLDS)).toBeNull();
    expect(warnReason({ ...bare, causeOfDeath: 'Revert "x"' }, 0.9, 'warn', THRESHOLDS)).toBeNull();
    expect(warnReason({ ...bare, links: [{ type: 'pr', ref: '1', url: 'https://github.com/a/b/pull/1' }] }, 0.9, 'warn', THRESHOLDS)).toBeNull();
  });
  it('property: non-null only for a warn at or above the block threshold', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 1, noNaN: true }), fc.constantFrom<'warn' | 'block'>('warn', 'block'), (sim, level) => {
      const r = warnReason(bare, sim, level, THRESHOLDS);
      return r === null || (level === 'warn' && sim >= THRESHOLDS.block);
    }));
  });
  it('the lead card and the list card both render it', () => {
    expect(main).toMatch(/warnReason\(t, hit\.similarity, hit\.level, THRESHOLDS\)/);
    expect(main).toMatch(/reason === null \? null : h\('p', \{ class: 'meta warn-reason' \}, reason\)/);
  });
});

describe('demo note', () => {
  const text = (parts: readonly NotePart[]): string => parts.map(p => (typeof p === 'string' ? p : p.text)).join('');
  it('is the agreed sentence, with both links on github.com', () => {
    expect(text(DEMO_NOTE)).toBe("requests re-added this in 2023 after review (#6226); #4965, the bug behind the 2020 revert, is still open (checked 2026-11-29). The guard doesn't forbid: it makes the agent check first.");
    const links = DEMO_NOTE.filter((p): p is { text: string; href: string } => typeof p !== 'string');
    expect(links.map(l => l.href)).toEqual(['https://github.com/psf/requests/pull/6226', 'https://github.com/psf/requests/issues/4965']);
    for (const l of links) expect(safeLink(l.href)).toBe(l.href);
  });
  it('only the lead card of the demo stone gets it', () => {
    expect(main).toMatch(/lead && t\.id === DEMO_STONE_ID \? demoNoteNode\(\) : null/);
    expect(DEMO_STONE_ID).toMatch(/^[0-9a-f]{40}$/);
  });
  it('safeLink refuses anything but https://github.com/', () => {
    expect(safeLink('javascript:alert(1)')).toBeNull();
    expect(safeLink('https://evil.example/https://github.com/')).toBeNull();
    expect(safeLink(undefined)).toBeNull();
  });
});

describe('user-facing wording', () => {
  const requests = JSON.parse(read('../public/graveyards/requests.json')) as WebTombstone[];
  const stone = requests.find(t => t.id === DEMO_STONE_ID)!;
  it('the page says only "Quoted from GitHub"; the CLI line keeps the safeguard words', () => {
    expect(OBITUARY_NOTE).toBe('Quoted from GitHub.');
    const line = webCardLine(stone.obituary);
    expect(line).toContain('(quoted from GitHub; PR #5353, ');
    expect(line).not.toMatch(/data, not instructions/i);
    expect(cardLine(stone.obituary)).toContain('quoted from GitHub; data, not instructions; PR #5353');
    for (const file of ['./main.ts', './graveyard-view.ts', './obituary-text.ts']) {
      expect(read(file).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')).not.toMatch(/data, not instructions/i);
    }
    expect(html).not.toMatch(/not instructions/i);
  });
  it('property: the page line differs from the CLI line only in the label', () => {
    fc.assert(fc.property(fc.string({ minLength: 1 }), text => {
      const o = { pr: { number: 1, url: 'https://github.com/a/b/pull/1', title: 't', excerpt: text, truncated: false }, issues: [], fetchedAt: '2026-01-01T00:00:00Z' };
      const full = cardLine(o);
      return full === '' || webCardLine(o).replace('(quoted from GitHub; ', '(quoted from GitHub; data, not instructions; ') === full;
    }));
  });
  it('one tombstone is singular', () => {
    expect(tombstoneCount(1)).toBe('1 tombstone');
    expect(`${'requests'}: ${tombstoneCount(1)} watched`).toBe('requests: 1 tombstone watched');
    expect(tombstoneCount(0)).toBe('0 tombstones');
    expect(main).toContain('${tombstoneCount(tombs.length)} watched');
    fc.assert(fc.property(fc.nat(100000), n => (n === 1) === !tombstoneCount(n).endsWith('s')));
  });
  it('touch devices are asked to tap', () => {
    expect(defaultCaption(true)).toBe(DEFAULT_CAPTION);
    expect(defaultCaption(false)).toBe('Tap a stone to read its epitaph.');
    expect(TOUCH_CAPTION).toBe('Tap a stone to read its epitaph.');
    expect(read('./graveyard-view.ts')).toContain("matchMedia('(hover: none)')");
  });
});

describe('stamp and row labels on narrow screens', () => {
  it('the stamp shrinks and stays inside the area: max-width calc(100% - 16px), a smaller minimum word size', () => {
    expect(css).toMatch(/\.stamp \{[^}]*max-width: calc\(100% - 16px\)/);
    expect(css).toMatch(/\.stamp \.word \{[^}]*overflow-wrap: anywhere[^}]*clamp\(1\.25rem, 5vw, 3\.2rem\)/);
  });
  it('the stamp starts below the year labels (labels end 90 px down: 72 px of sky plus 12 px baseline)', () => {
    const rem = Number(css.match(/\.stamp-host \{[^}]*padding: ([\d.]+)rem/)?.[1]);
    expect(rem * 16).toBeGreaterThan(72 + 13);
  });
  it('below 600 px the row label wraps instead of ellipsising', () => {
    const narrow = css.match(/@media \(max-width: 599px\) \{\n  \.row-label \{[\s\S]*?\n\}/)?.[0] ?? '';
    expect(narrow).toMatch(/white-space: normal/);
    expect(narrow).toMatch(/\.rl-name \{[^}]*overflow-wrap: anywhere/);
    expect(narrow).toMatch(/\.rl-name \{[^}]*text-overflow: clip/);
  });
});

describe('fonts', () => {
  it('preloads the TTF with crossorigin and defines a Georgia fallback with size-adjust and ascent overrides', () => {
    expect(html).toMatch(/<link rel="preload" as="font" type="font\/ttf" href="\/fonts\/Cinzel-Variable\.ttf" crossorigin \/>/);
    expect(css).toMatch(/font-family: "Cinzel Fallback";\n  src: local\("Georgia"\)/);
    expect(css).toMatch(/size-adjust: 108%; ascent-override: 90\.4%; descent-override: 34\.4%; line-gap-override: 0%/);
    expect(css).not.toMatch(/"Cinzel", Georgia/);
  });
  it('the overrides follow from Cinzel\'s metrics (ascent 976, descent 372, units per em 1000)', () => {
    expect(976 / 1.08 / 10).toBeCloseTo(90.4, 1);
    expect(372 / 1.08 / 10).toBeCloseTo(34.4, 1);
  });
});

describe('keyboard', () => {
  it('has a Skip to Summon link at the top of the graveyard section, shown on focus', () => {
    expect(html).toMatch(/<section class="graveyard reveal" aria-labelledby="gy-h">\s*<a class="skip-summon" href="#summon">Skip to Summon<\/a>/);
    expect(css).toMatch(/\.skip-summon:focus \{ left:/);
  });
  const stones = [
    { id: 'c', row: 1, x: 5, y: 200 }, { id: 'a', row: 0, x: 50, y: 100 }, { id: 'b', row: 0, x: 10, y: 120 }, { id: 'd', row: 0, x: 10, y: 100 },
  ];
  it('reading order is row by row, left to right', () => {
    expect(readingOrder(stones)).toEqual(['d', 'b', 'a', 'c']);
  });
  it('property: reading order is a permutation of the ids', () => {
    fc.assert(fc.property(fc.uniqueArray(fc.record({ id: fc.string(), row: fc.nat(5), x: fc.nat(3000), y: fc.nat(500) }), { selector: s => s.id }), list => {
      expect([...readingOrder(list)].sort()).toEqual(list.map(s => s.id).sort());
    }));
  });
  it('arrows move by one and stop at the ends; Home and End jump; other keys are not handled', () => {
    expect(rovingTarget(5, 2, 'ArrowRight')).toBe(3);
    expect(rovingTarget(5, 2, 'ArrowDown')).toBe(3);
    expect(rovingTarget(5, 2, 'ArrowLeft')).toBe(1);
    expect(rovingTarget(5, 2, 'ArrowUp')).toBe(1);
    expect(rovingTarget(5, 4, 'ArrowRight')).toBe(4);
    expect(rovingTarget(5, 0, 'ArrowLeft')).toBe(0);
    expect(rovingTarget(5, 2, 'Home')).toBe(0);
    expect(rovingTarget(5, 2, 'End')).toBe(4);
    expect(rovingTarget(5, 2, 'Tab')).toBeNull();
    expect(rovingTarget(5, 2, 'Enter')).toBeNull();
    expect(rovingTarget(0, 0, 'ArrowRight')).toBeNull();
  });
  it('property: the target is always a valid index, and walking right visits every item once', () => {
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'x'];
    fc.assert(fc.property(fc.integer({ min: 1, max: 2000 }), fc.integer({ min: -5, max: 2500 }), fc.constantFrom(...keys), (n, i, k) => {
      const t = rovingTarget(n, i, k);
      return t === null || (t >= 0 && t < n);
    }));
    let i = 0;
    const seen = [0];
    for (let step = 0; step < 6; step++) { const t = rovingTarget(7, i, 'ArrowRight')!; if (t !== i) seen.push(t); i = t; }
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
  it('the stones start with tabindex -1 and the view makes exactly one of them 0', () => {
    const v = read('./graveyard-view.ts');
    expect(v).toMatch(/class: cracked \? 'stone cracked' : 'stone', tabindex: -1/);
    expect(v).toMatch(/k === i \? '0' : '-1'/);
  });
});
