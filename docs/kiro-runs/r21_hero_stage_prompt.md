Reviewer: I checked r20 (dc4517c) in a browser on a production build (my Chrome works; yours is blocked by policy, fine). The big ghost picture, the horizon backdrop, the granite and the BLOCKED stamp look right at 1440×900: keep them.

One thing failed: **the hero picture is not visible.** At 1440×900 the first screen looks the same as before r20. The 0.85 scrim, the 0.8 header band and the bottom fade dim the picture to near black. The stats row and the judges strip are opaque, full-width panels that cover the rest. The moon, the tree and the cracked red tombstone (the whole point of the picture) cannot be seen anywhere.

Make the picture a visible stage instead of a dimmed backdrop:

1. **Wide screens (≥ 800 px):** the first block under the header is a hero *stage*, about `clamp(380px, 52vh, 500px)` tall, with `hero.webp` filling it (`object-fit: cover`, positioned so the moon, tree and cracked stone on the right stay in view at 800, 1100, 1280, 1440 and 1920 px widths).
   - Only the headline, subline and the two buttons/links sit on the stage, on the left.
   - Use a scrim only behind that text: navy about 0.9 at the left edge, fading to 0 by about 50–55 % of the width. Leave the right half undimmed.
   - The header links (Demo video, Repository, Devpost, Sound) may sit over the top of the picture. If they do, give them their own readable backing (a small text shadow or a slim navy band only behind them), not a dimming band across the whole width.
   - The three numbers, "How we counted" and the judges strip move *below* the stage, on plain navy, as they were before r20.
   - At 1440×900 the headline, the demo button, the three numbers and the judges strip must all still be visible without scrolling (stage plus numbers plus judges fits in 900 px). Shrink the stage height if needed, not the text.
2. **Narrow screens (< 800 px):** show `hero-800.webp` as a band at the top (16:9 or a little shorter), with no text over it except an optional bottom fade into navy. The headline and everything else follow below on navy. Nothing overflows sideways at 375 px.
3. **Keep:** the `<picture>`, preload/fetchpriority, `alt=""`, `onerror` → `.no-art` fallback (the fallback shows the old gradient, moon and stars, and the layout must still look intentional), reduced motion, the stars (only where they do not sit on the picture), and every existing test.
   - Update `contrast.test.ts` to the new scrim. Text over the picture must keep AA against the brightest pixel under each text area. The headline and subline sit on the left part (worst case about rgb(96,115,113) blurred, and use the single brightest pixel in that area too). The header links sit on the top strip.
   - Update the batch I notes in the spec (I1) to match.
4. **Big ghost check:** while you are here, the haunted stone in the requests demo is small. The 75×140 ghost picture reads well, so keep its size.

Done means: the stage shows the moon, tree and cracked stone clearly at 1440×900 and 1280×720 with the text readable, the numbers and judges strip are below it and on screen at 1440×900, the 375 px layout has the picture band on top and no sideways overflow. Tick Task 22 (I1) with a note.
- `npm test`, `npx tsc --noEmit`, `npm run build` and `npm run web:build` pass.
- Commit with a message ending in "(Kiro CLI)". Don't push.
- Report what you changed. I will check it in the browser.
