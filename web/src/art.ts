import { ghostOpacity } from './summon.ts';
import type { Extent } from './first-screen.ts';

/** URL of a committed artwork file under `web/public/art/`, honouring the Pages base path (like the Cinzel font). */
export const artUrl = (file: string): string => `${import.meta.env.BASE_URL}art/${file}`;

/** `ghost.webp` is 373x400 (cute mascot); the big ghost is drawn 120 px tall, same aspect. */
export const BIG_GHOST_H = 120;
export const BIG_GHOST_W = Math.round((BIG_GHOST_H * 373) / 400);
/** How far the ghost's bottom reaches below the stone's top edge, so it rises out of the stone. */
export const BIG_GHOST_SINK = 20;
/** Height of the big ghost above the stone's top edge. */
export const BIG_GHOST_RISE = BIG_GHOST_H - BIG_GHOST_SINK;
/** Gap between the ghost and the big percentage, and the width reserved for "100%" at 22px bold. */
export const PCT_GAP = 8;
export const PCT_W = 60;
/** The big percentage baseline, relative to the stone's top edge. */
export const PCT_BASELINE = -40;
/** The small ghost (every hit after the first): same picture, about 34x36 px, standing on the stone top. */
export const SMALL_GHOST_W = 34;
export const SMALL_GHOST_H = 36;
export const SMALL_GHOST_SINK = 6;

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
  href: string;
  /** Image box relative to the stone's top-centre (the group origin). */
  x: number; y: number; width: number; height: number;
  opacity: number;
  pct: string; pctX: number; pctY: number;
}

/** The big ghost's picture and percentage, relative to the stone's top-centre. Invariant: opacity = ghostOpacity(similarity); the image bottom lies BIG_GHOST_SINK below the stone's top edge. */
export function bigGhostSpec(similarity: number): GhostSpec {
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

/** The small ghost's picture and percentage, relative to the stone's top-centre. Invariant: opacity = ghostOpacity(similarity); the image bottom lies SMALL_GHOST_SINK below the stone's top edge; the percentage is right of the image. */
export function smallGhostSpec(similarity: number): GhostSpec {
  return {
    href: artUrl('ghost.webp'),
    x: -SMALL_GHOST_W / 2, y: SMALL_GHOST_SINK - SMALL_GHOST_H, width: SMALL_GHOST_W, height: SMALL_GHOST_H,
    opacity: ghostOpacity(similarity),
    pct: `${Math.round(similarity * 100)}%`, pctX: SMALL_GHOST_W / 2 + 4, pctY: -14,
  };
}
