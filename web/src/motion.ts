import { CAST_MS, COUNT_MS, castDelay, countValue, parallaxOffset, staggerDelay } from './alive.ts';

/** True when the visitor asked for less motion. */
export const prefersReduced = (): boolean => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const inView = (el: Element): boolean => {
  const r = el.getBoundingClientRect();
  return r.top < innerHeight && r.bottom > 0;
};

/**
 * Fade-and-rise the first time `.reveal` elements enter the view, siblings 60 ms apart. Elements already in view are never hidden (no flash).
 * Nothing is hidden without JS or under reduced motion: the hiding rule needs `html.js-reveal`, which this adds only when motion is allowed.
 */
export function initReveal(root: ParentNode, reduced: boolean): void {
  if (reduced || typeof IntersectionObserver === 'undefined') return;
  const els = [...root.querySelectorAll<HTMLElement>('.reveal:not([data-rv])')];
  const count = new Map<Element, number>();
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
  for (const el of els) {
    const parent = el.parentElement;
    const n = parent ? count.get(parent) ?? 0 : 0;
    if (parent) count.set(parent, n + 1);
    el.dataset['rv'] = '1';
    el.style.setProperty('--rv', `${staggerDelay(n)}ms`);
    if (inView(el)) el.classList.add('in');
    else io.observe(el);
  }
  document.documentElement.classList.add('js-reveal');
}

const fmt = (n: number): string => n.toLocaleString('en-US');

/**
 * Show `to` in `el`, counting up from 0 the first time it is on screen (about 1.2 s, ease-out).
 * The element is the visual copy; the accessible text is a separate, always-final node. Reduced motion or no observer: the final value at once.
 */
export function countUp(el: HTMLElement, to: number, reduced: boolean): void {
  el.textContent = fmt(to);
  if (reduced || typeof IntersectionObserver === 'undefined' || to === 0) return;
  el.textContent = fmt(0);
  const io = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    io.disconnect();
    const t0 = performance.now();
    const step = (now: number): void => {
      const p = (now - t0) / COUNT_MS;
      el.textContent = fmt(countValue(to, p));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: 0.6 });
  io.observe(el);
}

/** Move `targets` down by 0.15 x scroll (transform only, passive listener, one frame at a time), up to the stage height. */
export function initParallax(targets: readonly HTMLElement[], stage: HTMLElement): void {
  let queued = false;
  const apply = (): void => {
    queued = false;
    const y = parallaxOffset(scrollY, stage.offsetHeight);
    for (const t of targets) t.style.translate = y === 0 ? '' : `0 ${y.toFixed(1)}px`;
  };
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(apply);
  }, { passive: true });
}

/**
 * The summon spell: an ecto ring with a rune ring expands from `from`. Resolves after about 0.6 s; at once under reduced motion (no ring is drawn).
 * The real work never waits for it longer than that: callers start loading before they await this.
 */
export function cast(from: HTMLElement, reduced: boolean): Promise<void> {
  const wait = castDelay(reduced);
  if (wait === 0) return Promise.resolve();
  const r = from.getBoundingClientRect();
  const ring = document.createElement('span');
  ring.className = 'cast';
  ring.setAttribute('aria-hidden', 'true');
  ring.style.left = `${r.left + r.width / 2}px`;
  ring.style.top = `${r.top + r.height / 2}px`;
  document.body.append(ring);
  return new Promise(resolve => {
    setTimeout(() => { ring.remove(); resolve(); }, Math.min(wait, CAST_MS));
  });
}
