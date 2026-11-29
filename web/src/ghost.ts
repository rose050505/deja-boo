import raw from '../public/art/ghost.svg?raw';

/** The ghost's life: behind the stone, rising, saying BOO, standing and floating. */
export type GhostPhase = 'hidden' | 'rise' | 'boo' | 'idle';
export type GhostSize = 'big' | 'small';
/** Level colouring: blood red only for a block, a softer ecto look for a warn. */
export type GhostLevel = 'block' | 'warn' | null;

export const RISE_MS = 700;
export const BOO_MS = 1200;
export const BLINK_MS = 120;
export const BOO_TEXT = 'BOO!';

/** Names of the parts in ghost.svg; each id becomes the class `g-<name>`. */
export const GHOST_PARTS = ['float', 'glow', 'arm-l', 'arm-r', 'body', 'brows', 'brows-calm', 'eyes', 'cheeks', 'mouth', 'mouth-calm', 'code', 'deleted', 'strike'] as const;

export interface GhostState { phase: GhostPhase; level: GhostLevel; size: GhostSize; reduced: boolean }

/**
 * Class names for a ghost. Invariant: `g-block`/`lv-block` only for a block; under reduced motion the ghost is never `g-hidden` or `g-rise` and always `g-still`; a small ghost is only ever idle.
 */
export function ghostClasses(s: GhostState): string[] {
  let phase = s.phase;
  if (s.reduced && (phase === 'hidden' || phase === 'rise')) phase = 'idle';
  if (s.size === 'small') phase = 'idle';
  return ['ghost-anim', `g-${s.size}`, `g-${phase}`, ...(s.level === null || s.size === 'small' ? [] : [`lv-${s.level}`]), ...(s.reduced ? ['g-still'] : [])];
}

/** The speech bubble drawn beside the head, in the ghost's own units. Real text, Cinzel. */
const BUBBLE = `<g class="g-bubble"><path d="M70 -16 H110 a6 6 0 0 1 6 6 V2 a6 6 0 0 1 -6 6 H80 L70 18 L72 8 H70 a6 6 0 0 1 -6 -6 V-10 a6 6 0 0 1 6 -6 Z" fill="#e8e2d0"/><text x="90" y="1" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="900" font-size="14" letter-spacing="1" fill="#0b1020">${BOO_TEXT}</text></g>`;

/**
 * The inline SVG of one ghost. Invariant: every gradient/filter id carries `uid`, so two ghosts on one page never share an id; no id of a part is left (they are classes); the BOO text is real text and only present when asked for.
 */
export function ghostMarkup(uid: string, withBubble: boolean): string {
  const parts = new Set<string>(GHOST_PARTS);
  let svg = raw.replace(/<!--[\s\S]*?-->/g, '').trim()
    .replace(/dbg-(body|glow)/g, `dbg-$1-${uid}`)
    .replace(/ id="([a-z-]+)"/g, (m, id: string) => (parts.has(id) ? ` class="g-${id}"` : m));
  if (withBubble) svg = svg.replace('</svg>', `${BUBBLE}</svg>`);
  return svg;
}

let counter = 0;

export interface GhostOptions {
  size: GhostSize;
  level: GhostLevel;
  /** Evaluated when it matters, so a changed system setting is honoured. */
  reduced: () => boolean;
  /** Where to draw the root svg when it sits inside another svg. */
  place?: { x: number; y: number; width: number; height: number };
  /** Wait before the rise (ms). Default 0. */
  delay?: number;
  /** Rise and BOO on their own. Default true; false stands idle at once. */
  intro?: boolean;
  /** Called when the BOO bubble appears. */
  onBoo?: () => void;
}

export interface GhostHandle {
  svg: SVGSVGElement;
  /** Say BOO again. */
  boo(): void;
  /** Move the eyes by (x, y) ghost units. */
  look(x: number, y: number): void;
  dispose(): void;
}

let observer: IntersectionObserver | null = null;
/** One shared observer pauses every ghost that is off screen (animations are paused by CSS through `g-off`). */
function watchVisibility(el: Element): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => undefined;
  observer ??= new IntersectionObserver(entries => {
    for (const e of entries) e.target.classList.toggle('g-off', !e.isIntersecting);
  }, { rootMargin: '80px' });
  observer.observe(el);
  return () => observer?.unobserve(el);
}

/**
 * Build one ghost inside `wrap` (an HTML element or an svg `g`) and run its life.
 * The markup is the committed art file, never user text, so it is parsed as markup; nothing here reads page data.
 */
export function mountGhost(wrap: Element, o: GhostOptions): GhostHandle {
  const uid = `gh${++counter}`;
  const tpl = document.createElement('template');
  tpl.innerHTML = ghostMarkup(uid, o.size === 'big');
  const svg = tpl.content.firstElementChild as SVGSVGElement;
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  if (o.place) for (const [k, v] of Object.entries(o.place)) svg.setAttribute(k, String(v));
  wrap.append(svg);

  let phase: GhostPhase = 'idle';
  let applied: string[] = [];
  const timers = new Set<number>();
  let stopWatching: () => void = () => undefined;
  let gone = false;

  const apply = (): void => {
    wrap.classList.remove(...applied);
    applied = ghostClasses({ phase, level: o.level, size: o.size, reduced: o.reduced() });
    wrap.classList.add(...applied);
  };
  const set = (p: GhostPhase): void => { phase = p; apply(); };
  const dispose = (): void => {
    gone = true;
    for (const t of timers) clearTimeout(t);
    timers.clear();
    stopWatching();
  };
  const at = (ms: number, fn: () => void): void => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      if (gone) return;
      if (!wrap.isConnected) { dispose(); return; }
      fn();
    }, ms);
    timers.add(id);
  };

  const sayBoo = (): void => {
    set('boo');
    o.onBoo?.();
    at(BOO_MS, () => set('idle'));
  };

  // Blink: eyes squash for 120 ms at random 3 to 7 s intervals, only while on screen and not in motion-free mode.
  const blinkLoop = (): void => {
    at(3000 + Math.random() * 4000, () => {
      if (!o.reduced() && !wrap.classList.contains('g-off') && phase !== 'hidden' && phase !== 'rise') {
        wrap.classList.add('g-blink');
        at(BLINK_MS, () => wrap.classList.remove('g-blink'));
      }
      blinkLoop();
    });
  };

  stopWatching = watchVisibility(wrap);
  if (o.size === 'big' && o.intro !== false && !o.reduced()) {
    set('hidden');
    at(o.delay ?? 0, () => {
      set('rise');
      at(RISE_MS, sayBoo);
    });
  } else {
    set('idle');
  }
  if (o.size === 'big') blinkLoop();

  return {
    svg,
    boo() {
      if (gone || phase === 'hidden' || phase === 'rise' || o.size === 'small') return;
      if (phase === 'boo') return;
      sayBoo();
    },
    look(x, y) {
      svg.style.setProperty('--px', `${x.toFixed(2)}px`);
      svg.style.setProperty('--py', `${y.toFixed(2)}px`);
    },
    dispose,
  };
}
