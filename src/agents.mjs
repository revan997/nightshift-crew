// The Omega crew. Two agents with clear roles hand work to each other:
//   scout (tool) -> analyst (agent) -> verify (tool) -> reviewer (agent)
// Omega checkpoints after every superstep; the saver below writes each
// checkpoint to disk before the next step starts, so killing the process
// mid-job and resuming never repeats finished work (cookbook 39 pattern).
import { appendFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  AgentWorkflowRunner,
  OmegaRuntime,
  ProviderRegistry,
  ToolRegistry,
  agentStep,
  chatCompletionsModel,
  defineWorkflow,
  inputStep,
  outputStep,
  tool,
  toolStep,
} from "@future-agi/omega-core";
import { scriptedModel } from "@future-agi/omega-core/testing";
import { deterministicReply } from "./chore.mjs";
import { scout, verifyScout } from "./tools.mjs";

export const DECLARED_DEPS = {
  "@future-agi/omega-core": "^1.9.0",
  "@future-agi/omega-sdk": "^1.9.0",
  "@future-agi/omega-memory": "^1.9.0",
};

/**
 * Model choice, in order:
 *  1. NIGHT_MODEL=ollama:<model>  -> local Ollama via its OpenAI-compatible /v1
 *  2. otherwise a keyless deterministic provider (Omega's scriptedModel)
 *     whose replies are built only from the scout facts. It does not think;
 *     it formats. That is stated plainly in the README and the report.
 */
export function createModel() {
  const setting = process.env.NIGHT_MODEL ?? "";
  if (setting.startsWith("ollama:")) {
    return chatCompletionsModel({
      id: "night-model",
      baseUrl: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1",
      model: setting.slice("ollama:".length),
    });
  }
  const turn = (request) => {
    const text = request.messages.map((m) => (typeof m.content === "string" ? m.content : JSON.stringify(m.content))).join("\n");
    return { content: deterministicReply(text) };
  };
  // One entry per model call; a long shift makes two calls per pass.
  return scriptedModel({ id: "night-model", turns: Array.from({ length: 1000 }, () => turn) });
}

export const analystSpec = (model) => ({
  id: "analyst",
  name: "Analyst",
  instructions:
    "You are the night-shift analyst. Summarise the FACTS you are given: issue triage, dependency drift, market trend. Copy every number exactly. Never invent an issue, version or price. Market lines are context, not financial advice.",
  model: model.id,
  tools: [],
});

export const reviewerSpec = (model) => ({
  id: "reviewer",
  name: "Reviewer",
  instructions:
    "You are the REVIEWER. Check the analyst summary against the FACTS and the verification counts. Flag any number that does not match. End with the single most important action for the morning.",
  model: model.id,
  tools: [],
});

export function createTools() {
  const scoutTool = tool({
    name: "scout_chore",
    description: "Fetch open GitHub issues, npm dependency drift and Binance 1h TA facts.",
    inputSchema: { repo: "string" },
    execute: async ({ repo }) =>
      scout({
        repo,
        symbols: (process.env.NIGHT_SYMBOLS ?? "BTCUSDT,ETHUSDT,SOLUSDT").split(","),
        declaredDeps: DECLARED_DEPS,
      }),
  });
  const verifyTool = tool({
    name: "verify_scout",
    description: "Recount the scout's claims before the reviewer signs off.",
    inputSchema: { issueCount: "number", outdatedCount: "number", marketCount: "number" },
    execute: (args) => verifyScout(args),
  });
  return [scoutTool, verifyTool];
}

export function crewWorkflow(model) {
  return defineWorkflow({
    id: "nightshift-crew",
    name: "Night Shift crew",
    steps: [
      inputStep(),
      toolStep("scout", "scout_chore", {
        arguments: { repo: "{{input.repo}}" },
        retry: { maxAttempts: 3, backoffMs: 1000 },
      }),
      agentStep("analyst", analystSpec(model), {
        input: "ANALYST. FACTS:\n{{nodes.scout.content.summaryText}}\nSource errors: {{nodes.scout.content.errors}}",
      }),
      toolStep("verify", "verify_scout", {
        arguments: {
          issueCount: "{{nodes.scout.content.issueCount}}",
          outdatedCount: "{{nodes.scout.content.outdatedCount}}",
          marketCount: "{{nodes.scout.content.marketCount}}",
        },
      }),
      agentStep("reviewer", reviewerSpec(model), {
        input:
          "REVIEWER. FACTS:\n{{nodes.scout.content.summaryText}}\nVerification: {{nodes.verify.content.checks}}\nAnalyst said:\n{{nodes.analyst.content}}",
      }),
      outputStep("final", { inputFrom: "nodes.reviewer.content" }),
    ],
  }).workflow;
}

/** Structured JSONL log: one line per event, timestamped, append-only. */
export function logLine(dir, event) {
  mkdirSync(dir, { recursive: true });
  const line = JSON.stringify({ ts: new Date().toISOString(), ...event });
  appendFileSync(join(dir, "events.jsonl"), `${line}\n`);
  console.log(line);
}

/**
 * Checkpoint saver + drill pause. Omega awaits onEvent, so the checkpoint is
 * on disk before the next superstep. Write-temp-then-rename keeps the previous
 * checkpoint whole if the process is killed mid-write.
 */
export function checkpointSaver(dir, { pauseAfterAnalyst = false } = {}) {
  return async (event) => {
    if (event.kind !== "workflow.checkpointed") {
      logLine(dir, { kind: event.kind });
      return;
    }
    const file = join(dir, "checkpoint.json");
    writeFileSync(`${file}.tmp`, JSON.stringify({ workflowRunId: event.workflowRunId, checkpoint: event.checkpoint }));
    renameSync(`${file}.tmp`, file);
    logLine(dir, {
      kind: "checkpoint",
      phase: event.checkpoint.phase,
      superstep: event.checkpoint.superstep,
      completed: event.checkpoint.completedNodeIds,
      next: event.checkpoint.nextNodeIds,
    });
    if (pauseAfterAnalyst && event.checkpoint.completedNodeIds?.includes("analyst") && event.checkpoint.nextNodeIds?.includes("verify")) {
      logLine(dir, { kind: "drill_pause", note: "analyst done, verify next. Kill me now (Ctrl+C / kill -9), then resume." });
      await new Promise((resolve) => setTimeout(resolve, 120_000));
    }
  };
}

export function createRunner(dir, { model = createModel(), pauseAfterAnalyst = false } = {}) {
  const tools = new ToolRegistry();
  for (const definition of createTools()) tools.register(definition);
  const runtime = new OmegaRuntime({ tools, providers: new ProviderRegistry().register(model) });
  return new AgentWorkflowRunner({
    runtime,
    agents: [analystSpec(model), reviewerSpec(model)],
    onEvent: checkpointSaver(dir, { pauseAfterAnalyst }),
  });
}

export async function runPass(dir, repo, { pauseAfterAnalyst = false } = {}) {
  const model = createModel();
  logLine(dir, { kind: "pass_start", repo, model: process.env.NIGHT_MODEL ?? "deterministic-keyless" });
  const result = await createRunner(dir, { model, pauseAfterAnalyst }).run(crewWorkflow(model), { input: { repo } });
  logLine(dir, { kind: "pass_done", status: result.status });
  return result;
}

export async function resumePass(dir, repo) {
  const saved = JSON.parse(readFileSync(join(dir, "checkpoint.json"), "utf8"));
  const model = createModel();
  logLine(dir, {
    kind: "resume_start",
    completed: saved.checkpoint.completedNodeIds,
    next: saved.checkpoint.nextNodeIds,
  });
  const result = await createRunner(dir, { model }).resume(
    crewWorkflow(model),
    { input: saved.checkpoint.state.input ?? { repo } },
    { checkpoint: saved.checkpoint },
  );
  logLine(dir, { kind: "pass_done", status: result.status, resumed: true });
  return result;
}
