# Re-mine after the pre-submission fixes (2026-11-29)

> **Update after this run (2026-11-29, reviewer).** This report is Kiro's output from run r27, kept as written. Since then: the 9 unlabelled comeback events were labelled by a second, separate AI reviewer (labels appended to `research/labels/revivals-new-hand.jsonl` with a `labeller` field), so the counts are 36 events: 24 real, 3 ambiguous, 9 false; via Revert 10: 8 real, 2 false. README, `CONFIRMED_REAL` (24) and the test were updated in r29, and `npm test` passes. Where this report says "to label by hand", read "to label one by one"; no human labelled them.

Run: Kiro CLI, core fixes (miner diff parser, guard paths, `deja-boo try`). Nothing here is hand-labelled; the labels in `research/labels/` were not changed, and no comeback below was labelled by me.

**Setup.** The 6 research clones in `../probe/repos/` at the same heads as before: axios 9f0f4ddf, httpie/cli 5b604c3, express 43fca52d, flask 49943b5a, got c196ad0, requests 3c7baaa0 (verified with `git rev-parse`). Each was indexed with `node dist/cli/main.js index <clone>` (default settings). Each clone's `.deja-boo/obituaries.json` was kept (checked by md5 before and after) and no network call was made. Then `npm run web:data -- <the 6 clones>` rebuilt `web/public/graveyards/*.json` and `web/public/stats.json`.

**"Before"** is the miner of the previous commit (355a67c), run the same way on the same clones. It reproduces the published numbers exactly: 5,146 tombstones, 354 alive at HEAD, 4,795 listed, 26 comebacks (20 on listed tombstones), 7 via Revert, 71 Reverts. **"After"** is the code of this run. Index time per clone: 5 to 14 s, express 30 s (13.6 s before; 5,701 commits, 1,692 tombstones).

**What changed in the miner** (code): later deletion blocks of one `@@` hunk no longer collide on one id; deleted files are mined under their old path; deleted lines that start with `-- ` are no longer taken for a file header; quoted and non-ASCII paths are read correctly. **No tombstone id was lost: all 5,146 earlier ids are still in the after graveyards, unchanged.** 2,429 ids are new: 789 are in files that the commit deleted, 1,640 are other blocks (mostly later blocks of a hunk).

## Before / after


### Commits walked

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 2,082 | 2,082 | +0 |
| httpie/cli | 1,690 | 1,690 | +0 |
| express | 5,701 | 5,701 | +0 |
| flask | 3,832 | 3,832 | +0 |
| got | 1,719 | 1,719 | +0 |
| requests | 4,884 | 4,884 | +0 |
| **total** | **19,908** | **19,908** | **+0** |

### Tombstones (all)

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 548 | 946 | +398 |
| httpie/cli | 555 | 743 | +188 |
| express | 1,176 | 1,692 | +516 |
| flask | 1,092 | 1,628 | +536 |
| got | 1,190 | 1,707 | +517 |
| requests | 585 | 859 | +274 |
| **total** | **5,146** | **7,575** | **+2,429** |

### Tombstones alive at HEAD

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 88 | 167 | +79 |
| httpie/cli | 34 | 49 | +15 |
| express | 42 | 55 | +13 |
| flask | 37 | 43 | +6 |
| got | 137 | 185 | +48 |
| requests | 16 | 19 | +3 |
| **total** | **354** | **518** | **+164** |

### Tombstones listed on the page (not alive at HEAD, or a Revert)

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 462 | 781 | +319 |
| httpie/cli | 521 | 694 | +173 |
| express | 1,134 | 1,637 | +503 |
| flask | 1,055 | 1,585 | +530 |
| got | 1,053 | 1,522 | +469 |
| requests | 570 | 841 | +271 |
| **total** | **4,795** | **7,060** | **+2,265** |

### Reverts (tombstones whose cause starts with revert)

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 26 | 31 | +5 |
| httpie/cli | 1 | 1 | +0 |
| express | 13 | 13 | +0 |
| flask | 4 | 5 | +1 |
| got | 2 | 4 | +2 |
| requests | 25 | 40 | +15 |
| **total** | **71** | **94** | **+23** |

### Reverts with a written reason: a PR or issue link in the commit message (without obituaries)

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 25 | 30 | +5 |
| httpie/cli | 0 | 0 | +0 |
| express | 3 | 3 | +0 |
| flask | 1 | 1 | +0 |
| got | 1 | 3 | +2 |
| requests | 7 | 7 | +0 |
| **total** | **37** | **44** | **+7** |

### Reverts with a written reason: a link, or obituary text from GitHub (with obituaries)

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 25 | 30 | +5 |
| httpie/cli | 1 | 1 | +0 |
| express | 10 | 10 | +0 |
| flask | 2 | 2 | +0 |
| got | 1 | 3 | +2 |
| requests | 18 | 20 | +2 |
| **total** | **57** | **66** | **+9** |

### Comeback records, all tombstones (revival records, merge artifacts excluded)

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 5 | 5 | +0 |
| httpie/cli | 0 | 0 | +0 |
| express | 12 | 17 | +5 |
| flask | 2 | 3 | +1 |
| got | 5 | 9 | +4 |
| requests | 5 | 30 | +25 |
| **total** | **29** | **64** | **+35** |

### Comeback records, listed tombstones

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 3 | 3 | +0 |
| httpie/cli | 0 | 0 | +0 |
| express | 12 | 14 | +2 |
| flask | 2 | 3 | +1 |
| got | 1 | 4 | +3 |
| requests | 4 | 28 | +24 |
| **total** | **22** | **52** | **+30** |

### Comebacks as events (one per patch), all tombstones (the number the stats strip calls `revivalsAllTombstones`)

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 4 | 4 | +0 |
| httpie/cli | 0 | 0 | +0 |
| express | 10 | 12 | +2 |
| flask | 2 | 3 | +1 |
| got | 5 | 7 | +2 |
| requests | 5 | 10 | +5 |
| **total** | **26** | **36** | **+10** |

### Comebacks as events, listed tombstones (`stats.revivals`)

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 3 | 3 | +0 |
| httpie/cli | 0 | 0 | +0 |
| express | 10 | 11 | +1 |
| flask | 2 | 3 | +1 |
| got | 1 | 2 | +1 |
| requests | 4 | 8 | +4 |
| **total** | **20** | **27** | **+7** |

### Comebacks via Revert, events, all tombstones

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 2 | 2 | +0 |
| httpie/cli | 0 | 0 | +0 |
| express | 2 | 2 | +0 |
| flask | 0 | 1 | +1 |
| got | 0 | 0 | +0 |
| requests | 3 | 5 | +2 |
| **total** | **7** | **10** | **+3** |

### Comebacks via Revert, events, listed tombstones (`stats.revivalsViaRevert`)

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 2 | 2 | +0 |
| httpie/cli | 0 | 0 | +0 |
| express | 2 | 2 | +0 |
| flask | 0 | 1 | +1 |
| got | 0 | 0 | +0 |
| requests | 3 | 4 | +1 |
| **total** | **7** | **9** | **+2** |

### Comebacks via Revert, records, all tombstones

| repo | before | after | change |
|---|---:|---:|---:|
| axios | 3 | 3 | +0 |
| httpie/cli | 0 | 0 | +0 |
| express | 2 | 3 | +1 |
| flask | 0 | 1 | +1 |
| got | 0 | 0 | +0 |
| requests | 3 | 9 | +6 |
| **total** | **8** | **16** | **+8** |


### The two counts the page shows

| | before | after |
|---|---:|---:|
| express, tombstones listed | 1,134 | 1,637 |
| requests, tombstones listed | 570 | 841 |

`web/public/stats.json` now says: 7,575 tombstones, 7,060 listed, 36 comebacks counting all tombstones (27 on the listed ones), 10 via Revert (9 on the listed ones), median gap of the listed comebacks 107 days (111 before). The 3 MB limit per graveyard file still holds (largest: express, 2,930 KB).

### Demo stone

| | before | after |
|---|---|---|
| id | `a36a5b61502a63ed9b4b2b875e7420e118a72156` | `a36a5b61502a63ed9b4b2b875e7420e118a72156` (unchanged) |
| in the requests graveyard | yes | yes |
| similarity of the demo snippet (`web/src/demo-snippet.ts`) to it | 0.9545 | 0.9545 |
| level | block | block |

A test (`web/src/real-history.test.ts`, skipped without the clone at 3c7baaa0) re-mines requests and checks all three.

## Comeback records that are new or differ from the labelled sets

For you to label by hand. "Labelled sets" = `research/labels/revivals-50-hand.jsonl` and `revivals-new-hand.jsonl`; a record is matched on repo, death commit, revival commit and path. Records after: 66 (64 counted + 2 merge artifacts); before: 31 (29 + 2). **No record that is labelled in those files has disappeared**, and none changed except the one marked CHANGED. Status: NEW = not in the labelled sets and not in the before-miner output; "same record before" = already reported by the before miner but not in the labelled sets; CHANGED = a labelled key whose tombstone id or values differ from before. "in true-readds-21" = the revival is one of the 21 independently found re-additions in `research/labels/true-readds-21.jsonl` (so it is already labelled as a real re-addition there).

| tombstone id | repo | path | death commit | died | revival commit | back | via Revert | merge artifact | status | in true-readds-21 |
|---|---|---|---|---|---|---|---|---|---|---|

| `39a634a4059296b6d190a728aadf8791a8793eac` | axios | `index.d.ts` | 08119634 | 2023-01-06 | c44d2f23 | 2024-12-04 | yes | no | same record before | no |
| `74dd5a5ad4e3b40e945ed667155713b7279e63df` | express | `support/bench` | 04f06824 | 2012-04-11 | 85fc586e | 2012-04-25 | no | no | NEW | no |
| `bcd07e08e26827ab8745605b7de35a49a2d17dd1` | express | `lib/response.js` | 96e4014a | 2012-07-03 | 214f913b | 2012-07-24 | no | yes | same record before | no |
| `1c09594262924f5f99a555b4afb0e09e389ca6e3` | express | `test/app.options.js` | 2bba69f6 | 2012-08-28 | c3bd65ed | 2013-07-16 | yes | no | NEW | no |
| `31b55dd1c8ad8936324e821d091103cbc62de5a5` | express | `examples/route-separation/views/posts/index.ejs` | 8e12dd9c | 2012-10-07 | 245fa894 | 2017-03-17 | no | no | NEW | no |
| `d74327d7385d74b72a45c647729426ded651dc01` | express | `examples/route-separation/views/users/view.ejs` | 8e12dd9c | 2012-10-07 | 245fa894 | 2017-03-17 | no | no | NEW | no |
| `80f3b2507e00e117207fb5f7200c61717ab92fc0` | express | `.github/workflows/ci.yml` | e9bcdd39 | 2024-04-11 | 088856c3 | 2024-07-25 | no | no | NEW record, key seen before (other tombstone) | yes |
| `98a7e715033897489c32e796ad3edccbdba50560` | express | `.github/workflows/ci.yml` | e9bcdd39 | 2024-04-11 | 088856c3 | 2024-07-25 | no | no | same record before | yes |
| `a8fb14da20d2b80ec7f1224f3e95e21a1bca05c5` | express | `.github/workflows/ci.yml` | e9bcdd39 | 2024-04-11 | 088856c3 | 2024-07-25 | no | no | same record before | yes |
| `9a8eb030e91ff6cb701dd4d37ef7067a35de6321` | flask | `README` | fb6dee36 | 2013-01-24 | b89af663 | 2013-05-14 | yes | no | NEW | no |
| `bc33c070bf3443fe0558263ccb13599a408b0bfa` | flask | `flask/helpers.py` | 8458cc5c | 2016-06-02 | 71e10be2 | 2016-08-26 | no | no | same record before | yes |
| `2bc183be0e2e196abd77f7b65bbf832254e9f670` | got | `test/_server.js` | ef2c114f | 2015-10-25 | b60f955c | 2016-01-07 | no | no | NEW | no |
| `a6a4075abb2a18dad06057e9072040d1dbabdd06` | got | `test/_server.js` | ef2c114f | 2015-10-25 | b60f955c | 2016-01-07 | no | no | NEW | no |
| `c5a66eb37de9f32a2c7de658b8d07f11bc8f790f` | got | `test/merge-instances.ts` | 0a79ccbe | 2019-03-21 | 8cc6e03d | 2019-04-02 | no | no | CHANGED | no |
| `e375577399eda82c68bbf04f937f55aea40db8cd` | got | `source/core/index.ts` | b9334769 | 2026-02-23 | 27c2658f | 2026-09-19 | no | no | NEW | no |
| `0f44864b12c7508ff5e93cccf19a101d224f439d` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `31789f0f3db02f7516924a6824c9dcd7983abfcc` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `32f8ccf99aae4388aeea0f1288d6eb3e8f20379a` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `36b17fe0baf23ae004ee8a1d25a47ca9915574fc` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `3eaa0c03f5089076ef104be61d313c919907f218` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `459fcd8d1ae91cce0feb85265f07bdbb6a5e9302` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `6f92d3000be4e21e07dd1e7558800915cf1bc9b9` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `713677d4655e7436b815d5df5f973918b9327e1a` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `7cbdd907b85d3f6c632b20ff99ab6dc2af0dcac2` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `832169ed157cd9a8e4d570d58e418143dcbcd379` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `9ceea91d31a00ec08063c84faae3f179673cd0b6` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `bee8c97f337bd990ebac68dac5c04c1b177ad6d8` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `c16c1f4a332b312e7848a7903dce2dc5fbf232c8` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `c2718691e840c5b881dfa480ae132a6febf7f250` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `c90a713ad87fcae9a5bb90994899fc328415203a` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `ec120e61e0e1d1abc3a9f2a4e454f247c8d21e8c` | requests | `requests/structures.py` | 5172d24e | 2011-05-14 | e5fc88ad | 2012-08-20 | no | no | NEW | yes |
| `d64dbe8f829e1d5ba855668b46127b7eb6f0cf0d` | requests | `tests/unit/test_requests_api.py` | 0b475dd6 | 2011-10-01 | e9f94e69 | 2011-10-10 | no | no | NEW | no |
| `df8b000bd44b33557d83ee515a1f25c7e14f592f` | requests | `tests/integration/test_requests.py` | 0b475dd6 | 2011-10-01 | e9f94e69 | 2011-10-10 | no | no | NEW | no |
| `2952683e0f418edee82dc966f2fc6810cbe42362` | requests | `test_requests.py` | e84a7c7e | 2012-01-22 | 82cce021 | 2012-12-17 | no | no | NEW | no |
| `bf57314e7e5cd2901ba7144390da9025f2c278ed` | requests | `requests/utils.py` | 06e4971f | 2012-04-04 | a7da521a | 2012-04-23 | no | yes | same record before | no |
| `2f7d01e152eee7fd7c312e4a4fd750c218f30dcd` | requests | `_azure-pipelines/template-linux.yml` | 086655e4 | 2018-11-09 | 0dd47525 | 2018-12-10 | yes | no | NEW | no |
| `9cb1ed63a5d17b6ec0c2d4fb6ed3be9205851a7d` | requests | `_azure-pipelines/template-windows.yml` | 086655e4 | 2018-11-09 | 0dd47525 | 2018-12-10 | yes | no | NEW | no |
| `ce3d78dcaae170a14faaf0b08045fa3bf00ebce0` | requests | `appveyor.yml` | c15d2b69 | 2018-11-13 | 0dd47525 | 2018-12-10 | yes | no | NEW | no |
| `af3020141c4fd0a79d55baf3c39e4b167a9953c3` | requests | `.travis.yml` | 3da2f102 | 2018-11-13 | 0dd47525 | 2018-12-10 | yes | no | NEW | no |
| `a5b99f99e20e965442712acdd41693c259ac73b4` | requests | `_appveyor/install.ps1` | d911f278 | 2018-11-13 | 0dd47525 | 2018-12-10 | yes | no | NEW | no |
| `7abab7e3b9beb20562d863c194f752e377f6be01` | requests | `src/requests/adapters.py` | 9a40d127 | 2024-05-15 | 90fee087 | 2025-06-13 | yes | no | NEW | no |

## Matching evaluation, re-run on the new graveyards

Only the scripts that read the mined graveyards were re-run, with the same seed (20261124), on `/tmp/before` (before miner) and `/tmp/after` (after miner), clones as above. I did not rewrite `research/matching-eval.md`. **The before column is a re-run today; it is not the published text.** The published section 10 (1,745 watched tombstones with at least 8 lines, 504 replayed writes) does not reproduce from the current clones and the previous miner (1,738 tombstones, 485 writes). I did not find out why; the ordinary-commit sample depends on the tombstone set, so the two replays are not the same commits. Compare the before and after columns of this table with each other, not with the section.

### `research/scripts/rename-eval.mjs` (shipped scoring: p = 0.2, floor 0.3)

Share of mutated copies of watched tombstones (at least 8 lines) scoring at or above warn (0.5) and block (0.7) against their own tombstone:

| | before warn | after warn | before block | after block |
|---|---:|---:|---:|---:|
| watched tombstones with >= 8 lines | 1,738 | 2,936 | 1,738 | 2,936 |
| rename 1 identifier | 99.1% | 99.3% | 98.4% | 98.5% |
| rename 2-4 identifiers | 91.6% | 93.2% | 86.2% | 89.2% |
| reorder statements (2 swaps) | 95.5% | 95.7% | 79.3% | 80.0% |
| rename 2-4 + reorder | 77.1% | 80.1% | 48.5% | 54.3% |
| drop ~20% of lines | 84.6% | 84.7% | 53.6% | 53.4% |
| raw score only, rename 2-4 identifiers | 74.7% | 78.9% | 41.3% | 48.2% |
| **false alarms: unrelated tombstone pairs at warn** | **0 of 1,738 (0.0%)** | **0 of 2,936 (0.0%)** | 0 | 0 |

Ordinary commits replayed like the write hook (50 random non-restore commits per repo):

| | before | after |
|---|---:|---:|
| file writes replayed | 485 | 468 |
| writes with an alarm, raw score only | 3 (0.6%) | 6 (1.3%) |
| writes with an alarm, shipped scoring | 3 (0.6%) | 7 (1.5%) |
| alarms, shipped scoring | 4 | 14 |
| renamed-only hits that reached block | 0 | 0 |

The 7 writes with an alarm after (shipped scoring): express 3cf7b2e3 `test/req.auth.js` (2 alarms at 0.50); flask da6d075d `.github/workflows/publish.yaml` (0.58, renamed); got f23f3501 `source/normalize-arguments.js` (0.80); requests 26bea1e4 `requests/adapters.py` (0.95 to tombstone 24bcb9ea); requests d63e94f5 `src/requests/__init__.py` (0.80 renamed, two at 0.56 and 0.55), `src/requests/_internal_utils.py` (0.60) and `src/requests/adapters.py` (24bcb9ea 0.95 and four more). Commit 26bea1e4 is the 2023 re-landing of the chunked-upload change that `matching-eval.md` section 7 describes, so that alarm is on a real comeback, not a false one; I did not judge the others. The sample is drawn from a different tombstone set, so the rise from 0.6% to 1.5% mixes a different sample with the new tombstones. Rerun with `node research/scripts/rename-eval.mjs <graveyard dir> <clones dir>`.

### `research/scripts/label-eval.py` (recall against the hand labels)

| | before | after |
|---|---|---|
| `revivals-50-hand.jsonl`: real kept / false dropped / ambiguous kept | 16/20, 26/27, 1/3 | 16/20, 26/27, 1/3 |
| `revivals-new-hand.jsonl`: real kept / false dropped / ambiguous kept | 3/3, 7/10, 1/1 | 3/3, 7/10, 1/1 |
| both files: real kept / false dropped | 19/23, 33/37 | 19/23, 33/37 |
| true re-additions found (`true-readds-21.jsonl`) | 14/21 | **15/21** |
| revival records / events / records not in any label file | 29 / 26 / 1 | 64 / 36 / 17 |

The extra re-addition found is requests 5172d24e to e5fc88ad `requests/structures.py`: the mined hunk had several blocks and only the first survived before. The 6 still missed: axios 14ede9e1 to 7fa69152, d660e29c to 6b9b05b9, bdf493cf to abf95418; express 50b5fa8b to cc56c63f; requests bb16fe81 and 7229dbe0 to e9f94e69.

### `research/scripts/event-labels.py` (events by hand verdict; the script only counts)

| | before | after |
|---|---|---|
| comeback events | 26 | 36 |
| real / ambiguous / false / unlabelled | 20 / 2 / 4 / 0 | 21 / 2 / 4 / **9** |
| via Revert | 7 (7 real) | 10 (7 real, **3 unlabelled**) |

The 9 unlabelled events are the ones to label by hand. The 3 unlabelled Reverts are: flask fb6dee36 to b89af663 (`README`, `Revert "update README to markdown"`), requests 086655e4 / c15d2b69 / 3da2f102 / d911f278 to 0dd47525 (`revert azure pipeline changes`, one event) and requests 9a40d127 to 90fee087 (`Revert caching a default SSLContext (#6767)`). The "21 real" is one more than before only because `true-readds-21.jsonl` already labelled the requests structures.py re-addition. The README line and `CONFIRMED_REAL` in `web/src/first-screen.ts` are not updated (see below).

### `research/scripts/tombstone-noise.mjs`

Tombstones whose fingerprint is still at least 95% inside the files the death commit touched: 98 of 5,146 (1.9%) before, 166 of 7,575 (2.2%) after; at 90%: 405 (7.9%) before, 579 (7.6%) after.

### Not re-run

`label-containment.mjs` (needs graveyards of the old miner) and `revival-margin.mjs` (needs graveyards mined with `--alive-margin=-1`) set thresholds, not published rates; I did not touch any threshold. `obituary-eval.mjs --coverage` numbers are in the Reverts rows above.

## Test status

`npm test` has 1 failing test, on purpose: `web/src/first-screen.test.ts` "match the README Why-it-matters line". It checks that README.md contains `<comebacks> comebacks, <CONFIRMED_REAL> confirmed real by a reviewer`, `all <viaRevert> via Revert are real` and `<commits> commits` against `stats.json`. The data now says 36 comebacks and 10 via Revert; README still says 26 and 7. I did not edit README.md and did not loosen the test. It passes again when README and `CONFIRMED_REAL` carry the numbers you settle on after labelling. The other 848 tests pass (run twice).
