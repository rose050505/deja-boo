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
- **Big ghost.** An SVG `<image>` 75 x 140 px in the ghost layer, 24 px of tail below the stone's top edge. `GHOST_RISE` in `layout.ts` is 120 (picture rises 116) so the first row never clips it. Small ghosts keep the glyph.
- **Horizon.** Third-from-bottom layer of the `.gy-wrap` background, `center bottom / cover`, under a 0.5 navy veil. The wrap does not scroll, the stones do.
- **Texture.** One shared `<pattern id="stone-tex">` (128 px tile of `stone-texture.webp`); stones at least 28 px wide get one extra non-interactive path filled with it at opacity 0.3 (382 of express's 1,134 stones).

