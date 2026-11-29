import type { Thresholds } from '../../src/core/types.ts';
import type { SiteStats } from './data.ts';
import { headlineNumbers } from './first-screen.ts';

/** Duration of the summon cast (ms). The result waits at most this long. */
export const CAST_MS = 600;
/** Count-up duration (ms). */
export const COUNT_MS = 1200;
/** Stagger between siblings revealed together (ms). */
export const STAGGER_MS = 60;
/** Parallax factor of the hero picture against the scroll. */
export const PARALLAX = 0.15;

/** Delay before the result appears. Invariant: 0 under reduced motion, otherwise CAST_MS; never above CAST_MS. */
export const castDelay = (reduced: boolean): number => (reduced ? 0 : CAST_MS);

/** Reveal delay of the i-th sibling. Invariant: 60 ms steps, 0 for the first, never negative. */
export const staggerDelay = (i: number): number => Math.max(0, Math.floor(i)) * STAGGER_MS;

/** Value shown `progress` (0..1) into a count-up to `to`, ease-out. Invariant: 0 at 0, exactly `to` at 1 and beyond, monotone, an integer in [0, to]. */
export function countValue(to: number, progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  return Math.min(to, Math.round(to * (1 - (1 - p) ** 3)));
}

/** The three hero numbers as the count-up animates them. Invariant: each equals what `headlineNumbers` gives for the same stats (null stays null: that card counts `stats.revivals`). */
export function countTargets(stats: SiteStats): { commits: number; comebacks: number; viaRevert: number } {
  const n = headlineNumbers(stats);
  return { commits: n.commits, comebacks: n.comebacks ?? stats.revivals, viaRevert: n.viaRevert ?? stats.revivalsViaRevert };
}

/** Vertical shift of the hero picture for a scroll offset. Invariant: 0 at the top, never negative, 0.15 x scroll, capped at `limit` px. */
export const parallaxOffset = (scrollY: number, limit: number): number => Math.min(Math.max(0, limit), Math.max(0, scrollY) * PARALLAX);

export interface Rect { x: number; y: number; w: number; h: number }

/** `object-position` as fractions, from the computed "100% 30%" form. Invariant: always two numbers in [0, 1]; unknown text gives centre. */
export function parseObjectPosition(text: string): [number, number] {
  const parts = text.trim().split(/\s+/).map(p => (p.endsWith('%') ? Number.parseFloat(p) / 100 : Number.NaN));
  const f = (v: number | undefined): number => (v === undefined || Number.isNaN(v) ? 0.5 : Math.min(1, Math.max(0, v)));
  return [f(parts[0]), f(parts[1])];
}

/**
 * Where an image of iw x ih lands in a w x h box under `object-fit: cover` and `object-position: px py`: the same math the browser does.
 * Invariant: the result covers the box (x <= 0, y <= 0, x + w >= w, y + h >= h), keeps the aspect ratio, and px = 0 or 1 touches the left or right edge.
 */
export function coverBox(w: number, h: number, iw: number, ih: number, px: number, py: number): Rect {
  const scale = Math.max(w / iw, h / ih);
  return { x: (w - iw * scale) * px, y: (h - ih * scale) * py, w: iw * scale, h: ih * scale };
}

/** Eye offset (px, in ghost units) for a pointer `dx, dy` away from the ghost. Invariant: never longer than `max`, zero for zero distance, same direction as the pointer. */
export function pupilOffset(dx: number, dy: number, max = 2): { x: number; y: number } {
  const d = Math.hypot(dx, dy);
  if (d === 0) return { x: 0, y: 0 };
  const len = max * Math.tanh(d / 160);
  return { x: (dx / d) * len, y: (dy / d) * len };
}

export interface Puff { dx: number; dy: number; r: number; delay: number; dur: number; tone: 'ecto' | 'bone' }

/**
 * Smoke puffs that come with the ghost: `n` soft circles. Invariant: deterministic; 5 to 8 of them; all rise (dy < 0); the first is the faint wisp at delay 0 (while the ghost is still hidden), the rest start inside the smoke phase and all end before 2.2 s; both tones appear.
 */
export function smokePuffs(n = 7): Puff[] {
  const count = Math.min(8, Math.max(5, Math.round(n)));
  return Array.from({ length: count }, (_, i) => {
    const side = i === 0 ? 0 : (i % 2 ? 1 : -1) * (6 + ((i * 5) % 14));
    return {
      dx: side, dy: -(i === 0 ? 46 : 36 + ((i * 11) % 5) * 12), r: i === 0 ? 5 : 6 + ((i * 3) % 4) * 2,
      delay: i === 0 ? 0 : 300 + (i - 1) * 130, dur: i === 0 ? 1100 : 900, tone: i % 2 ? 'bone' : 'ecto',
    };
  });
}

export interface MeterModel {
  /** Whole percent of the fill. */
  pct: number;
  warnPct: number;
  blockPct: number;
  /** Fill colour: blood only for a BLOCK result, else ecto. */
  fill: 'block' | 'warn';
  /** The text equivalent of the bar. */
  text: string;
}

/**
 * Model of the similarity bar. Invariant: the markers are the config thresholds x 100, never other numbers; the fill is `block` exactly when the result level is block.
 */
export function meterModel(similarity: number, thresholds: Thresholds, level: 'block' | 'warn'): MeterModel {
  const pct = Math.round(Math.min(1, Math.max(0, similarity)) * 100);
  const warnPct = Math.round(thresholds.warn * 100);
  const blockPct = Math.round(thresholds.block * 100);
  return { pct, warnPct, blockPct, fill: level === 'block' ? 'block' : 'warn', text: `${pct}% similar; block threshold ${blockPct}%, warn threshold ${warnPct}%` };
}
