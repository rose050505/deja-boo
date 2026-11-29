Reviewer: the owner reviewed r22/r23 live and asked for three things:

1. A different ghost. The raster mascot is "cute for the sake of cute". The owner wants something between the original simple glyph and that mascot: minimal, a little scary, and therefore cute.
2. Animation, for the ghost and for the page as a whole.
3. More of a game feel. The owner put it this way: "the concept is fun; with the theme and graphics it can feel like a game".

The working tree already has the art (uncommitted; commit it with your change). Read `docs/art/README.md` first.
- `web/public/art/ghost.svg` is the new ghost, drawn as SVG. It is a deleted code page with a folded corner, angry brows, a round "boo" mouth, raised arms and one red struck-out line of code.
  - The parts are separate groups: `#arm-l`, `#arm-r`, `#body`, `#brows`, `#eyes`, `#cheeks`, `#mouth`, `#code` (with `#deleted`).
  - The arms are drawn raised (the BOO pose). Rotating them about the shoulders (about (16,62) and (84,62), roughly ±62°) gives the calm arms-out pose.
  - For a calm face, use flatter brows and a small round mouth. My preview used brows `M33 37 L45 38` / `M67 37 L55 38` and the mouth `ellipse cx=50 cy=58 rx=3 ry=3.4`.
  - Rework the paths if you need to, but keep the look.
- `hero.webp` / `hero-800.webp` are the same scene with no ghost in it. The cracked red tombstone in the foreground is at about x 975–1195 with its top edge at y ≈ 432, of 1344×756. The page's own ghost will pop out from behind it.
- `ghost.webp` (the raster mascot) is replaced. Delete it, and delete the code that used it.

## A. The ghost (one component, everywhere)

Make one ghost component from `ghost.svg`. Inline the SVG (not `<img>`) so the parts can move, use unique ids per instance, and drive states with classes.
- **idle:**
  - It floats: a slow 3–4 s bob of a few px.
  - The hem ripples gently. A small horizontal skew or wave on the bottom edge is enough.
  - It blinks: the eyes scale in Y to about 0.1 for 120 ms, at random intervals of 3–7 s.
  - The arms are out (calm pose), with a calm face.
- **boo:**
  - The arms snap up.
  - The brows go angry and the mouth opens.
  - It pops in scale about 1 → 1.12 → 1.
  - A speech bubble says "BOO!". It is real text, in Cinzel, and lasts about 1.2 s.
- **block:** the `#deleted` line pulses red, and there is a short shake.
- **warn:** a softer version with no red, keeping blood red only for blocks as the steering says.
- **Similarity:** keep opacity = `ghostOpacity(similarity)` on the ghost.

Where it appears:
1. **Hero:** the ghost lives behind the cracked tombstone in the picture. Position it from the same `object-fit`/`object-position` math as the image, so it stays on that stone at 800–1920 px widths; on narrow screens, on the band.
   - On load, after about 1 s, it rises from behind the stone, still hidden below the stone's top edge. Use a clip or mask, or put the ghost behind a cut-out of that stone. Then it does a BOO and settles into idle, floating just above the stone.
   - Its pupils follow the pointer a little (max about 2 px; pointer events only, throttled to animation frames, nothing when the pointer is idle).
   - Clicking or tapping the hero ghost makes it BOO again. It is a button with the label "Make the ghost say boo".
2. **Graveyard, first hit (big):**
   - The ghost rises out of the haunted stone: start hidden behind the stone top, rise, BOO, then idle. This replaces the current image ghost. Keep the size near today's big ghost.
   - Keep the percentage beside it, the stamp, and `centerInView` with updated extents. Recheck the 1280×720 and 375 px cases.
   - With BLOCK, add the block state. With WARN, add the warn state.
3. **Graveyard, other hits (small):** the same component at about 34 px, idle only (the bob; skip the blink if it costs). Pause animations for ghosts that are off screen.

The old glyph and the image fallback are no longer needed (inline SVG cannot fail to load). Remove them and `GHOST_PATH` if nothing else uses it.

## B. The page comes alive (cheap, CSS-first)

- **Reveal on scroll:** sections and panels fade in and rise about 16 px the first time they enter the viewport (IntersectionObserver, once, staggered children by about 60 ms). Content must be visible without JS, and immediately with reduced motion.
- **Count-up:**
  - The three hero numbers count up from 0 on first view (about 1.2 s, ease-out). The final value stays the accessible text; animate a visual copy or set `aria-label` to the final value.
  - The headline numbers still come from `stats.json`, so the tests stay.
- **Fireflies:** 8–12 small ecto dots drift and flicker slowly over the hero and the graveyard frame. Use CSS keyframes with randomised delays, no JS loop, and keep them out of the text areas.
- **Moon and parallax:**
  - A soft glow pulses at the moon's position in the hero (about 6 s).
  - On scroll, the hero picture moves slower than the text (translateY about 0.15× scroll, transform only, passive listener, rAF-throttled).
- **Fog:** keep the drifting fog. Let it part a little around the haunted stone after a summon if cheap.
- **Buttons:** the primary button gets a slow shimmer on idle and a glow on hover and focus.

## C. Game feel (functional, never fake)

- **Summon is a spell.** Pressing Summon (or the demo button) plays a short cast of about 600 ms: an ecto ring or rune circle expands from the button, then the result appears. The cast must not delay the result by more than about 0.6 s, and it is skipped under reduced motion.
- **Impact.** At the haunted stone: the existing shake, plus a small burst of dust or soil particles (6–10 CSS particles, once).
- **Similarity meter.** In the lead evidence card, show the similarity as a game-style bar: a track from 0 to 100 %, the fill animating to the value, and the real warn and block thresholds marked on it (from the matcher's config; never hard-code numbers that exist in code).
  - The fill is ecto below block and blood at block or above.
  - It needs a text equivalent ("95 % similar; block threshold N %, warn threshold M %").
  - Add a test that the markers equal the config values.
- **Stone tooltip as an item card.** The hover/focus tooltip becomes a small RPG-style card:
  - the epitaph in Georgia italic;
  - the date and path in small mono;
  - a "REVERT" badge in blood for cracked stones;
  - "Press Enter to open".

  Keep Esc to hide and the keyboard access.
- **Sound.** If sound is on, add a short soft "boo" chirp when the BOO bubble appears (Web Audio, synthesized, no files, same toggle).

## Keep

- Every function and test, the r22 design system, the hero stage and scrim (retune the scrim to the new picture). On the left 50 % the brightest blurred area is about rgb(115,140,139) and the single brightest pixel is rgb(153,173,197); update `contrast.test.ts`.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, nothing moves. Show final states:
  - the ghost stands in idle pose without bob or blink;
  - the BOO bubble shows for a moment without motion, or not at all;
  - the counts show final values;
  - there is no parallax, no fireflies, no cast and no particles.
- **Performance:** express (1,134 stones) must not get new long tasks on render or scroll. Use transforms and opacity only, pause what is off screen, and add no per-stone animations. Ghosts exist only for hits.
- No new dependencies, no external URLs, AA contrast, no sideways overflow at 375 px.

## Done means

- A, B and C are done. Add a batch K "alive" to `haunted-graveyard` (requirements, design, tasks) with one-line notes, and update REQ-12/13 for the SVG ghost.
- Tests for what is testable:
  - ghost state classes per level;
  - the similarity meter markers from config;
  - count-up final values equal `stats.json`;
  - reduced motion disables the animation classes;
  - the hero ghost button exists with its label;
  - the BOO text is real text.
- `npm test`, `npx tsc --noEmit`, `npm run build` and `npm run web:build` pass.
- Commit with a message ending in "(Kiro CLI)". Don't push.
- Report what you changed and what you left out. I will review it in a browser at 1440×900, 1280×720 and 375×812, and on express.
