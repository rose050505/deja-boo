Reviewer: the owner looked at the live page and asked for three things. The ghost should be cute, not scary. The tombstones should be high quality. The whole front end (lines, borders, layout) should look like a polished product, not a stack of outlined boxes. I made a new artwork set in one consistent clean game-art style (Gemini, same conversation) and replaced the files in `web/public/art/`. Read `docs/art/README.md` for what each file is.

New and changed files (already in the working tree, uncommitted; commit them with your change):
- `ghost.webp` is now a cute mascot, 373×400 (about square, not tall). It has a transparent background and opaque eyes.
- `stone-round.webp`, `stone-gothic.webp`, `stone-cross.webp`, `stone-scroll.webp` and `stone-cracked.webp` are tombstone sprites, 180 px tall and transparent. Width ÷ height is about 0.70, except the cross at 0.56.
  - The cracked one has a red-glowing crack and is for Revert stones.
- `hero.webp` / `hero-800.webp` are a new picture in the same style:
  - The left half is calm sky.
  - The moon is upper right, about x 810–985, y 70–245 of 1344×756.
  - The cracked tombstone with the ghost behind it is at the lower right.
- `horizon.webp` is a new picture in the same style, very dark.
- `stone-texture.webp` is deleted (`git rm` done). Remove the granite pattern and overlay code that used it.

## A. Tombstones and ghosts (the graveyard)

1. **Sprites:** draw every tombstone with one of the sprites, as an SVG `<image>` inside the existing `<g class="stone">`. Keep the box from `layout.ts` (w, h = 1.3w) and draw the sprite bottom-aligned and centred in it (`preserveAspectRatio="xMidYMax meet"`).
   - **Which sprite:** Revert stones (`isCracked`) use `stone-cracked`. Every other stone picks round, gothic, cross or scroll by a stable hash of its id, so the same stone always looks the same. Put this in a small pure function with a test.
   - **Clicks:** keep an invisible hit path with the old outline (fill transparent, pointer events on) so clicking, focus and tooltips work as today.
   - **Keyboard focus:** the focus ring must stay visible. Use a drawn outline, or `filter: drop-shadow` in ecto on `:focus-visible`.
   - **Hover:** the stone lifts by 2 px and gets a soft ecto drop-shadow.
   - **Haunted:** a steady ecto glow, plus the existing shake.
   - **Cracked:** the red crack is now part of the sprite. Drop the separate crack path. The crack flash can become a short red `drop-shadow` pulse on haunted cracked stones.
   - **Fallback:** if a sprite fails to load, today's gradient path must show. Draw the gradient path underneath, and hide it once the sprite image has loaded. Or use another reliable method, as long as a broken image never leaves an invisible stone.
   - **Performance:** express has 1,134 stones. Use five image URLs only, no per-stone filters except on hover, focus and haunted, and no per-stone animation loops.
2. **Ghosts:** use the cute ghost for every hit.
   - **Big ghost (first hit):** about 112×120 px, rising out of the stone, with its bottom 20 px behind or over the stone top.
   - **Other hits:** a small ghost, about 34×36 px, instead of the SVG glyph.
   - Opacity stays `ghostOpacity(similarity)`.
   - The percentage keeps its place beside the ghost. Keep the rise animation and the reduced-motion static state.
   - Update `art.ts`, `GHOST_RISE`/`TOP_SKY` and the `centerInView` extents for the new size. Recheck the r19 cases at 1280×720 and 375 px.
   - Remove `GHOST_PATH` only if nothing else uses it. The fallback for a missing ghost image can be the old glyph.
3. **Row labels:** the sticky row-label column is a tall, empty, dark block with a bright border line.
   - Make it a slim, semi-transparent column (navy at about 0.75 with a soft right edge or gradient, no bright line).
   - Show the label near the top of its row, in small caps, with the count in a small pill.
   - Keep it sticky, and keep the 68 px width below 600 px.
4. **Time ticks:** year lines become faint dotted hairlines, and year labels sit in small caps. Keep AA for the labels against the new horizon. Its brightest blurred area is about rgb(91,100,110), and its single brightest pixel is rgb(119,128,141).

## B. Page design system (lines, surfaces, layout)

Today every block has the same thin bright border (`--mist`/`--moss`/`--bone`, 1px), so the page reads as boxes in boxes. Replace that with a small design system in `style.css` (CSS custom properties), applied everywhere:

- **Layout:** centre the content in a column of `max-width: 1200px` (the hero stage can stay full-bleed, but its text aligns to the same column edge). Use one spacing scale (4, 8, 12, 16, 24, 32, 48, 64) for the vertical rhythm between sections, and give more space between major sections (48 to 64 px).
- **Surfaces:** panels have no bright border.
  - Background: a subtle top-to-bottom gradient (about `#151d36` to `#10172b`).
  - Edge: a 1px hairline at about 10–14 % bone opacity, plus a 1px inner top highlight (`inset 0 1px 0 rgba(255,255,255,.04)`).
  - Radius: 14 px.
  - Shadow: a soft drop shadow (`0 12px 32px rgba(0,0,0,.35)`).
  - Nested elements (code blocks, the drop zone, inputs) use a darker inset surface instead of another border.
- **Section headings:** Cinzel small caps. Put a short ornamental rule beside or under each one (a hairline with a small ✦ or diamond in the middle, CSS only), the same for every section.
- **Numbers (hero stats):** one panel with three columns separated by vertical hairlines, instead of three bordered boxes.
  - The number is large (Cinzel, about 2.25 rem, bone), with the label below in small mist text.
  - The links stay. Keep the "How we counted" disclosure under it, as a quiet text toggle with a chevron (no box).
- **Judges strip:** one quiet panel with numbered steps as three columns on wide screens (a step number in an ecto circle, then the text), stacked on narrow screens.
- **Buttons:**
  - The primary is a pill (ecto, navy text) with a soft ecto glow on hover and focus.
  - The secondary is a ghost button: transparent, with a hairline at about 30 % bone and bone text, and an ecto hairline on hover.
  - Repo chips become a segmented control: one rounded container, with the selected chip filled (moss to ecto tint) and the others plain text. It must wrap gracefully on narrow screens.
- **Drop zone ("Open your .deja-boo/graveyard.json"):** make it compact and secondary. It should be a single row under the repo chips, using an inset surface with a dashed hairline at about 25 % bone, a small upload icon (inline SVG), the button and one line of help. Put the owner/name field inline at the end on wide screens. The graveyard must come up higher on the page than today.
- **Graveyard frame:** a 14 px radius, an inset shadow, and no bright border. The caption and verdict lines under it are in a quieter style.
- **Evidence card and ghost cards:**
  - Shape: the same surface, with a 3 px top accent bar (blood for block, ecto for warn), not a full coloured border.
  - BLOCK/WARN badge: a filled pill.
  - Commit and id: one mono line.
  - The quoted reason ("Why …") is the most readable thing in the card. Keep the r18 behaviour.
- **Summon:** the textarea looks like a code editor: inset surface, mono, a thin left gutter line, ecto focus ring. Put the buttons in one row. The marked-code block keeps its ecto marks.
- **Tombstone dialog:** the same surface language, a header row with the title and a ghost-button Close, and the facts as a tidy two-column grid.
- **Footer:** a hairline above it and small mist text, centred.
- **Edge tint on block:** today the red vignette tints the whole page sides brown for as long as the result is shown. Keep the 1 s flash, then fade to a much fainter steady edge (about half of today's), so the page does not look muddy.
- **Header:** the links pill over the hero stays, aligned to the content column.

## Keep

- Every function and test.
- The hero stage from r21: picture visible, scrim only behind the left text. Retune the scrim to the new picture so the text keeps AA. On the left 50 % the brightest blurred area is about rgb(97,124,128) and the single brightest pixel is rgb(147,170,182). The moon is in the top strip, around rgb(248,255,255), under the header links, which have their own backing.
- Reduced motion, focus visibility, contrast AA for every text and UI colour (extend `contrast.test.ts` to every new colour and surface), no sideways overflow at 375 px, no new dependencies.

## Done means

- A and B are done, with spec notes: add a batch J "design pass" to `haunted-graveyard` (requirements, design, tasks), tick the tasks with one-line notes, and update REQ-12 I2/I4 for the cute ghost and the sprites.
- Tests:
  - the sprite choice is stable and cracked stones always get the cracked sprite;
  - the big ghost and small ghosts use the image with opacity = similarity;
  - the centring extents use the new size;
  - the contrast pairs.
- `npm test`, `npx tsc --noEmit`, `npm run build` and `npm run web:build` pass.
- Commit with a message ending in "(Kiro CLI)". Don't push.
- Report what you changed. I will review it in a browser at 1440×900, 1280×720 and 375×812.
