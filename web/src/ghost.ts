import raw from '../public/art/ghost.svg?raw';
import { smokePuffs } from './alive.ts';

/** The ghost's life: hidden behind the stone, slipping out as smoke, taking shape, the scare (lunge and BOO), settling, then idling. */
export type GhostPhase = 'hidden' | 'smoke' | 'form' | 'scare' | 'settle' | 'idle';
export type GhostSize = 'big' | 'small';
/** Level colouring: blood red only for a block, a softer ecto look for a warn. */
export type GhostLevel = 'block' | 'warn' | null;

/**
 * The entrance, in one place. Phase lengths in ms: hidden 0.3 s, smoke 1.1 s (to 1.4 s), form 0.25 s (to 1.65 s), scare 0.25 s (to 1.9 s), settle 0.6 s (to 2.5 s).
 * mountGhost copies these to CSS custom properties (`--t-*`) on the ghost, so the keyframes in style.css read the same numbers.
 */
export const ENTRANCE = { hidden: 300, smoke: 1100, form: 250, scare: 250, settle: 600 } as const;
/** A small ghost only fades in from smoke (steps 1 to 3 shortened), never scares. */
export const SMALL_SMOKE_MS = 600;
/** The frame shake at the moment of the scare. */
export const SHAKE_MS = 150;
/** How big the lunge grows (from the ghost's centre). Art extents and the centring in art.ts use the same number. */
export const LUNGE_SCALE = 1.6;
/** The BOO bubble is on screen from the scare to the end of the settle. From the start of the entrance that is at most this long. */
export const BOO_END_MS = ENTRANCE.hidden + ENTRANCE.smoke + ENTRANCE.form + ENTRANCE.scare + ENTRANCE.settle;
/** Smoke puffs are removed this long after the entrance starts. */
export const PUFF_LIFE_MS = 2200;
/** Under reduced motion a click holds the BOO pose this long (no movement). */
export const BOO_MS = 1200;

export type ScheduleKind = 'full' | 'replay' | 'small';
export interface Step { phase: GhostPhase; at: number }

/**
 * When each phase starts, in ms from the start of the sequence. Invariant: offsets never decrease and start at 0; `full` is hidden, smoke, form, scare, settle, idle in that order and ends at 2500 ms; `replay` is only scare, settle, idle; `small` never contains form, scare or settle.
 */
export function schedule(kind: ScheduleKind): Step[] {
  const E = ENTRANCE;
  if (kind === 'small') return [{ phase: 'smoke', at: 0 }, { phase: 'idle', at: SMALL_SMOKE_MS }];
  if (kind === 'replay') return [{ phase: 'scare', at: 0 }, { phase: 'settle', at: E.scare }, { phase: 'idle', at: E.scare + E.settle }];
  const smoke = E.hidden;
  const form = smoke + E.smoke;
  const scare = form + E.form;
  const settle = scare + E.scare;
  return [{ phase: 'hidden', at: 0 }, { phase: 'smoke', at: smoke }, { phase: 'form', at: form }, { phase: 'scare', at: scare }, { phase: 'settle', at: settle }, { phase: 'idle', at: settle + E.settle }];
}

/** Which sequence plays on mount. Invariant: none (idle at once) under reduced motion or `intro: false`; a small ghost gets `small`, never `full`. */
export function introPlan(size: GhostSize, reduced: boolean, intro: boolean): ScheduleKind | null {
  if (reduced || !intro) return null;
  return size === 'small' ? 'small' : 'full';
}

/** What a click does. Invariant: only an idle big ghost answers, and it replays `replay` (scare and settle), never the smoke. */
export function replayPlan(size: GhostSize, phase: GhostPhase): ScheduleKind | null {
  return size === 'big' && phase === 'idle' ? 'replay' : null;
}

/** Start every step of a schedule through `at`. Invariant: `enter` is called once per step, in schedule order. */
export function runSchedule(steps: readonly Step[], at: (ms: number, fn: () => void) => void, enter: (phase: GhostPhase) => void): void {
  for (const st of steps) at(st.at, () => enter(st.phase));
}
export const BLINK_MS = 120;
export const BOO_TEXT = 'BOO!';

/** Names of the parts in ghost.svg; each id becomes the class `g-<name>`. */
export const GHOST_PARTS = ['float', 'glow', 'arm-l', 'arm-r', 'body', 'brows', 'brows-calm', 'eyes', 'cheeks', 'mouth', 'mouth-calm', 'code', 'deleted', 'strike'] as const;

export interface GhostState { phase: GhostPhase; level: GhostLevel; size: GhostSize; reduced: boolean }

/**
 * Class names for a ghost. Invariant: `lv-block` only for a block; `g-boo` (the BOO pose) exactly in scare and settle; under reduced motion the ghost is only ever idle or in the still BOO pose and always `g-still`; a small ghost is only ever hidden, smoke or idle, never scare.
 */
export function ghostClasses(s: GhostState): string[] {
  let phase = s.phase;
  if (s.size === 'small' && phase !== 'hidden' && phase !== 'smoke') phase = 'idle';
  if (s.reduced && phase !== 'scare') phase = 'idle';
  return ['ghost-anim', `g-${s.size}`, `g-${phase}`, ...(phase === 'idle' ? [] : ['g-entering']), ...(phase === 'scare' || phase === 'settle' ? ['g-boo'] : []), ...(s.level === null || s.size === 'small' ? [] : [`lv-${s.level}`]), ...(s.reduced ? ['g-still'] : [])];
}

/** The speech bubble drawn beside the head, in the ghost's own units. Real text, Cinzel. The left one is the right one mirrored about the ghost's centre (x 50). */
const BUBBLE_PATH = {
  right: 'M70 -16 H110 a6 6 0 0 1 6 6 V2 a6 6 0 0 1 -6 6 H80 L70 18 L72 8 H70 a6 6 0 0 1 -6 -6 V-10 a6 6 0 0 1 6 -6 Z',
  left: 'M30 -16 H-10 a6 6 0 0 0 -6 6 V2 a6 6 0 0 0 6 6 H20 L30 18 L28 8 H30 a6 6 0 0 0 6 -6 V-10 a6 6 0 0 0 -6 -6 Z',
} as const;
export type BubbleSide = keyof typeof BUBBLE_PATH;
const bubble = (side: BubbleSide): string => `<g class="g-bubble${side === 'left' ? ' g-bubble-l' : ''}"><path d="${BUBBLE_PATH[side]}" fill="#e8e2d0"/><text x="${side === 'left' ? 10 : 90}" y="1" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="900" font-size="14" letter-spacing="1" fill="#0b1020">${BOO_TEXT}</text></g>`;

/**
 * The inline SVG of one ghost. Invariant: every gradient/filter id carries `uid`, so two ghosts on one page never share an id; no id of a part is left (they are classes); the BOO text is real text and only present when asked for, on the right of the head unless `left` is asked for.
 */
export function ghostMarkup(uid: string, withBubble: boolean | BubbleSide): string {
  const parts = new Set<string>(GHOST_PARTS);
  let svg = raw.replace(/<!--[\s\S]*?-->/g, '').trim()
    .replace(/dbg-(body|glow)/g, `dbg-$1-${uid}`)
    .replace(/ id="([a-z-]+)"/g, (m, id: string) => (parts.has(id) ? ` class="g-${id}"` : m));
  if (withBubble) svg = svg.replace('</svg>', `${bubble(withBubble === 'left' ? 'left' : 'right')}</svg>`);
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
  /** Wait before the entrance starts (ms). Default 0. */
  delay?: number;
  /** Play the entrance on their own. Default true; false stands idle at once. */
  intro?: boolean;
  /** Called at the moment of the scare (the BOO bubble pops). */
  onBoo?: () => void;
  /** Called on every phase change, e.g. to take off the clip that hides the ghost behind its stone. */
  onPhase?: (phase: GhostPhase) => void;
  /** The frame that gives a very short shake (SHAKE_MS) at the scare. */
  frame?: Element;
  /** Side of the BOO bubble (big ghosts). Default right. */
  bubble?: BubbleSide;
  /** Where the smoke puffs rise from (the stone's top edge). Big ghosts only; none under reduced motion. */
  puffs?: Element;
}

export interface GhostHandle {
  svg: SVGSVGElement;
  /** Replay the scare and settle (no smoke). Only an idle big ghost answers. */
  boo(): void;
  /** Move the eyes by (x, y) ghost units. */
  look(x: number, y: number): void;
  dispose(): void;
}

/**
 * Soft ecto/bone circles that rise from the stone's top and fade, made with CSS (blur, one animation each). Returns a function that removes them.
 * The first one is the wisp that curls up while the ghost is still hidden.
 */
function mountPuffs(host: Element): () => void {
  const svg = host instanceof SVGElement;
  const nodes = smokePuffs(7).map(p => {
    const el = svg ? document.createElementNS('http://www.w3.org/2000/svg', 'circle') : document.createElement('span');
    el.setAttribute('class', `puff puff-${p.tone}`);
    el.setAttribute('style', `--dx:${p.dx}px;--dy:${p.dy}px;--r:${p.r}px;--delay:${p.delay}ms;--dur:${p.dur}ms`);
    if (svg) { el.setAttribute('r', String(p.r)); el.setAttribute('cx', '0'); el.setAttribute('cy', '0'); }
    host.append(el);
    return el;
  });
  return () => { for (const n of nodes) n.remove(); };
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
  tpl.innerHTML = ghostMarkup(uid, o.size === 'big' ? o.bubble ?? true : false);
  const svg = tpl.content.firstElementChild as SVGSVGElement;
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  if (o.place) for (const [k, v] of Object.entries(o.place)) svg.setAttribute(k, String(v));
  wrap.append(svg);

  let phase: GhostPhase = 'idle';
  let applied: string[] = [];
  const timers = new Set<number>();
  let stopWatching: () => void = () => undefined;
  let removePuffs: () => void = () => undefined;
  let gone = false;
  // The timings live in ENTRANCE; the keyframes read them from here.
  for (const [k, v] of Object.entries({ hidden: ENTRANCE.hidden, smoke: ENTRANCE.smoke, form: ENTRANCE.form, scare: ENTRANCE.scare, settle: ENTRANCE.settle, small: SMALL_SMOKE_MS })) (wrap as HTMLElement | SVGElement).style.setProperty(`--t-${k}`, `${v}ms`);
  (wrap as HTMLElement | SVGElement).style.setProperty('--lunge', String(LUNGE_SCALE));

  const apply = (): void => {
    wrap.classList.remove(...applied);
    applied = ghostClasses({ phase, level: o.level, size: o.size, reduced: o.reduced() });
    wrap.classList.add(...applied);
  };
  const set = (p: GhostPhase): void => { phase = p; apply(); o.onPhase?.(p); };
  const dispose = (): void => {
    gone = true;
    for (const t of timers) clearTimeout(t);
    timers.clear();
    removePuffs();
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

  const shake = (): void => {
    if (!o.frame || o.reduced()) return;
    const f = o.frame;
    f.classList.remove('frame-shake');
    void (f as HTMLElement).offsetWidth;
    f.classList.add('frame-shake');
    at(SHAKE_MS, () => f.classList.remove('frame-shake'));
  };
  /** One step of a sequence: set the phase, and at the scare fire the sound hook and the shake. */
  const enter = (p: GhostPhase): void => {
    set(p);
    if (p === 'scare') { o.onBoo?.(); shake(); }
  };
  const play = (kind: ScheduleKind): void => runSchedule(schedule(kind), at, enter);

  // Blink: eyes squash for 120 ms at random 3 to 7 s intervals, only while on screen, idle and not in motion-free mode.
  const blinkLoop = (): void => {
    at(3000 + Math.random() * 4000, () => {
      if (!o.reduced() && !wrap.classList.contains('g-off') && phase === 'idle') {
        wrap.classList.add('g-blink');
        at(BLINK_MS, () => wrap.classList.remove('g-blink'));
      }
      blinkLoop();
    });
  };

  stopWatching = watchVisibility(wrap);
  const plan = introPlan(o.size, o.reduced(), o.intro !== false);
  if (plan === null) {
    set('idle');
  } else {
    set('hidden');
    if (plan === 'full' && o.puffs) {
      const host = o.puffs;
      at(o.delay ?? 0, () => { removePuffs = mountPuffs(host); at(PUFF_LIFE_MS, () => { removePuffs(); removePuffs = () => undefined; }); });
    }
    at(o.delay ?? 0, () => play(plan));
  }
  if (o.size === 'big') blinkLoop();

  return {
    svg,
    boo() {
      if (gone) return;
      const kind = replayPlan(o.size, phase);
      if (kind === null) return;
      if (o.reduced()) {
        // No movement: hold the BOO pose for a moment.
        enter('scare');
        at(BOO_MS, () => set('idle'));
        return;
      }
      play(kind);
    },
    look(x, y) {
      svg.style.setProperty('--px', `${x.toFixed(2)}px`);
      svg.style.setProperty('--py', `${y.toFixed(2)}px`);
    },
    dispose,
  };
}
