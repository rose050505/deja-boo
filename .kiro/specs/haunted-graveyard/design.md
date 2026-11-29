# Haunted Graveyard: Design

## Layout
```
web/
  index.html  vite.config.ts  tsconfig.json
  scripts/build-data.ts      # npm run web:data -- <requests> <express> <axios> <flask> <got> <cli>
  scripts/strip.ts           # pure: stripTombstone, repoStats (tested)
  src/main.ts                # wiring
  src/data.ts                # load graveyard JSON, types
  src/layout.ts              # pure: stone positions, epitaph, sizes (tested)
  src/graveyard-view.ts      # SVG stones + detail dialog
  src/summon.ts              # pure: summon(graveyard, text) + panel DOM
  src/demo-snippet.ts        # the haunted chunked upload
  src/style.css  src/contrast.test.ts
  public/graveyards/*.json  public/stats.json
```
Vitest include widens to `web/**/*.test.ts`; `tsc -p web` is a separate check (`npm run web:check`).

## Data script
1. `npm run build` (so `dist/` exists). Node 24 runs `web/scripts/build-data.ts` directly (type stripping), importing `dist/core` for `fingerprintLines`.
2. For each clone: `node dist/cli/main.js index <clone> --out <tmp>/<name>.json`, read, strip, write with sorted keys.
3. `haunted-http`: `bash src/test-fixtures/haunted-http.sh <tmp>/haunted-http` then index.
4. Stats: sum `commits`, `tombstones`, `revivals`, `revivalsViaRevert`; median gap = the median of per-repo medians weighted by revival count is wrong, so the stats come from all revival gaps: gap = revival date − tombstone `buriedAt`, over revivals the CLI counted (not merge artifacts).
5. Fail when a file is 3 MB or more.

## Stone layout
x = linear in `buriedAt` over the graveyard's span, padded. Rows = top-level directory (first path segment, or `(root)`), sorted by stone count desc then name. Stones in a row that collide in x are stacked into sub-lanes by greedy packing. Stone width/height = f(sqrt(lines)), clamped. Pure and tested: positions are inside the canvas, same input gives same layout, bigger lines never gives a smaller stone.

## Summon
`summon(graveyard, text)` = split lines, `findRevenants(graveyard, lines, DEFAULT thresholds)`, drop `acknowledgedIds(text)`. It returns `{hits, rested}`. The DOM layer renders ghosts and sets a `haunted` class on stones.

## Motion and contrast
CSS animations sit under `@media (prefers-reduced-motion: no-preference)`. The reduce case uses a fixed outline and static opacity. A unit test computes contrast of palette pairs.

## Artwork (Batch I)
Four committed WebP files in `web/public/art/` (provenance: `docs/art/README.md`). `src/art.ts` is the pure part: `artUrl` (base-aware), `bigGhostSpec` (picture box, opacity = `ghostOpacity`, percentage position), `bigGhostExtent` (what `centerInView` must keep visible) and `hasTexture`.
- **Hero.** `.sky` holds a `<picture>` (`hero-800.webp` below 800 px), a `.sky-scrim` div and the star SVG. The scrim is navy 0.85 uniform below 1300 px, and 0.85 to 47rem fading to 0 at 62rem above; plus 0.8 navy under the header and a fade to `--navy` at the bottom. `onerror` adds `.no-art`, which hides picture and scrim so the old gradient shows. Preload links carry `media` for the two sizes.
- **Ghosts.** (Batch K.) Every hit is the inline `ghost.svg` through `ghost.ts`, in an svg box from `bigGhostSpec` / `smallGhostSpec`: hem 2 px above the stone top, big 124x120 (page top within `BIG_GHOST_RISE` = 100, so `GHOST_RISE` in `layout.ts` stays 100), small 34x33. `SKY` (48 px) in the view stays; the extents come from `bigGhostExtent`.
- **Horizon.** Third-from-bottom layer of the `.gy-wrap` background, `center bottom / cover`, under a 0.6 navy veil. The wrap does not scroll, the stones do.
- **Sprites.** `stoneSprite(id, cracked)` in `art.ts` (FNV-1a hash of the id, mod 4; cracked always `stone-cracked`). Each stone is `<g class=stone>` with the gradient `path.body` (click target, fallback) and an `<image class=sprite preserveAspectRatio="xMidYMax meet">`. One capturing `load`/`error` listener on the svg marks `has-sprite` (body turns transparent) or removes a failed sprite.

## Design pass (Batch J)
Tokens in `:root` (`--surfa`, `--surfb`, `--inset`, `--hair`, `--s1`..`--s8`, `--col`, `--gutter`). `.top` and `.hero` pad left by `--gutter` so their text aligns with the 1200 px column while the stage stays full-bleed. Panels share one rule; nested code, drop zone and inputs use `--inset`. The edge tint rests at 0.14.

## Alive (Batch K)
- **Ghost component (`ghost.ts`).** `ghostMarkup(uid)` reads `ghost.svg?raw`, turns part ids into `g-*` classes and suffixes the gradient and filter ids. Each rotating part sits in a translate wrapper so its CSS transform turns about its pivot (shoulders (16,62)/(84,62), eye centre). `ghostClasses` is the pure state map (`g-hidden|rise|boo|idle`, `lv-block|warn`, `g-still` under reduced motion; small ghosts idle only). `mountGhost` runs the life (delay, 0.7 s rise, 1.2 s BOO, random blink) with timers that stop when the node leaves the document, and one shared IntersectionObserver adds `g-off`, which pauses its animations.
- **Hero (`hero.ts`).** `.hg-layer` over the `.sky`, holding `.hg-box`, which `coverBox` (in `alive.ts`) sizes exactly like the `object-fit: cover` image. Inside the box everything is in picture percent: the moon glow, the hero fireflies, and `.hg-clip`, a polygon that excludes the arch of the cracked stone (x 77 to 87 %, top 57 %), so the ghost is hidden behind it while it rises. Pupils use `pupilOffset` (max 2 px) on rAF-throttled pointermove. Parallax moves the image and the layer together (`parallaxOffset`, 0.15x).
- **Graveyard.** The big ghost's group has a clipPath at the stone top (y < 0 in group units); dust is 8 circles with `--dx/--dy` and one CSS animation, removed after 1.5 s. `haunt()` disposes old ghosts and timers.
- **Page (`motion.ts`).** `initReveal` adds `html.js-reveal` only when motion is allowed; elements already in view get `.in` at once. `countUp` animates an `aria-hidden` copy next to an `.sr-only` final value; targets come from `countTargets` = `headlineNumbers`. `cast` draws one fixed ring and resolves after `castDelay` (0 under reduced motion). `meterModel` builds the bar from `THRESHOLDS` (the core `WARN_THRESHOLD` and `BLOCK_THRESHOLD`).
- **Reduced motion.** Every keyframe sits under `no-preference`; `reduce` turns animations and transitions off and hides fireflies, cast ring and dust; the scripts skip the intro, reveal, count-up, parallax and pointer tracking.
