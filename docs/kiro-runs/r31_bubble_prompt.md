Reviewer: one visible glitch is left from the live check of f5aa0e3. At 375×812, after pressing the demo button, the big ghost's "BOO!" speech bubble sits on the right of the ghost. At the scare peak (1.6×) it runs past the right edge of the graveyard frame and is cut off, and it overlaps the BLOCKED stamp.

Fix it the same way the percentage was fixed in r28 (`pctSide`):
- When there is no room on the right, put the bubble on the left of the ghost or above it.
- At the 1.6× peak, keep it inside the visible scroll area.
- Never let it sit under or over the stamp. Delay the stamp's fade-in, offset the bubble, or keep the bubble below the stamp; pick whichever reads clearest.
- Check 375×812, 800 and 1440×900.
- Keep the hero ghost's bubble as it is unless it has the same problem at 375 px. Check it.

Run all of CI's checks: `npm test`, `npx tsc --noEmit`, `npm run web:check`, `npm run build` and `npm run web:build`. Add a test for the side choice, as a pure function. Commit with a message ending in "(Kiro CLI)". Don't push, don't use `git stash`, and don't edit `README.md` or `docs/`. Report in a few lines.
