# Night Shift Crew

A small team of [Omega](https://github.com/future-agi/omega) agents that takes
the boring developer chore nobody wants at 3 AM: **triage open GitHub issues,
watch dependency drift, and write the morning report** — with a crypto
technical-analysis snapshot (EMA/RSI from Binance public data) as context.
Built for the WeMakeDevs × Sonar × Future AGI **Night Shift** hackathon
(17–23 Dec 2026) with [Tirion](https://github.com/tirioncode/tirion), Sonar's
coding agent, and checked by SonarQube Cloud.

## The crew

| Step | Who | Job |
| --- | --- | --- |
| `scout` | tool | Fetches open issues (GitHub public API), latest npm versions for the Omega packages, and 1h candles (Binance `data-api.binance.vision`, keyless). Partial failures become report lines, not a dead shift. |
| `analyst` | Omega agent | Summarises the scout facts: triage priorities, dependency drift, market trend. Copies numbers exactly. |
| `verify` | tool | Recounts the scout's claims (issues / outdated deps / market symbols). |
| `reviewer` | Omega agent | Checks the analyst against the facts and verification counts, ends with the one morning action. |

Every number comes from deterministic code in `src/chore.mjs` (unit-tested);
the agents' wording is commentary on top of facts, never a source of them.

## Crash safety (pull the plug)

Omega checkpoints after every superstep. `src/agents.mjs` writes each
checkpoint to `runs/<id>/checkpoint.json` (temp file + rename) **before** the
next step starts, following Omega cookbook 39 (crash-safe workflow). Kill the
process mid-job, resume with the same run id, and finished steps are not
repeated — the log shows `completed: [input, scout, analyst]`,
`next: [verify]`, and the resumed run starts at `verify`.

## Run it

Requires Node.js ≥ 22.18. No API key, no account, no cost by default.

```bash
npm install

# One pass (writes runs/first-pass/{events.jsonl,checkpoint.json,morning-report.md})
node src/shift.mjs start first-pass future-agi/omega

# Pull-the-plug drill: pauses after the analyst checkpoint for 120 s.
# Kill it (Ctrl+C or kill -9), then resume — scout/analyst do not re-run.
node src/shift.mjs drill recovery-demo future-agi/omega
node src/shift.mjs resume recovery-demo future-agi/omega

# The unattended night shift: a pass every 15 minutes for 6 hours,
# heartbeat lines every 5 minutes, evidence in run-log/shift.jsonl
SHIFT_HOURS=6 INTERVAL_MIN=15 npm run overnight

npm test
```

## Model choice (honest)

- Default: a **keyless deterministic provider** (Omega's `scriptedModel`)
  whose replies are formatted only from the scout facts. It does not think;
  it formats. This keeps the shift free and reproducible anywhere.
- Real local model: install [Ollama](https://ollama.com), pull a model, then
  `NIGHT_MODEL=ollama:qwen2.5:3b node src/shift.mjs start first-pass`.
  The analyst/reviewer then run on that model via Omega's
  `chatCompletionsModel` against Ollama's OpenAI-compatible endpoint.

## Configuration

See `.env.example`: `NIGHT_REPO`, `NIGHT_SYMBOLS`, `NIGHT_MODEL`,
`OLLAMA_BASE_URL`, optional `GITHUB_TOKEN` (raises the GitHub rate limit;
never commit it).

## Layout

- `src/chore.mjs` — pure triage/TA/drift logic + deterministic wording
- `src/tools.mjs` — read-only fetchers for GitHub, npm, Binance public data
- `src/agents.mjs` — Omega workflow, checkpoint saver, structured JSONL log
- `src/shift.mjs` — CLI: `start` / `drill` / `resume`
- `src/overnight.mjs` — 6-hour unattended launcher with heartbeat + state
- `run-log/` — the unattended run evidence (`shift.jsonl`, morning report)
- `demo/` — demo video script and recording

## License

MIT — see `LICENSE`.
