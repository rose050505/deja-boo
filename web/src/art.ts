import { ghostOpacity } from './summon.ts';
import type { Extent } from './first-screen.ts';

/** URL of a committed artwork file under `web/public/art/`, honouring the Pages base path (like the Cinzel font). */
export const artUrl = (file: string): string => `${import.meta.env.BASE_URL}art/${file}`;

/** `ghost.webp` is 257x480; the big ghost is drawn 140 px tall, same aspect. */
export const BIG_GHOST_H = 140;
export const BIG_GHOST_W = Math.round((BIG_GHOST_H * 257) / 480);
/** How far the faded tail reaches below the stone's top edge, so the ghost rises out of the stone. */
export const BIG_GHOST_SINK = 24;
/** Height of the big ghost above the stone's top edge. */
export const BIG_GHOST_RISE = BIG_GHOST_H - BIG_GHOST_SINK;
/** Gap between the ghost and the big percentage, and the width reserved for "100%" at 22px bold. */
export const PCT_GAP = 8;
export const PCT_W = 60;
/** The percentage baseline sits at the same fraction of the ghost's height as it did beside the old 3.5x glyph. */
export const PCT_BASELINE = -40;

/** Stones narrower than this stay flat: the texture overlay is only added where it can be seen (keeps the node count down). */
export const TEXTURE_MIN_W = 28;
/** True when a stone of width `w` gets the granite overlay. Invariant: monotone in `w`. */
export const hasTexture = (w: number): boolean => w >= TEXTURE_MIN_W;

export interface BigGhostSpec {
  href: string;
  /** Image box relative to the stone's top-centre (the group origin). */
  x: number; y: number; width: number; height: number;
  opacity: number;
  pct: string; pctX: number; pctY: number;
}

/** The big ghost's picture and percentage, relative to the stone's top-centre. Invariant: opacity = ghostOpacity(similarity); the image bottom lies BIG_GHOST_SINK below the stone's top edge. */
export function bigGhostSpec(similarity: number): BigGhostSpec {
  return {
    href: artUrl('ghost.webp'),
    x: -BIG_GHOST_W / 2, y: BIG_GHOST_SINK - BIG_GHOST_H, width: BIG_GHOST_W, height: BIG_GHOST_H,
    opacity: ghostOpacity(similarity),
    pct: `${Math.round(similarity * 100)}%`, pctX: BIG_GHOST_W / 2 + PCT_GAP, pctY: PCT_BASELINE,
  };
}

/** Scroll-content extent (before the sky padding) of the stone, the whole big ghost and its percentage. Invariant: contains the stone box, the image box and the percentage. */
export function bigGhostExtent(box: { x: number; y: number; w: number; h: number }): Extent {
  const cx = box.x + box.w / 2;
  return {
    left: Math.min(cx - BIG_GHOST_W / 2, box.x),
    right: Math.max(cx + BIG_GHOST_W / 2 + PCT_GAP + PCT_W, box.x + box.w),
    top: box.y - BIG_GHOST_RISE,
    bottom: box.y + box.h,
  };
}
