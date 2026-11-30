Reviewer: the final pre-submission review found one inconsistency and one small usability problem on the page. Fix both.

1. "How we counted" (`web/src/main.ts`, around lines 59-75). The stat list says "comebacks via Revert 9", but the cards just above it say "36 comebacks found … 10 via Revert, 8 real". The 9 counts only the listed tombstones (those not alive at HEAD), and the label doesn't say so.
   - Change the label `comebacks via Revert` to `comebacks via Revert (listed tombstones)`, so it matches the line above it, `comebacks of listed tombstones`.
   - In the note under the list, the sentence "counting their revivals too gives N." should also give the Revert figure for all tombstones: "… gives 36 (10 via Revert)." Take both numbers from `stats.json` (`revivalsAllTombstones`, `revivalsViaRevertAllTombstones`), not as literals. Keep the sentence out when those fields are missing, as now.
2. Graveyard chips (`web/src/graveyard-view.ts` `mountGraveyard`, and the chip switch in `main.ts`). After you scroll far into one graveyard (for example express) and then click the `haunted-http` chip, the scroll position stays where it was. The small demo graveyard is then off-screen, and the frame looks empty. When a different graveyard is mounted, reset the frame's scroll to its starting position (left 0, or the position the first load uses). Don't reset it when the same graveyard re-renders.

Don't change `src/cli/try-command.ts`, the matcher, the miner, or any numbers in `stats.json`.

Run all of CI's checks: `npm test`, `npx tsc --noEmit`, `npm run web:check`, `npm run build` and `npm run web:build`. Add a test for the stat-list wording if the existing tests make that easy. Commit with a message ending in "(Kiro CLI)". Don't push, don't use `git stash`, and don't edit `README.md` or `docs/`. Report in a few lines, including the final test count.
