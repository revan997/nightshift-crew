import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyIssue, dependencyDrift, deterministicReply, ema, factsText, rsi, technicalSummary, triageIssues } from "../src/chore.mjs";

test("classifyIssue sorts bugs, docs, features, questions", () => {
  assert.equal(classifyIssue({ title: "Crash on startup", labels: [] }), "bug");
  assert.equal(classifyIssue({ title: "Fix README typo", labels: [] }), "docs");
  assert.equal(classifyIssue({ title: "Feature request: dark mode", labels: [] }), "feature");
  assert.equal(classifyIssue({ title: "How do I configure this?", labels: [] }), "question");
  assert.equal(classifyIssue({ title: "Something", labels: [{ name: "bug" }] }), "bug");
});

test("triageIssues ignores pull requests and ranks old discussed bugs first", () => {
  const now = Date.parse("2026-12-21T00:00:00Z");
  const triage = triageIssues(
    [
      { number: 1, title: "Crash", labels: [], comments: 20, created_at: "2026-11-01T00:00:00Z", html_url: "u1" },
      { number: 2, title: "New question?", labels: [], comments: 0, created_at: "2026-12-20T00:00:00Z", html_url: "u2" },
      { number: 3, title: "PR", labels: [], comments: 0, created_at: "2026-12-20T00:00:00Z", pull_request: {}, html_url: "u3" },
    ],
    now,
  );
  assert.equal(triage.total, 2);
  assert.equal(triage.top[0].number, 1);
  assert.equal(triage.top[0].priority, "P1");
});

test("ema and rsi behave on known series", () => {
  assert.equal(ema([], 9), null);
  assert.equal(ema([10, 10, 10], 9), 10);
  const rising = Array.from({ length: 30 }, (_, i) => 100 + i);
  assert.equal(rsi(rising), 100);
  assert.equal(rsi([1, 2, 3]), null);
});

test("technicalSummary reports trend and momentum from klines", () => {
  const klines = Array.from({ length: 50 }, (_, i) => [i, "0", "0", "0", String(100 + i), "0"]);
  const summary = technicalSummary("BTCUSDT", klines);
  assert.equal(summary.lastPrice, 149);
  assert.match(summary.trend, /uptrend/);
  assert.equal(summary.momentum, "overbought");
});

test("dependencyDrift flags only real drift", () => {
  const drift = dependencyDrift({ a: "^1.9.0", b: "^2.0.0" }, { a: "1.9.0", b: "2.1.0" });
  assert.deepEqual(drift.map((d) => d.outdated), [false, true]);
});

test("factsText and deterministicReply copy numbers, never invent", () => {
  const facts = factsText({
    repo: "future-agi/omega",
    triage: { total: 3, byCategory: { bug: 2, docs: 1 }, top: [{ number: 7, priority: "P1", category: "bug", title: "Crash" }] },
    deps: [{ name: "x", declared: "^1.0.0", latest: "1.1.0", outdated: true }],
    market: [{ symbol: "BTCUSDT", lastPrice: 100, trend: "uptrend (EMA9 > EMA21)", rsi14: 55, momentum: "neutral" }],
  });
  assert.match(facts, /3 open issues/);
  assert.match(deterministicReply(`REVIEWER. FACTS:\n${facts}`), /Reviewer check/);
  assert.match(deterministicReply(`ANALYST. FACTS:\n${facts}`), /Analyst summary/);
});
