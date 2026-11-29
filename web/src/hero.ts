import { coverBox, parseObjectPosition, pupilOffset } from './alive.ts';
import { mountGhost } from './ghost.ts';
import { initParallax, prefersReduced } from './motion.ts';

/** Size of hero.webp and hero-800.webp; the CSS places the stone, the moon and the ghost in percent of this box. */
const HERO_W = 1344;
const HERO_H = 756;
/** The hero ghost shows up this long after load (ms). */
const HERO_DELAY = 1000;

/**
 * The ghost behind the cracked tombstone, the moon glow, the fireflies and the parallax of the hero picture.
 * The picture box is computed with the same cover/object-position math the browser uses for the image, so the ghost stays on the stone at any width.
 */
export function mountHero(onUserBoo: () => void): void {
  const layer = document.querySelector<HTMLElement>('.hg-layer');
  const box = layer?.querySelector<HTMLElement>('.hg-box');
  const btn = document.getElementById('hero-ghost');
  const anim = btn?.querySelector<HTMLElement>('.hg-anim');
  const sky = document.querySelector<HTMLElement>('.sky');
  const img = sky?.querySelector<HTMLImageElement>('.sky-art img');
  const stage = document.querySelector<HTMLElement>('.stage');
  if (!layer || !box || !btn || !anim || !sky || !img || !stage) return;

  const place = (): boolean => {
    // Measure while shown: a hidden layer has no size.
    layer.hidden = sky.classList.contains('no-art');
    if (layer.hidden || layer.clientWidth === 0) return false;
    const [px, py] = parseObjectPosition(getComputedStyle(img).objectPosition);
    const b = coverBox(layer.clientWidth, layer.clientHeight, HERO_W, HERO_H, px, py);
    Object.assign(box.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
    return true;
  };
  place();
  new ResizeObserver(place).observe(layer);
  img.addEventListener('error', place);

  btn.hidden = false;
  let byUser = false;
  const ghost = mountGhost(anim, {
    size: 'big', level: null, reduced: prefersReduced, delay: HERO_DELAY,
    onBoo: () => { if (byUser) onUserBoo(); },
  });
  btn.addEventListener('click', () => {
    byUser = true;
    ghost.boo();
    byUser = false;
  });

  // The eyes follow the pointer by at most 2 px; one update per animation frame, and only while the pointer moves.
  let raf = 0;
  let mx = 0;
  let my = 0;
  addEventListener('pointermove', e => {
    mx = e.clientX;
    my = e.clientY;
    if (raf !== 0 || prefersReduced()) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (anim.classList.contains('g-off')) return;
      const r = ghost.svg.getBoundingClientRect();
      const o = pupilOffset(mx - (r.left + r.width / 2), my - (r.top + r.height * 0.42), 2);
      ghost.look(o.x, o.y);
    });
  }, { passive: true });

  if (!prefersReduced()) initParallax([img, layer], stage);
}
