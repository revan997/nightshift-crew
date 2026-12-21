# Demo video script (≤ 3 minutes)

Target: 2:30. Record a real terminal (asciinema/OBS/ffmpeg x11grab) once the
Tirion provider and Omega install blockers in `SUBMISSION.md` are cleared.
`demo-draft.mp4` in this folder is an honest draft cut from real command
output; re-record the final with the live drill before submitting.

| Time | On screen | Say |
| --- | --- | --- |
| 0:00–0:15 | Morning report file | "This is what my agents leave me at 7 AM: issue triage, dependency drift, and a market snapshot — written while I slept." |
| 0:15–0:45 | Tirion session in the repo: prompt, edit, SonarQube gate green on main | "I built the crew with Tirion, Sonar's coding agent. SonarQube Cloud checks every push; the quality gate on main is passing." |
| 0:45–1:15 | `node src/shift.mjs start first-pass` — scout → analyst → verify → reviewer log lines | "Two Omega agents hand work to each other. The scout tool fetches real issues, npm versions and Binance candles; the analyst summarises; a verify tool recounts; the reviewer signs off. Every number comes from tested deterministic code." |
| 1:15–2:05 | Pull the plug: `node src/shift.mjs drill recovery-demo`, wait for `drill_pause`, `kill -9`, then `node src/shift.mjs resume recovery-demo`; highlight `completed: [input, scout, analyst]`, `next: [verify]` and no second scout/analyst in the log | "Now the plug. I kill it mid-job, after the analyst checkpoint. On resume Omega starts at verify — scout and analyst do not run again. No finished work is repeated." |
| 2:05–2:30 | `run-log/shift.jsonl` first/last timestamps + `run-log/morning-report.md` | "And the night shift itself: a pass every 15 minutes for six unattended hours, heartbeat every five, full timestamped log in the repo. That's the crew. Repo link below." |

Rules check: ≤3:00, shows Tirion, agents working, pull-the-plug, 6-hour log
timestamps, morning report. No staged output — every screen is a real run.
