Reviewer: an independent pre-submission review (6 reviewers, findings re-checked against the source) found real defects in the miner and in the guard. The owner decided to fix them and to re-measure every published number. This run covers the core (CLI, miner, hooks, MCP, Power) and regenerates the data. A later run covers the web UI.

Don't edit `README.md` or `docs/writeup/`; I update them from your report. Don't use `git stash`. Don't push.

## A. Miner diff parser (`src/miner/parse-diff.ts`, `src/miner/index.ts`)

All four were reproduced by the reviewer.
1. **Second and later deletion blocks in the same `@@` hunk are lost.** When a hunk is split into blocks, `oldStart` is carried over unchanged (`parse-diff.ts` ~101–114). The tombstone id is `sha1(commit:path:hunkStart)`, so the later blocks collide and only the first survives (`index.ts` ~130). The reviewer measured 25–27 % of blocks lost. Fix: give each block its real old-file start line. Make the id unique per block **while keeping the id of the first block of a hunk exactly as today**, so existing ids (including the demo stone `a36a5b61502a63ed9b4b2b875e7420e118a72156`, `web/src/demo-snippet.ts`) do not change. For example, keep the old formula for the first block and add a block suffix for later ones. Test that the demo stone id is unchanged after re-mining requests.
2. **Whole-file deletions are never mined.** When the diff says `+++ /dev/null`, `file` becomes null (~line 59). Use the `---` path. A deleted file is a burial like any other. Keep the skip list (licence, generated files and so on) and the line caps.
3. **Deleted lines that start with `-- `** (SQL and Lua comments) appear in the diff as `--- ` and are taken for a file header (~line 48). Only treat `--- ` as a header where git puts one: right after `diff --git`/`index` lines, before the first `@@`.
4. **Quoted paths.** Non-ASCII or space file names come quoted and escaped (`"a/\355\225\234.txt"`). Unquote them per git's C-style quoting, or run git with `-c core.quotePath=false` and handle the quotes.

Add property and example tests for all four, using small synthetic diffs. Then run the existing miner tests and the real-history test if a requests clone is present.

## B. Guard paths that pass silently (`src/watch/`, `src/cli/`, `src/mcp/`, `power/`)

5. **Shallow clones.** `index` in a `--depth 1` clone (the GitHub Actions and Codespaces default) gives 0 tombstones, exits 0 and prints no warning. Detect `git rev-parse --is-shallow-repository`, and print a clear warning with the fix (`git fetch --unshallow`). Also warn whenever `index` produces 0 tombstones.
6. **Subdirectories.** `check`, the hooks and MCP look for `.deja-boo/` only in cwd (`src/watch/load.ts` ~78). From a subfolder you get "no graveyard" (exit 3), and `index` from a subfolder writes a second `src/.deja-boo`. Resolve the repository root with `git rev-parse --show-toplevel` and use `<root>/.deja-boo` everywhere, with paths relative to the root.
7. **Corrupt graveyard.**
   - Today a wrong shape gives a TypeError stack trace and exit 1. By the documented exit-code table, exit 1 never reaches the agent, so the guard is effectively off.
   - Invalid JSON (for example merge-conflict markers) gives "no graveyard" and exit 0 (`load.ts` ~75–82).
   - Fix: validate with one shared validator. The web has `validateGraveyard`; move it to core or share it. On failure, print one line, `deja-boo: graveyard corrupt (<reason>); run deja-boo index`. Keep the exit code that the hook protocol treats as "visible but non-blocking" if there is one; otherwise use 2 with that message. Pick a choice consistent with the README's exit-code table, explain it in your report, and test it.
8. **Power hook speed and offline.** `power/hooks/deja-boo-guard.json` runs `npx -y github:rose050505/deja-boo hook` on every write. That adds 3–13 s, and offline it exits 128, which means silent pass. Make the hook call a locally installed `deja-boo hook` first (global install or the project's `node_modules/.bin`), and fall back to npx only if it is not found. If both fail, print one stderr line that the guard could not run. Keep it working on Linux and macOS shells. Document the recommended install in the Power's own docs (inside `power/`, not the README).
9. **MCP reloads.** The MCP server reads the graveyard once at start (`src/mcp/server.ts` ~21), so a re-index is not picked up. Re-read it when the file's mtime changes.
10. **git errors.** When a git call fails, print one stderr line instead of silently treating it as empty.

## C. Let a judge see an alarm on their own repo (new)

11. Today, after `index`, `check <file>` on a committed file always says "✓ clean", so a judge has nothing to see. Add `deja-boo try`:
    - It picks the most recent Revert tombstone in this repository's graveyard. If there is none, it picks the most recent comeback, and failing that the largest tombstone.
    - It writes its deleted lines to a temporary file and runs the normal check on it, so the judge sees the real block or warn output: the commit, the date, the cause, and the obituary if one exists.
    - It then says plainly that this was a replay of a real burial from this repository's history.
    - The `index` summary's "Next:" line suggests `deja-boo try` first.
    - Add tests on a fixture repository.

## D. Re-mine and regenerate the data

After A–C, with the code that ships:
12. In each of the 6 research clones in `../probe/repos/`, at the same heads (axios 9f0f4ddf, httpie/cli 5b604c3, express 43fca52d, flask 49943b5a, got c196ad0, requests 3c7baaa0), run `index`. Keep the clones' existing `.deja-boo/obituaries.json`, and make no new network calls. Then run `npm run web:data` to rebuild `web/public/graveyards/*.json` and `web/public/stats.json`.
13. Write `research/results/remine-1129.md` with a before/after table, per repository and in total:
    - commits walked;
    - tombstones (all);
    - tombstones alive at HEAD;
    - tombstones listed on the page;
    - Reverts;
    - Reverts with a written reason (with and without obituaries);
    - comeback records (all tombstones and listed);
    - comebacks via Revert;
    - the express listed count (today 1,134) and the requests listed count (today 570);
    - the demo stone id and whether it still blocks the demo snippet at 0.95.

    Also give the list of comeback records that are new or changed compared with the labelled sets in `research/labels/` (`revivals-50-hand.jsonl`, `revivals-new-hand.jsonl`). For each one, show the tombstone id, repo, path, death commit and date, revival commit and date, and whether it came via Revert, so a reviewer can label them by hand. Do not label them yourself.
14. Re-run the matching evaluation numbers in `research/matching-eval.md` only where its scripts depend on the mined graveyards: false-alarm count on unrelated pairs, recall cases, block and warn rates. Put the new values in the remine report next to the old ones. Do not rewrite the research prose; I'll update the text after labelling.

## Done means

- A–D are done, with spec tasks ticked with one-line notes: graveyard-miner for A and D, revenant-watch for B, and the CLI part for C.
- `npm test` passes (run it twice), along with `npx tsc --noEmit`, `npm run build` and `npm run web:build`.
- Commit the code and the data in separate commits, each message ending in "(Kiro CLI)".
- Report the before/after numbers, what you chose for the exit codes, and anything you could not do.
