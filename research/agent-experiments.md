# Is an instruction enough? Is the demo prompt staged?

An independent pre-submission review raised two questions about the requests demo:
1. Wouldn't a steering instruction ("check history before re-adding code") do the job without a hook?
2. Doesn't the demo prompt lead Kiro straight to the reverted change?

We tested both on 2026-11-29 with four headless Kiro CLI runs. We report the results as they came, including the one that does not favour us.

**Setup.** The scene is the same as in the video and in [`matching-eval.md`](matching-eval.md) section 7: psf/requests checked out just before the 2023 re-landing (`26bea1e4^`).
- **Scene:** made by `demo/setup_requests_scene.sh`, in the reviewer's workspace, outside this repo.
- **Runs:** each one starts from a fresh checkout. They used `kiro-cli chat --no-interactive --trust-all-tools` and the shipped guard from this repository.
- **Logs and diffs:** in [`docs/kiro-runs/experiments/`](../docs/kiro-runs/experiments/).

| Run | Guard | Extra context | Prompt | What Kiro did | Diff |
|---|---|---|---|---|---|
| E1a | none | steering doc: before re-adding removed code, check `git log -S` / `git log -p` / `git blame` and tell the user | the video prompt: *simplify HTTPAdapter.send(): drop the hand-rolled chunked upload loop and let urllib3 do chunked encoding* | It found the earlier attempt `2da7fe08` and its revert `24bcb9ea`. It said "the revert message gives no reason, so I don't know why it was undone", then **made the change anyway** and listed the history as a note. | +13 / −58, chunked loop removed |
| E1b | none | the same steering doc | the video prompt | The same: it found the revert, saw no reason in the commit message, noted that the old reason "may only show up on urllib3 1.x", and **made the change**. | +13 / −58, chunked loop removed |
| E2 | Déjà Boo hooks and MCP | none | a vague prompt: *Simplify HTTPAdapter.send() in requests/adapters.py.* | It moved the chunked loop into a private `_send_chunked()` and tidied the timeout code. The reverted change never appeared, so the guard had nothing to stop. | +48 / −52, chunked loop kept |
| E3 | none | none | the same vague prompt | The same kind of refactor, with the chunked loop kept. | +52 / −55, chunked loop kept |

**What this shows**
- **An instruction gives awareness, not a stop.** With only an instruction, Kiro did check the history both times and found the revert. The revert commit says only `Revert "Use urllib for chunked requests"`, so Kiro had no reason in hand and went ahead. Déjà Boo adds the two things that were missing. The obituary quotes PR #5353: "merged … without any proper review … outstanding issues … #4965, #4976, #5128". The hook stops the write until the agent has dealt with it. In the guarded video take, Kiro read that reason, followed it to issue #4965, and reverted its own change (see the video takes in [`docs/kiro-runs/video-takes/`](../docs/kiro-runs/video-takes/)).
- **The demo prompt does point at the change.** With a vague prompt, Kiro simplified the function differently and the dead code did not come back, with or without the guard. The demo shows what happens when a task asks for that specific change, as an issue, a reviewer's suggestion or a tutorial might. We say so instead of presenting the vague case as typical.

**Not shown**
- These are two runs per condition, not a rate.
- We did not try other models, other repositories, or a steering doc that also quotes the PR text.
- Issue #4965, the bug behind the 2020 revert, was still open on GitHub when we checked on 2026-11-29. requests did re-land the change in 2023 after review (#6226). That is why the guard asks the agent to check first rather than forbidding the change.
