Reviewer: the final review found a confusing first result on the judges' path. Judges run `index` and then `try` on a repository of their own, as the README suggests.

On pallets/click, `try` picks tombstone 5eb3b958 (`tests/test_options.py`, the most recent Revert). That tombstone is `aliveAtHead: true`: the code came back 11 days later in b90faad and is still in the file. A judge who opens the file sees the "buried" lines right there, and `deja-boo check tests/test_options.py` says clean. The `try` output never says the code came back. On psf/requests, `try` shows the #6767 Revert, which is fine.

Fix `pickReplay` in `src/cli/try-command.ts`:
- Within each group (Revert, comeback, largest), prefer tombstones that are not alive at HEAD. Fall back to alive ones only when the group has no dead tombstone that raises an alarm, before moving on to the next group.
- Keep the group order and the "raises an alarm on its own lines" rule as they are.
- If the replayed tombstone is alive at HEAD anyway (the fallback), add one line to the intro: the code was later added back and is still in the tree at HEAD, so `check` on that file is clean.

Add tests for the preference and the fallback. Run `try` on a real click checkout to confirm the new pick: one is at `/tmp/claude-1000/-home-quescion----/1f345d41-9b57-4e0d-8ce0-84d182133488/scratchpad/clitest/click` (run `index` there first if its `.deja-boo/graveyard.json` is missing or old). Paste the first 20 lines of the new `try` output in your report.

Run all of CI's checks: `npm test`, `npx tsc --noEmit`, `npm run web:check`, `npm run build` and `npm run web:build`. Commit with a message ending in "(Kiro CLI)". Don't push, don't use `git stash`, and don't edit `README.md` or `docs/`. Report in a few lines, including the final test count.
