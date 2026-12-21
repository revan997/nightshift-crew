// The unattended night shift: one Omega pass every INTERVAL_MIN minutes for
// SHIFT_HOURS hours, heartbeat lines in between, state on disk so a killed
// launcher resumes its pass numbering instead of starting the night over.
//
//   SHIFT_HOURS=6 INTERVAL_MIN=15 node src/overnight.mjs
//
// Logs land in run-log/ (committed to the repo as the 6-hour evidence) and
// each pass keeps its own runs/<id>/ folder with checkpoint + report.
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runPass } from "./agents.mjs";

const SHIFT_HOURS = Number(process.env.SHIFT_HOURS ?? 6);
const INTERVAL_MIN = Number(process.env.INTERVAL_MIN ?? 15);
const REPO = process.env.NIGHT_REPO ?? "future-agi/omega";
const LOG_DIR = "run-log";
const STATE_FILE = join(LOG_DIR, "shift-state.json");
mkdirSync(LOG_DIR, { recursive: true });

function shiftLog(event) {
  const line = JSON.stringify({ ts: new Date().toISOString(), pid: process.pid, ...event });
  appendFileSync(join(LOG_DIR, "shift.jsonl"), `${line}\n`);
  console.log(line);
}

function loadState() {
  if (existsSync(STATE_FILE)) return JSON.parse(readFileSync(STATE_FILE, "utf8"));
  const startedAt = new Date().toISOString();
  return {
    startedAt,
    endsAt: new Date(Date.parse(startedAt) + SHIFT_HOURS * 3_600_000).toISOString(),
    shiftHours: SHIFT_HOURS,
    intervalMin: INTERVAL_MIN,
    repo: REPO,
    passes: [],
  };
}

function saveState(state) {
  writeFileSync(`${STATE_FILE}.tmp`, JSON.stringify(state, null, 2));
  renameSync(`${STATE_FILE}.tmp`, STATE_FILE);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const state = loadState();
saveState(state);
shiftLog({ kind: "shift_start", startedAt: state.startedAt, endsAt: state.endsAt, resumedPasses: state.passes.length });

while (Date.now() < Date.parse(state.endsAt)) {
  const passNumber = state.passes.length + 1;
  const runId = `night-pass-${String(passNumber).padStart(2, "0")}`;
  const passDir = join("runs", runId);
  mkdirSync(passDir, { recursive: true });
  const passStarted = new Date().toISOString();
  let status = "failed";
  let output = "";
  try {
    const result = await runPass(passDir, REPO);
    status = result.status;
    output = String(result.output ?? "");
  } catch (error) {
    shiftLog({ kind: "pass_error", runId, error: error.message });
  }
  const pass = { runId, startedAt: passStarted, finishedAt: new Date().toISOString(), status };
  state.passes.push(pass);
  saveState(state);
  writeFileSync(
    join(passDir, "morning-report.md"),
    `# Morning report — ${runId}\n\n- Finished: ${pass.finishedAt}\n- Status: ${status}\n\n${output}\n`,
  );
  shiftLog({ kind: "pass_recorded", ...pass });

  // Sleep until the next pass, leaving a heartbeat every 5 minutes so the
  // log proves the process was alive and unattended the whole time.
  const wakeAt = Math.min(Date.now() + INTERVAL_MIN * 60_000, Date.parse(state.endsAt));
  while (Date.now() < wakeAt) {
    await sleep(Math.min(5 * 60_000, wakeAt - Date.now()));
    if (Date.now() < wakeAt) shiftLog({ kind: "heartbeat", nextPassAt: new Date(wakeAt).toISOString() });
  }
}

const summary = {
  kind: "shift_complete",
  startedAt: state.startedAt,
  endsAt: state.endsAt,
  finishedAt: new Date().toISOString(),
  passes: state.passes.length,
  succeeded: state.passes.filter((p) => p.status === "succeeded").length,
};
shiftLog(summary);
writeFileSync(
  join(LOG_DIR, "morning-report.md"),
  [
    "# Night Shift morning report",
    "",
    `- Shift: ${summary.startedAt} -> ${summary.finishedAt} (planned end ${summary.endsAt})`,
    `- Passes: ${summary.passes} (${summary.succeeded} succeeded), one every ${INTERVAL_MIN} minutes`,
    `- Repo watched: ${REPO}`,
    "",
    "Per-pass reports live in runs/night-pass-*/morning-report.md; the full",
    "timestamped evidence is run-log/shift.jsonl plus each pass's events.jsonl.",
    "",
    ...state.passes.map((p) => `- ${p.runId}: ${p.status} (${p.startedAt} -> ${p.finishedAt})`),
    "",
  ].join("\n"),
);
