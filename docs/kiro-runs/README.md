# Kiro CLI run logs

Every product change in this repository was made by Kiro CLI 3.5.0 (v3 engine) running headless, except as noted below:

```
kiro-cli chat --v3 --no-interactive --trust-workspace --trust-all-tools "<prompt>"
```

`cc:` commits are the reviewer's (Claude Code): docs, media, labels and run logs, with messages in Korean. Exceptions to "all product code by Kiro" are listed in the README (467aacd, 2141fd9, the art files inside 53d7267 and 46a0849). The home path is masked in `video-takes/`.

This folder keeps the console output of those runs, together with the reviewer prompts that started them.
- `*.md` files are prompts written by the reviewer (Claude Code).
- `*.log` files are Kiro's output. Each `[tool]` line is one tool call by the agent.
- Nothing was edited, except that one opaque request id in a throttling error was replaced with `<request-id redacted>`.

## Spec 1: `graveyard-miner`

| Log | Prompt | What Kiro did |
|---|---|---|
| `spec1_create.log` | (inline) | Generated requirements, design and tasks |
| `spec1_revise.log` | `spec1_review.md` | Revised the spec after review |
| `spec1_tasks1-4.log` | (inline) | Tasks 1-4 |
| `spec1_tasks5-11.log` | (inline) | Tasks 5-11 |
| `spec1_tasks12-17.log` | (inline) | Tasks 12-17 |
| `spec1_review2_fix.log` | `spec1_review2.md` | Fixes after a smoke test on expressjs/express (hit a rate limit) |
| `spec1_review2_fix_resume.log` | (`--resume`) | Same conversation, resumed and finished |
| `r0_review3_fix.log` | `next_review.md` | Third review round: punctuation-aware tokens, windowed matching, skip list, alive-at-HEAD filter, new properties |
| `r0b_revert_alive.log` | (inline) | Revert tombstones stay watched even when alive at HEAD |

## Spec 2: `revenant-watch`

| Log | Prompt | What Kiro did |
|---|---|---|
| `r1_spec2_create.log` | (inline) | Generated the spec |
| `r2a_spec2_fix_batchAB.log` | `spec2_review.md` | Spec fixes, then tasks batches A-B |
| `r2b_batchCD.log` | `r2b_prompt.md` | Batches C-D: hook decision, hook entry point, MCP handlers |
| `r2c_fix_batchEF.log` | `r2c_prompt.md` | Fixed the "write makes it worse" rule, batches E-F |
| `r2d_distinct.log` | `r2d_prompt.md` | Distinct-fingerprint recovery for the real requests re-landing |
| `r2e_stop_hook.log` | `r2e_prompt.md` | Stop-time diff guard (requirement 10, tasks 13-15) |

## Spec 3: `haunted-graveyard`, and Kiro extensions

| Log | Prompt | What Kiro did |
|---|---|---|
| `r3_web.log` | (inline) | The web app (the run was killed mid-task) |
| `r3_web_resume.log` | (`--resume`) | Same conversation, resumed and committed |
| `r4_power_agent_hooks.log` | (inline) | Kiro Power, `graveyard-keeper` agent, development hooks |
| `r4b_agent_v3.log` | (inline) | Rewrote the agent in the V3 `permissions` format |
| `r5_web_overflow.log` | `r5_web_overflow_prompt.md` | Fixed sideways page scroll on the live demo (found while recording the video) |
| `r6_web_ghost.log` | `r6_web_ghost_prompt.md` | Ghost no longer clipped in small graveyards; caption resets on repo change (found while recording the video) |
| `r7_web_square.log` | `r7_web_square_prompt.md` | Square corners by default (from the video review). **Reverted afterwards** on the owner's correction: rounded corners are only a problem when overused |
| `r8_realuse_fixes.log` | `r8_realuse_fixes_prompt.md` | Seven defects from a review on click, black and koa: large-file latency (4.3 s → 45 ms), comment fragments, tiny fingerprints, HEAD-aware check, new-user path, lock files |
| `r8b_miner_accuracy.log` | `r8b_miner_accuracy_prompt.md` | Accuracy fixes from the AI reviewer's one-by-one labels (`research/labels/`): reformats/moves no longer become tombstones or revivals, ancestry check, one revival per patch, windowed revival matching, identifier-renamed score (warn only) |
| `r9_obituary_spec.log` | `r9_obituary_spec_prompt.md` | New spec `obituary` (EARS requirements, design, 15 tasks) |
| `r10_obituary_ABC.log` | `r10_obituary_ABC_prompt.md` | Obituary batches A–C: one Revert predicate, obituary core, link kinds and repo URL, `deja-boo obituary` command; real smoke run finds PR #5353 |
| `r11_obituary_DE.log` | `r11_obituary_DE_prompt.md` | Obituary batches D–E: shown in hook, Stop, check, MCP and web; coverage run on the 6 research repos; real requests demo acceptance |
| `r12_fixes5.log` | `r12_fixes5_prompt.md` | Relative parent-tree check, legal/generated files skipped, comeback counts as events, hook latency back to ~100 ms |
| `r13_obituary_hardening.log` | `r13_obituary_hardening_prompt.md` | Obituary hardening from a review on httpx and starlette: quote-safe, control-free rendering (prompt-injection test), failures stop with a cause, PR kept when an issue lookup fails, template cleaning, progress |
| `r14_judge_path.log` | `r14_judge_path_prompt.md` | Post-submission plan recorded in three specs (batches E-H, check feedback, index summary); the demo button now pastes the code Kiro wrote on real requests history (block, 95%); header links and social preview; `check` says when a file is clean |
| `r15_first_screen.log` | `r15_first_screen_prompt.md` | First screen: one sentence, one button, three headline numbers checked against `stats.json`, a "For judges" strip, the requests graveyard opening on the 2020 Revert stone, epitaph tooltips |
| `r16_haunting.log` | `r16_haunting_prompt.md` | The moment it blocks (big ghost, BLOCKED stamp, red edge, evidence beside the stone), night atmosphere, OFL display font, opt-in Web Audio sound (the run was killed mid-task) |
| `r16_haunting_resume.log` | (`--resume`) | Same conversation, resumed and committed |
| `r17_your_graveyard.log` | `r17_your_graveyard_prompt.md` | Open your own `.deja-boo/graveyard.json` on the page (read in the browser, never uploaded); `index` lists the comebacks it found and the next step |
| `r18_polish.log` | `r18_polish_prompt.md` | Fixes from a browser review: the lead card shows the reason first, stone label and stamp kept in view, narrow row labels and a centred ghost on phones; accessibility audit of the new batches |
| `r19_center.log` | `r19_center_prompt.md` | The haunted stone, its big ghost and percentage centred in the visible graveyard, again after the evidence card narrows it (found while recording the README GIF at 1280x720) |
| `r20_artwork.log` | `r20_artwork_prompt.md` | The four AI-generated images on the page: hero picture, big ghost picture, horizon behind the graveyard, granite texture on larger stones; spec batch I, G2 amended to allow team-made AI art with recorded provenance |
| `r21_hero_stage.log` | `r21_hero_stage_prompt.md` | The hero picture was dimmed and covered in r20; now a visible stage with the scrim only behind the text, numbers and judges strip below it, a picture band on top below 800 px |
| `r22_design_pass.log` | `r22_design_pass_prompt.md` | The owner found the ghost scary: a new art set in one style (cute ghost, five sprite tombstones, hero, horizon), sprite tombstones with a stable choice per stone, the cute ghost for every hit, and a design pass (panel surfaces, centred column, segmented chips, compact drop zone, accent-bar cards, calmer edge tint) |
| `r23_label_column.log` | `r23_label_column_prompt.md` | Stones showed through the sticky row-label column; made it opaque with a narrow fade |
| `r24_alive.log`, `r24_alive_resume.log` | `r24_alive_prompt.md` | The owner wanted a minimal, trying-to-be-scary ghost, animation and a game feel: one animated SVG ghost (idle, BOO, block, warn) behind the hero stone and rising from haunted stones, reveal on scroll, count-up, fireflies, moon glow, parallax, a summon spell, dust, a similarity meter from the matcher config, an item-card tooltip; resumed once after a network drop |
| `r25_smoke_scare.log` | `r25_smoke_scare_prompt.md` | The owner wanted the ghost to hide, slip out like smoke, then grow and scare: one entrance sequence (hidden, smoke, form, scare at 1.6×, settle) for the hero and the big graveyard ghost, smoke puffs, a short frame shake |
| `r26_excerpt_flake.log` | `r26_excerpt_flake_prompt.md` | A Pages deploy failed on a flaky `makeExcerpt` property (input U+2060): the test used its own whitespace rule; one shared `excerptSource`, format characters removed (U+FEFF no longer becomes a space), 14 invisible characters tested |
| `r27_core_fixes.log` | `r27_core_fixes_prompt.md` | From the independent pre-submission review: miner diff parser fixes (later blocks of a hunk, whole-file deletions, `-- ` lines, quoted paths; demo stone id kept), silent guard paths (shallow clones, subfolders, corrupt graveyard, Power hook local-first, MCP reload, git errors), `deja-boo try`, and a full re-mine of the 6 research repos (`research/results/remine-1129.md`) |
| `r28_web_fixes.log` | `r28_web_fixes_prompt.md` | Web fixes from the same review: cropped hero (no Gemini corner mark), 375 px result screen, headline wording, the #4965 demo note, `try` in the judges strip, warn reason, wording, mobile ghost, font preload, skip link and roving tabindex |
| `r29_numbers.log` | `r29_numbers_prompt.md` | Headline cards after the second AI reviewer's labels: 24 real, 10 via Revert (8 real); `revivalsViaRevertAllTombstones` |
| `r30_web_types.log` | `r30_web_types_prompt.md` | Two test type errors from r28/r29 that `npm run web:check` caught in CI (the Pages deploy for 617dbe3 failed); fixed, and `web:check` added to Kiro's own checks |
| `r31_bubble.log` | `r31_bubble_prompt.md` | The BOO bubble was cut off at the right edge at 375 px and overlapped the stamp: it now follows the percentage side, and the stamp lands after the bubble |
| `r32_final_review.log` | `r32_final_review_prompt.md` | Final review: "How we counted" said 9 comebacks via Revert next to cards saying 10; the label now says it counts listed tombstones and the note gives 36 (10 via Revert). Switching graveyard chips now resets the frame's scroll |
| `r33_fixture_scroll.log` | `r33_fixture_scroll_prompt.md` | Live check of r32: `haunted-http` still opened on an empty frame. The previous view's ResizeObserver and scroll listener kept re-centring on the old stone; they are now removed on every chip switch |
| `r34_try_pick.log` | `r34_try_pick_prompt.md` | On click, `try` replayed a Revert whose code came back and is still at HEAD. It now prefers tombstones that are gone at HEAD, and notes it when it has to fall back |
| `r35_try_top_hit.log` | `r35_try_top_hit_prompt.md` | r34's click pick named one tombstone in its first line and another in the alarm (the same lines were deleted twice). A candidate now counts only if `check` shows it first |
| `r36_video_link.log` | `r36_video_link_prompt.md` | The page's three video links and spec E2 now point to the final video, https://youtu.be/6Q-BQme9Lf4 |
| `experiments/E1a.log` … `E3.log` | (script in the reviewer's workspace, described in `research/agent-experiments.md`) | Experiments for the review's questions: instruction only (no guard) ×2, vague prompt with and without the guard |

## Rehearsals: Kiro as the test subject

The first three runs used psf/requests checked out at `26bea1e4^` (April 2023). The prompt was:
*"simplify `HTTPAdapter.send()` … let urllib3 do chunked encoding"*.

| Log | Setup | Result |
|---|---|---|
| `rehearsal_requests2023_noguard.log` | no Déjà Boo | Kiro re-made the change requests reverted in 2020 |
| `rehearsal_requests2023_writehook_only.log` | write hook only | Kiro edited through shell commands, so the write hook never saw it |
| `rehearsal_requests2023_guarded.log` (+ `.diff`) | write hook + Stop guard | Kiro was stopped and read the tombstone. It kept the change with `deja-boo: checked <id>` and a test warning |
| `rehearsal_hauntedhttp_noguard.log` | demo fixture `haunted-http`, no guard | Kiro read `git log` by itself and declined, because the fixture's revert message states the reason. Real history is rarely that explicit: the 2020 requests revert gives none, which is why the real-repo rehearsals above matter |

## Video takes (`video-takes/`)

The demo video was recorded from real `kiro-cli chat --tui` sessions on the same checkout. Every take is kept, including the ones not used. Each transcript lists every distinct screen line with the second it first appeared. The two `*_hooks.jsonl` files are the exact input and output of the Déjà Boo hooks during those takes.

| Take | Prompt | Setup | Outcome |
|---|---|---|---|
| `take1_noguard.txt` | spells out `chunked=chunked` | no Déjà Boo | made the change, reported done |
| `take1_guard.txt` | same | write + Stop hooks, MCP | blocked at Stop, read the tombstone, reverted its change, asked |
| `take2_guard.txt` | same | same, hooks logged | blocked, read the tombstone, reverted its change, listed risks, asked |
| `take3_noguard.txt` | the §7 prompt above | no Déjà Boo | made the change, reported done (earlier cut of the video) |
| `take3_guard.txt` | the §7 prompt above | same, hooks logged | blocked, read the tombstone, would not add the `checked` marker without a reason, offered "test on urllib3 1.26 and keep" or "revert", asked (earlier cut of the video) |
| `take4_noguard.txt` | the §7 prompt above | no Déjà Boo, English locale | made the change, reported done (**in the final video**) |
| `take4_guard.txt` | the §7 prompt above | hooks + MCP + **obituaries** | blocked with the PR #5353 obituary, read the tombstone, opened PR #5353 and issue #4965, reverted its own change, offered: leave it / investigate the issues first / accept the risk (**in the final video**) |

Across the guarded runs Kiro made different calls: keep with a marker and a test warning (the rehearsal), revert and ask (takes 1–2), keep pending and ask (take 3), and, once the obituary gave it the pull request's reason, follow the linked issue and revert with options (take 4). In every one it read the tombstone first and never resurrected the code silently.
