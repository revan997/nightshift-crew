// CLI: one pass, the pull-the-plug drill, and resume.
//   node src/shift.mjs start  [runId] [owner/repo]
//   node src/shift.mjs drill  [runId] [owner/repo]   (pauses after analyst)
//   node src/shift.mjs resume [runId] [owner/repo]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { resumePass, runPass } from "./agents.mjs";

const [command = "start", runId = `pass-${new Date().toISOString().replace(/[:.]/g, "-")}`, repo = process.env.NIGHT_REPO ?? "future-agi/omega"] =
  process.argv.slice(2);
const dir = join("runs", runId);
mkdirSync(dir, { recursive: true });

const result =
  command === "resume"
    ? await resumePass(dir, repo)
    : await runPass(dir, repo, { pauseAfterAnalyst: command === "drill" || process.env.PAUSE_FOR_DRILL === "1" });

const report = [
  `# Morning report — ${runId}`,
  "",
  `- Repo watched: ${repo}`,
  `- Finished: ${new Date().toISOString()}`,
  `- Status: ${result.status}`,
  `- Model: ${process.env.NIGHT_MODEL ?? "deterministic keyless provider (formats scout facts, does not think)"}`,
  "",
  "## Reviewer sign-off",
  "",
  String(result.output ?? "(no output)"),
  "",
].join("\n");
writeFileSync(join(dir, "morning-report.md"), report);
console.log(report);
if (result.status !== "succeeded") process.exitCode = 1;
