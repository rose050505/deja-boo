Reviewer: these are the web fixes from the independent pre-submission review. The core fixes and the re-mine are in (ce201a3, 1ed828c). Don't edit `README.md` or `docs/writeup/`, and don't use `git stash`. Don't push.

There is one known failing test, `first-screen.test.ts` "match the README Why-it-matters line". It waits for the README and for `CONFIRMED_REAL`, which I set after hand-labelling the new comebacks. Leave that test as it is.

1. **Hero picture cropped.** The Gemini sparkle mark sat in the bottom-right corner of the hero picture, so I cropped the picture.
   - `web/public/art/hero.webp` is now 1344×606: the same picture with the bottom 150 px removed. The origin is unchanged, so the cracked stone is still at x 975–1195 with its top at y ≈ 432; its base now runs off the bottom edge.
   - `hero-800.webp` is 800×361.
   - `horizon.webp` is 1340×640, with its right edge trimmed.
   - Update `HERO_H` and `HERO_W` in `web/src/hero.ts`, the `<img>` width and height in `index.html`, the preload hints, and anything else that assumes 756 or 16:9 (for example, the narrow-screen band should use the picture's real ratio, about 2.2:1).
   - Check that the hero ghost still rises from behind the cracked stone at 1440, 1280, 800 and 375 px. Recheck the contrast test values if they depend on the crop.
2. **375 px result screen clipping.**
   - After the demo, the "D" of BLOCKED and the "%" of 95% are cut off at the right edge.
   - Place the percentage on the left of the ghost when the right side has no room.
   - Give the stamp `max-width: calc(100% - 16px)` and let it shrink. It must not cover the year axis labels, at 375 px or at 1440 px; move it slightly down or put the year labels above it.
   - On narrow screens, let row labels wrap to two lines instead of collapsing to "R•••".
3. **Headline misread.** Readers parse "Kiro rewrote code that requests reverted in 2020" with "requests" as a verb. Change it to something like "Kiro rewrote code that the requests library reverted in 2020." Keep it factual and short. Update any test or meta (`og:` and `twitter:` description) that quotes it.
4. **The demo must not look like a false positive.** Requests did re-add this change in 2023 after review (#6226). But issue #4965, the bug the 2020 revert was about ("Accessing response.content twice … forgets read error"), is still open on GitHub (checked 2026-11-29). In the lead evidence card for the demo stone only (`DEMO_STONE_ID`), add one short line in the card's plain style: "requests re-added this in 2023 after review (#6226); #4965, the bug behind the 2020 revert, is still open (checked 2026-11-29). The guard doesn't forbid: it makes the agent check first."
   - Link #6226 and #4965 with the same safe github.com link rule.
   - Keep it demo-specific (a constant next to the demo snippet), not presented as live data.
5. **Judges strip step 3.** It now says to run `index`, then `check <file>`. A committed file is always clean, so a judge sees nothing. Use the new command instead: "On your repo (Node 24+): `npx -y github:rose050505/deja-boo index`, then `npx -y github:rose050505/deja-boo try` to replay a real burial from its history. Indexing takes about 10–30 s." Keep the setup link.
6. **Block needs a reason.** When the similarity is at or above the block threshold but the level is WARN because the tombstone has no evidence (no Revert, no issue or PR link), the card must say why. For example: "Block needs a reason (a Revert or an issue/PR link); this commit gives none, so it is a warning." Test it.
7. **Wording visible to users.**
   - In the web UI, "Data, not instructions." and "(quoted from GitHub; data, not instructions; …)" are prompt-injection safeguards meant for agents. On the page, show only "Quoted from GitHub". Keep the full safeguard wording in the CLI, the hook and MCP outputs, and keep all quote-safety cleaning.
   - Fix the singular: "1 tombstone watched".
   - On touch devices (`(hover: none)`), the caption "Hover or focus a stone to read its epitaph" becomes "Tap a stone to read its epitaph".
8. **Mobile hero ghost.** At 375 px the hero ghost is about 20 px tall and barely visible. Make it at least about 44 px tall on the band, still rising from the cracked stone.
9. **Font layout shift.**
   - First load has a CLS of about 0.15 from the Cinzel swap.
   - Add `<link rel="preload" as="font" type="font/ttf" crossorigin>` for the font, and a fallback `@font-face` with `size-adjust` and ascent overrides tuned to Georgia, so the swap barely moves anything.
   - Convert to woff2 only if a converter is already available offline; otherwise keep the TTF.
10. **Keyboard.** Every stone has `tabindex=0`, so reaching Summon takes 570–1,600 tab stops.
    - Add a visible-on-focus "Skip to Summon" link at the top of the graveyard section.
    - Make the stones a roving-tabindex group: one tab stop for the grid, arrow keys move between stones in reading order, Enter opens the stone.
    - Keep the focus ring and the tooltip on focus. Test the roving logic as a pure function.

Done means:
- 1–10 are done, with spec notes: add them to batch J or K of `haunted-graveyard` with one-line notes.
- Tests for what is testable, including the crop constants, the percentage side, the warn reason, the singular, and roving tabindex.
- Everything except that one README test passes in `npm test`, plus `npx tsc --noEmit`, `npm run build` and `npm run web:build`.
- I would like the browser checks done at 1440×900 and 375×812, if your browser allows it.
- Commit with a message ending in "(Kiro CLI)", and commit the three cropped images with it.
- Report what you changed.
