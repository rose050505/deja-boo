import { ghostOpacity } from './summon.ts';
import type { Extent } from './first-screen.ts';

/** URL of a committed artwork file under `web/public/art/`, honouring the Pages base path (like the Cinzel font). */
export const artUrl = (file: string): string => `${import.meta.env.BASE_URL}art/${file}`;

/** ghost.svg: viewBox -8 0 116 112; the lowest edge of the page (the hem) is at y 98, the top of the page at y 10. */
export const GHOST_VB_W = 116;
export const GHOST_VB_H = 112;
export const GHOST_HEM_Y = 98;
export const GHOST_TOP_Y = 10;
/** The big ghost is drawn 120 px tall, same aspect as ghost.svg. */
export const BIG_GHOST_H = 120;
export const BIG_GHOST_W = Math.round((BIG_GHOST_H * GHOST_VB_W) / GHOST_VB_H);
/** Gap between the resting hem and the stone's top edge: the ghost floats just above the stone. */
export const BIG_GHOST_GAP = 2;
/** Height of the page's top above the stone's top edge, bob included (the bob lifts at most 3 px). */
export const BIG_GHOST_RISE = 100;
/**
 * The scare grows the big ghost to LUNGE_SCALE (1.6) from 50% / 60% of its box, a little up and toward the centre. Measured from the stone's top edge: the page top then lies about 162 px above it, the left edge about 115 px left of the centre.
 * BIG_GHOST_PEAK_RISE and BIG_GHOST_PEAK_LEFT leave a few px spare; centring uses them so the peak is never cut by the scroll area.
 */
export const BIG_GHOST_PEAK_RISE = 170;
export const BIG_GHOST_PEAK_LEFT = 120;
/** Gap between the big ghost and the big percentage, and the width reserved for "100%" at 22px bold. */
export const PCT_GAP = 8;
export const PCT_W = 60;
/**
 * How far the BOO bubble reaches sideways from the stone's centre at the 1.6x peak. Bubble edge 66 units from the ghost's centre (of 116) = 70.6 px, times 1.6 = 113 px, plus the 4% lunge shift (5 px) toward the left.
 * The bubble rides the same side as the percentage (see pctSide), so it is never cut when the percentage is not.
 */
export const BOO_REACH = 118;
/** The big percentage baseline, relative to the stone's top edge. */
export const PCT_BASELINE = -40;
/** The small ghost (every hit after the first): same drawing, about 34 px wide, floating over the stone top. */
export const SMALL_GHOST_W = 34;
export const SMALL_GHOST_H = Math.round((SMALL_GHOST_W * GHOST_VB_H) / GHOST_VB_W);
export const SMALL_GHOST_GAP = 2;

/** The four plain tombstone designs, in the order the hash picks from. */
export const PLAIN_STONES = ['stone-round.webp', 'stone-gothic.webp', 'stone-cross.webp', 'stone-scroll.webp'] as const;
export const CRACKED_STONE = 'stone-cracked.webp';

/** FNV-1a 32-bit hash of a string. */
function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/** Sprite file of a stone. Invariant: a pure function of (id, cracked): cracked stones always get `stone-cracked.webp`, every other stone one of the four plain designs, the same every time. */
export function stoneSprite(id: string, cracked: boolean): string {
  return cracked ? CRACKED_STONE : PLAIN_STONES[fnv1a(id) % PLAIN_STONES.length]!;
}

export interface GhostSpec {
  /** The ghost's svg box relative to the stone's top-centre (the group origin). */
  x: number; y: number; width: number; height: number;
  opacity: number;
  pct: string; pctX: number; pctY: number;
  /** SVG text-anchor of the percentage: `start` when it is right of the ghost, `end` when it is left of it. */
  pctAnchor: 'start' | 'end';
}

/** Which side of the big ghost the percentage and the BOO bubble are on. */
export type PctSide = 'right' | 'left';

/**
 * Side for the big percentage and the BOO bubble (the bubble reaches BOO_REACH, less than the percentage's reach, so it fits wherever the percentage does). Invariant: `right` whenever the whole picture (lunge peak on the left, ghost, percentage on the right) fits the visible width and the svg has room right of the stone;
 * otherwise `left` when the svg has room left of the stone; otherwise `right`.
 */
export function pctSide(stoneCx: number, svgWidth: number, visibleWidth: number): PctSide {
  const beside = BIG_GHOST_W / 2 + PCT_GAP + PCT_W;
  const rightFits = visibleWidth >= BIG_GHOST_PEAK_LEFT + beside && stoneCx + beside <= svgWidth;
  if (rightFits) return 'right';
  return stoneCx - beside >= 0 ? 'left' : 'right';
}

/** Top of the svg box so that the hem rests `gap` px above the stone's top edge. */
const boxTop = (height: number, gap: number): number => -(gap + (GHOST_HEM_Y * height) / GHOST_VB_H);

/** The big ghost's box and percentage, relative to the stone's top-centre. Invariant: opacity = ghostOpacity(similarity); the hem lies BIG_GHOST_GAP above the stone's top edge and the page top lies within BIG_GHOST_RISE; the percentage is right of the box. */
export function bigGhostSpec(similarity: number, side: PctSide = 'right'): GhostSpec {
  const left = side === 'left';
  return {
    x: -BIG_GHOST_W / 2, y: boxTop(BIG_GHOST_H, BIG_GHOST_GAP), width: BIG_GHOST_W, height: BIG_GHOST_H,
    opacity: ghostOpacity(similarity),
    pct: `${Math.round(similarity * 100)}%`, pctX: left ? -(BIG_GHOST_W / 2 + PCT_GAP) : BIG_GHOST_W / 2 + PCT_GAP, pctY: PCT_BASELINE, pctAnchor: left ? 'end' : 'start',
  };
}

/** Scroll-content extent (before the sky padding) of the stone, the whole big ghost at its 1.6x peak and its percentage. Invariant: contains the stone box, the ghost box above the stone, the peak of the lunge and the percentage and the BOO bubble on the given side. */
export function bigGhostExtent(box: { x: number; y: number; w: number; h: number }, side: PctSide = 'right'): Extent {
  const cx = box.x + box.w / 2;
  const beside = BIG_GHOST_W / 2 + PCT_GAP + PCT_W;
  return {
    left: Math.min(cx - (side === 'left' ? Math.max(BIG_GHOST_PEAK_LEFT, beside, BOO_REACH) : BIG_GHOST_PEAK_LEFT), box.x),
    right: Math.max(cx + (side === 'left' ? BIG_GHOST_W / 2 : Math.max(beside, BOO_REACH)), box.x + box.w),
    top: box.y - BIG_GHOST_PEAK_RISE,
    bottom: box.y + box.h,
  };
}

/** The small ghost's box and percentage, relative to the stone's top-centre. Invariant: opacity = ghostOpacity(similarity); the hem lies SMALL_GHOST_GAP above the stone's top edge; the percentage is right of the box. */
export function smallGhostSpec(similarity: number): GhostSpec {
  return {
    x: -SMALL_GHOST_W / 2, y: boxTop(SMALL_GHOST_H, SMALL_GHOST_GAP), width: SMALL_GHOST_W, height: SMALL_GHOST_H,
    opacity: ghostOpacity(similarity),
    pct: `${Math.round(similarity * 100)}%`, pctX: SMALL_GHOST_W / 2 + 4, pctY: -14, pctAnchor: 'start',
  };
}
