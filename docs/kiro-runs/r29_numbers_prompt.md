Reviewer: after your re-mine (1ed828c), the 9 unlabelled comeback events were labelled by a second AI reviewer. The labels are appended to `research/labels/revivals-new-hand.jsonl` with a `labeller` field. `python3 research/scripts/event-labels.py <dir with the six graveyards>` now gives:

- all tombstones: 36 comebacks: real 24, ambiguous 3, false 9; via Revert 10: real 8, false 2.

The README "Why it matters" line now reads exactly: "36 comebacks, 24 confirmed real, 3 ambiguous, 9 false; 8 of the 10 via Revert are real." Read it in `README.md`. The labels came from AI reviewers, and the README says so.

Please do this, and touch nothing else:

1. `web/src/first-screen.ts`:
   - Set `CONFIRMED_REAL = 24`.
   - Add `CONFIRMED_REAL_VIA_REVERT = 8`, with a comment that points to `research/labels/` and the event-labels script.
   - Update the source comment.
2. **Third headline card.** It says "comebacks via Revert, all real (README)", which is no longer true.
   - Show the all-tombstones count of comebacks via Revert (10). `stats.json` has only the listed count, `revivalsViaRevert` = 9, so add `revivalsViaRevertAllTombstones` in `web/scripts/build-data.ts` the same way `revivalsAllTombstones` is computed, and regenerate `stats.json` with `npm run web:data` from the same clones (`../probe/repos/`, no network).
   - The label becomes "comebacks via Revert, 8 real (labels)", with the real count from the constant and the link to the labels.
   - The second card's label must not suggest people checked them: "comebacks found; 24 confirmed real by an AI reviewer (labels)".
3. **Test.** Update `first-screen.test.ts` "match the README Why-it-matters line" to check `${comebacks} comebacks, ${CONFIRMED_REAL} confirmed real` and `${CONFIRMED_REAL_VIA_REVERT} of the ${viaRevertAll} via Revert are real`, plus the commits count, against `stats.json` and the README. All tests should pass.
4. Make sure nothing else on the page still says "all real" or "all 7 via Revert". Check `index.html`, the `How we counted` details, and the specs' copy of the headline.

`npm test` (run it twice), `npx tsc --noEmit`, `npm run build` and `npm run web:build` must all pass. Don't edit `README.md`, `docs/writeup/` or the labels, and don't use `git stash`. Commit the code and the regenerated `stats.json` with a message ending in "(Kiro CLI)". Don't push. Report in a few lines, including the final `npm test` count.
