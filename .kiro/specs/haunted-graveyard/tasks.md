# Haunted Graveyard: Tasks

Each batch ends with `npm test`, `npx tsc --noEmit` and `npm run web:check` green. Tick `[x]` when done.

## Batch A: data
### [x] Task 1: Web scaffold (vite config, tsconfig, vitest include, scripts)
### [x] Task 2: `strip.ts` with tests (field set, cap + fingerprint recompute, alive drop except Revert, determinism)
### [x] Task 3: `build-data.ts`; run it; commit JSON; all files < 3 MB
## Batch B: view
### [x] Task 4: `layout.ts` with tests; `data.ts`
### [x] Task 5: graveyard SVG, epitaphs, cracked Revert stones, detail dialog, stats strip
## Batch C: summon
### [x] Task 6: `summon.ts` with tests (demo snippet hits the Revert stone, acknowledged ids rest)
### [x] Task 7: summon panel, ghosts, shake, fog, demo button
## Batch D: polish and deploy
### [x] Task 8: CSS, reduced motion, contrast test
### [x] Task 9: `pages.yml`; production build; `vite preview` smoke check

## Batch E: judge path
### [x] Task 10: E1 real requests demo (`demo-snippet.ts`, `DEMO_REPO = 'requests'`, button text, `summon.test.ts` asserts a36a5b61502a at block; the haunted-http fixture still raises its stone; fixture chip labelled and last)
### [x] Task 11: E2 header links, Open Graph / Twitter card meta, `web/public/og.jpg`
## Batch F: first screen
### [x] Task 12: F1 hero (sentence, subline, demo button, video link) above the fold at 1440x900 and 375 px
  Note: hero sentence, subline, demo button and video link in `index.html`; measured in headless Chrome: hero, stats and judges end at y=589 at 1440x900, hero and stats end at y=641 at 375 px.
### [x] Task 13: F2 three headline numbers from `stats.json` and README-quoted numbers with evidence links; "How we counted" collapsed block
  Note: `first-screen.ts` `headlineNumbers` reads `stats.json`; `CONFIRMED_REAL = 20` is the only constant (README line, `research/labels/`); test checks both; other numbers in collapsed `#how-counted` with old wording.
### [x] Task 14: F3 requests opens scrolled to the 2020 Revert stone with a visible label
  Note: `initialStoneId` + scroll in `mountGraveyard` + non-blocking `.stone-label` (pointer-events none); test for the target.
### [x] Task 15: F4 "For judges" three-step strip
  Note: `.judges` ordered list with video, demo link, `npx ... index` / `check <file>`, README setup link.
### [x] Task 16: F5 epitaph next to the hovered or focused stone
  Note: `.tip` tooltip on hover and focus, Esc and scroll hide it, native `<title>` removed to avoid a double tooltip; `tooltipFor` and `tipPosition` tested.
## Batch G: the moment it blocks
### [x] Task 17: G1 scroll, shake, large ghost, red edge tint, BLOCKED / WARN stamp, evidence card beside the graveyard
  Note: first ghost 3.5x (`moment.ts`), 1 s edge flash then steady 0.28 red for blocks only, stamp text is real DOM text, lead card in `#gy-evidence` beside the graveyard (under it below 1100px); at 1440x900 stone and card end at y=766.
### [x] Task 18: G2 CSS/SVG atmosphere, always-on fog, committed OFL display font
  Note: sky gradient, moon, 2 twinkling star groups, shaded stones, grass strip per row, always-on drifting `.fog-base`; Cinzel (OFL 1.1) in `web/public/fonts/` with licence.
### [x] Task 19: G3 opt-in synthesized sound (default off)
  Note: `sound.ts`, header toggle "Sound: off", saved in localStorage, Web Audio swell + chime created only after opt-in; tested with a stub.
## Batch H: your own graveyard
### [x] Task 20: H1 drop / pick `.deja-boo/graveyard.json`, validate, draw, summon target; express-size file without freezing; malformed file changes nothing
  Note: `your-graveyard.ts` validates, then converts with `stripGraveyard` (equals the committed haunted-http.json in a test); drop zone, picker, folder drop, optional obituaries.json, optional validated owner/name in `main.ts`; a 5 MB file converts and lays out in under 1 s in a test, "Reading…" shows first; not checked in a browser (this machine's Chrome policy blocks localhost).
### [x] Task 21: reduced motion, text equivalents and contrast test for all new states and colours (applies to F, G, H)
  Note: audited F, G, H and the review fixes. Added: drop zone is `role="group"`; row labels carry the full name in `title`/`aria-label`; new tests in `web/src/review-fixes.test.ts` (decorative layers `aria-hidden`, verdict and caption live, stones are keyboard buttons, scrolling honours reduced motion, lead reason uses only checked palette colours). No new animation was added, so the existing contrast test and the "all animation under no-preference" test still cover everything. Checked in headless Chrome at 1440x900 and 375x812.
## Batch I: artwork
### [x] Task 22: I1 hero picture as a visible stage (wide) or a band on top (below 800 px), preload, no CSS moon
  Note: r21 rework of r20. `.stage` wraps `.sky`, the header and the hero text; scrim only behind the text (0.9 to 0 by 55 %, text block max 42 % wide), header links on their own 0.85 navy pill, numbers and judges moved back below on navy; below 800 px the band is 16:9 with no text over it. `contrast.test.ts` computes the alpha at the right end of the text block from the CSS. Chrome is blocked here, so the 1440x900 fit, the 1280x720 crop and the 375 px overflow are not seen in a browser; image position (`100% 30%`) was chosen from the picture's coordinates.
### [x] Task 23: I2 cute `ghost.webp` for every hit (112x120 big, 34x36 small), centring extents from the image size
  Note: `art.ts` + `graveyard-view.ts`, `GHOST_RISE` 120, tests in `art.test.ts`; the 1280x720 and 375 px centring is covered by an arithmetic test, not by a browser run (blocked).
### [x] Task 24: I3 `horizon.webp` as the `.gy-wrap` background under a 0.5 navy veil
  Note: veil value comes from the contrast test (mist on rgb(67, 73, 81) and on the brightest pixel rgb(109, 117, 125)); not seen in a browser.
### [x] Task 25: I4 tombstone sprites (five designs, stable choice, gradient fallback)
  Note: overlay path on stones 28 px wide or more (382 of 1,134 in express); the long-task measurement for express was not run (browser blocked), so the threshold is a guess to be measured.
### [x] Task 26: I5 base-path URLs, fallback when an image fails, no external URLs or dependencies
  Note: `DEJA_BOO_BASE=/deja-boo/ npm run web:build` writes `/deja-boo/art/...` in html, css and js; `.no-art` hides hero and scrim on error; tests in `art.test.ts`.
### [x] Task 27: I6 spec: G2 amended, batch I added to requirements, design, tasks
  Note: provenance in `docs/art/README.md` is now the condition for AI-generated art.
## Batch J: design pass
### [x] Task 28: J1 sprites for every tombstone
  Note: `stoneSprite` (stable hash, cracked always `stone-cracked`), image over the gradient hit path, hover/focus/haunted/crack-pulse as drop-shadows, texture code removed; tested in `art.test.ts`.
### [x] Task 29: J2 cute ghost for every hit
  Note: 112x120 and 34x36 images, opacity = similarity, glyph fallback on error, `GHOST_RISE` 100, extents tested; checked at 1440x900 in headless Chrome, 1280x720 and 375 by the arithmetic test.
### [x] Task 30: J3 row labels and time ticks
  Note: slim navy 0.75 column with fade, small-caps name and count pill, dotted hairline ticks; horizon veil raised to 0.6 so mist labels stay AA on the new horizon.
### [x] Task 31: J4 design system
  Note: tokens, panels, headings with star rule, stats panel, judges columns, buttons, segmented chips, compact drop zone, evidence cards, editor textarea, dialog, footer, edge tint 0.14, hero scrim kept (retested against the new picture); contrast test extended to every new surface and colour.
### [x] Task 32: J5 spec
  Note: REQ-12 I2/I4 rewritten, REQ-13 and the design section added.
## Batch K: alive
### [x] Task 33: K1 one SVG ghost component (idle, BOO, block, warn), unique ids, raster ghost removed
  Note: `ghost.ts` + `ghost.svg` (calm brows and small mouth added as groups, pivot wrappers for arms and eyes); `ghost.webp`, `GHOST_PATH` and the image fallback deleted; tests in `ghost.test.ts` (classes per level, reduced motion, unique ids, BOO is real Cinzel text).
### [x] Task 34: K2 hero ghost behind the cracked stone, rise + BOO, pointer pupils, button
  Note: placed by `coverBox` from the computed `object-position`; seen in headless Chrome at 1440x900, 1280x720 and 375x812 (on the stone at all three, hidden during the rise).
### [x] Task 35: K3 graveyard ghosts (big rises from the stone, small idle, off-screen paused)
  Note: extents from the new spec, the 1280x720 and 375 arithmetic tests kept; screenshots at 1440, 1280 (reduced motion) and 375 after the demo button.
### [x] Task 36: K4 reveal, count-up, fireflies, moon glow, parallax, shimmer
  Note: count-up targets tested against `stats.json`; no reveal hiding without JS or under reduce. Fog parting after a summon left out.
### [x] Task 37: K5 cast, dust, similarity meter, item-card tooltip, boo chirp
  Note: meter markers tested against `WARN_THRESHOLD`/`BLOCK_THRESHOLD`; chirp is `sound.boo()`, only when sound is on.
### [x] Task 38: K6 budget and spec
  Note: express in headless Chrome: no long tasks on render or scroll (PerformanceObserver `longtask`, empty list); no sideways overflow at 375. REQ-12 I2 and REQ-13 amended, REQ-14 added.
### [x] Task 39: K7 smoke and scare entrance (REQ-14)
  Note: `ENTRANCE` timings in `ghost.ts` feed `--t-*` CSS properties; `schedule`/`introPlan`/`replayPlan` are pure and tested; SVG turbulence left out (blur only, removed after the form phase); sky padding raised to 72 px and extents to the 1.6x peak; checked frame by frame in headless Chrome at 1440x900 (hero), not yet at 375.
### [x] Task 40: K8 pre-submission web fixes (r28)
  Note: hero crop 1344x606 (`hero-art.ts`, CSS percentages rescaled, narrow band 1344 / 606, ghost anchored by `bottom`, object-position 100% 56%); hero ghost 15% wide below 800 px (about 54 px at 375, tested).
  Note: result screen at 375: `pctSide` puts the percentage left of the big ghost when the right side does not fit; stamp `max-width: calc(100% - 16px)`, smaller minimum word size, starts below the year labels; row labels wrap below 600 px (label column 80 px).
  Note: headline says "the requests library"; judges step 3 uses `index` then `try`; the demo stone's lead card carries `DEMO_NOTE` (fixed text, #6226 and #4965 through `safeLink`, "checked 2026-11-29").
  Note: `warnReason` explains a warning at or above the block threshold without evidence; the page says only "Quoted from GitHub" (`webCardLine`, `OBITUARY_NOTE`), the CLI, hook and MCP keep the safeguard words; "1 tombstone"; touch caption "Tap a stone to read its epitaph".
  Note: Cinzel TTF preloaded with a Georgia fallback face (size-adjust 108%, ascent 90.4%, descent 34.4%; no woff2 converter available offline). Roving tabindex (`roving.ts`: reading order, arrows, Home, End) plus a "Skip to Summon" link; tests in `web-fixes.test.ts`.
