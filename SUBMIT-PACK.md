# Night Shift submit pack — ready to paste (deadline 24 Dec 2026 01:29 WIB)

- Project name: Night Shift Crew
- Repo: https://github.com/revan997/nightshift-crew
- Run log: https://github.com/revan997/nightshift-crew/tree/main/run-log
- SonarQube Cloud: https://sonarcloud.io/project/overview?id=revan997_nightshift-crew
  (org revan997 imported repo, Automatic Analysis done, 0 issues — memory 22 Dec; verify gate green in browser before submit)
- Demo video: demo/demo-final.mp4 (175 s, ≤3:00) — upload YouTube unlisted, paste URL here: VIDEO_URL=https://youtu.be/UArOnY2PWlk (unlisted, channel Card Price Clips @VanoHunter)
- Description: Omega crew scout(tool)->analyst(agent)->verify(tool)->reviewer(agent)
  triaging open GitHub issues, watching npm dependency drift, writing a morning
  report with Binance public-data TA. Checkpoint before every superstep =
  pull-the-plug resume (kill -9 drill verified, finished steps not repeated).
  Pass every 15 min for 6 unattended hours, heartbeat every 5 min, watchdog
  auto-restarts and pushes evidence hourly.

## Run evidence
- Attempt 1: 21 Dec 22:13 WIB start, 6 passes succeeded, launcher died ~23:41 WIB
  (last heartbeat 2026-12-21T16:41Z). Archived run-log/attempt1/, runs/attempt1/.
- Fresh run: started 2026-12-22T14:55:11Z (21:55 WIB), PID 17713, pass-01
  succeeded, planned end 2026-12-22T20:55:11Z (23 Dec 03:55 WIB).
  Watchdog PID 18166 checks every 5 min, restarts from state if dead,
  commits/pushes hourly and at shift_complete.
- SUBMIT ONLY after shift_complete in run-log/shift.jsonl (span ≥6 h) and final push.

## Feedback (paste)
Tirion worked: one-command install, signed releases, doctor diagnostics useful,
headless --prompt fits automation. Tirion broke/missing: no free hosted model,
first run stops at "no provider is configured"; group-writable home refused
without TIRION_HOME hint. Omega worked: cookbook 39 checkpoint/resume maps to
pull-the-plug; keyless providers make it testable without spend. Omega missing:
workspace vs published package names easy to mix up; OMEGA_WORKFLOW_TOOL_JOURNAL_ABSENT
every pass, tool journal wiring not obvious.

## Browser steps for parent (generic subagent cannot live-browser)
1. Upload demo/demo-final.mp4 YouTube unlisted (Fakta Misteri), record URL.
2. Sonar gate VERIFIED Passed on main 22 Dec 22:03 WIB, 2 issues, analysis 21:58 commit 0bd76e71.
3. wemakedevs.org/hackathons/nightshift login vanohunter -> Submit project,
   paste fields above + feedback. Optional X/LinkedIn social links.
4. Screenshot confirmation; report repo+Sonar+video+confirmation.
Tirion provider: free key signup (Gemini/Groq/OpenRouter, no card) needs browser;
Ollama impossible here (773 MiB RAM available). Do not claim built-with-Tirion
beyond installed+doctor until a real Tirion session edits the repo.

## Tirion status update 22 Dec 2026 ~22:20 WIB
- User created a free Gemini API key and filled the secure card (tirion-nightshift).
- Surrogate credential piped to `tirion auth set google`; auth status google = ok stored (User); providers show google status ok.
- Provider selection: TIRION_BUILD_PROVIDER_PROFILE=google resolves provider google (model gemini-4-neon).
- `tirion --prompt` session sess_e007762748fe3b20 FAILED: Couldn't reach provider, request to generativelanguage.googleapis.com streamGenerateContent timed out, gave up after 2 reconnect attempts over 66s. Egress approval timed out; not retried without user approval.
- Honest claim remains: Tirion installed + doctor + provider configured, no completed model session yet.

## Tirion status update 22 Dec 2026 ~22:40 WIB — REAL SESSION SUCCEEDED
- User supplied Gemini API key; parent set it directly via `TIRION_HOME=/tmp/tirion-home tirion auth set google` (key value never recorded here).
- Test prompt with gemini-3.5-flash replied TIRION_OK, session sess_c32afe47ebfa8fe7, 13s. (gemini-2.5-flash unavailable to new users.)
- Real Tirion edit session sess_fffd077c297baa75 (gemini-3.5-flash): read src/chore.mjs + test/chore.test.mjs, ran npm test, applied patch adding edge-case assertion `assert.equal(ema([], 9), null);` to test/chore.test.mjs. Session hit the 300s wrapper timeout during high-demand retries after the patch; change verified locally: npm test 6 pass, 0 fail.
- Commit with this change is the Tirion-built evidence; link it in the WeMakeDevs entry edit.

## Attempt3/4 update 23 Dec 2026 10:12 WIB
- Attempt3 (start 23 Dec 03:58 WIB) DIED after pass-03 04:18 WIB, 3 passes,
  span ~20m <6h; watchdog also dead (VM restart). Archived honestly to
  run-log/attempt3 + runs/attempt3. NOT a 6h completion.
- Attempt4 fresh start 2026-12-23T03:12:22Z (10:12 WIB), planned end
  2026-12-23T09:12:22Z (16:12 WIB), pass-01 succeeded, watchdog PID 21552
  (5-min checks, hourly evidence push, final commit+push on shift_complete).
- Entry already submitted 22 Dec 22:09 WIB; edit it only after attempt4
  shift_complete with span >=6h is pushed. Deadline 24 Dec 01:29 WIB.

## Attempt4/5 update 23 Dec 2026 16:21 WIB
- Attempt4 (start 23 Dec 10:12 WIB) DIED after pass-04 10:53 WIB, 4 passes,
  span ~41m <6h, no shift_complete; launcher+watchdog dead at 16:20 check.
  Archived honestly to run-log/attempt4 + runs/attempt4. NOT a 6h completion.
- Attempt5 fresh start 2026-12-23T09:21:31Z (16:21 WIB), planned end
  2026-12-23T15:21:31Z (22:21 WIB), pass-01 succeeded, watchdog running
  (5-min checks, hourly evidence push, final commit+push on shift_complete).
- Entry already submitted 22 Dec 22:09 WIB; edit it only after attempt5
  shift_complete with span >=6h is pushed. Deadline 24 Dec 01:29 WIB.

## Attempt5 FINAL 23 Dec 2026 22:26 WIB — honest close, NOT 6h
- Attempt5 start 2026-12-23T09:21:31Z (16:21 WIB), planned end 22:21 WIB.
- 4 passes succeeded (night-pass-01..04), last pass finished
  2026-12-23T09:57:08Z (16:57 WIB), last heartbeat 10:02:08Z (17:02 WIB).
- Launcher + watchdog dead at 22:26 WIB check; NO shift_complete line.
  Span proven by log = ~41 min, <6h. Do NOT claim a 6-hour completion.
- Final evidence pushed to origin/main as-is before deadline 24 Dec 01:29 WIB.
- Entry edit must state these numbers + link run-log/shift.jsonl.
