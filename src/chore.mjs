// Pure, deterministic chore logic. No network, no model: every number in the
// morning report comes from here, so a maintainer can trust the facts and
// treat the agents' wording as commentary on top of them.

const BUG_WORDS = ["bug", "crash", "error", "fails", "failing", "broken", "regression", "exception", "panic"];
const FEATURE_WORDS = ["feature", "request", "support", "add ", "allow", "proposal", "enhancement"];
const DOCS_WORDS = ["docs", "documentation", "readme", "typo", "example"];
const QUESTION_WORDS = ["how ", "why ", "question", "help", "?"];

/** Classify one GitHub issue by title + labels. Returns a stable category. */
export function classifyIssue(issue) {
  const labels = (issue.labels ?? []).map((l) => String(l.name ?? l).toLowerCase());
  const text = `${issue.title ?? ""} ${labels.join(" ")}`.toLowerCase();
  if (labels.some((l) => l.includes("bug")) || BUG_WORDS.some((w) => text.includes(w))) return "bug";
  if (DOCS_WORDS.some((w) => text.includes(w))) return "docs";
  if (FEATURE_WORDS.some((w) => text.includes(w))) return "feature";
  if (QUESTION_WORDS.some((w) => text.includes(w))) return "question";
  return "other";
}

/** Priority from age + comments: old, much-discussed bugs surface first. */
export function issuePriority(issue, nowMs) {
  const ageDays = Math.max(0, (nowMs - Date.parse(issue.created_at)) / 86_400_000);
  const score = (classifyIssue(issue) === "bug" ? 40 : 10) + Math.min(30, ageDays) + Math.min(30, (issue.comments ?? 0) * 3);
  if (score >= 70) return "P1";
  if (score >= 45) return "P2";
  return "P3";
}

export function triageIssues(issues, nowMs = Date.now()) {
  const real = issues.filter((i) => !i.pull_request);
  const byCategory = {};
  for (const issue of real) byCategory[classifyIssue(issue)] = (byCategory[classifyIssue(issue)] ?? 0) + 1;
  const top = [...real]
    .map((i) => ({ number: i.number, title: i.title, category: classifyIssue(i), priority: issuePriority(i, nowMs), comments: i.comments ?? 0, url: i.html_url }))
    .sort((a, b) => a.priority.localeCompare(b.priority) || b.comments - a.comments)
    .slice(0, 5);
  return { total: real.length, byCategory, top };
}

/** Exponential moving average of the last `period` closes. */
export function ema(values, period) {
  if (values.length === 0) return null;
  const k = 2 / (period + 1);
  let result = values[0];
  for (const v of values.slice(1)) result = v * k + result * (1 - k);
  return result;
}

/** Wilder-style RSI over closing prices. */
export function rsi(values, period = 14) {
  if (values.length <= period) return null;
  let gain = 0;
  let loss = 0;
  for (let i = values.length - period; i < values.length; i++) {
    const diff = values[i] - values[i - 1];
    if (diff >= 0) gain += diff; else loss -= diff;
  }
  if (loss === 0) return 100;
  const rs = gain / loss;
  return 100 - 100 / (1 + rs);
}

/** Technical summary from Binance klines: [openTime, open, high, low, close, ...] */
export function technicalSummary(symbol, klines) {
  const closes = klines.map((k) => Number(k[4]));
  const last = closes.at(-1);
  const emaFast = ema(closes, 9);
  const emaSlow = ema(closes, 21);
  const rsiValue = rsi(closes);
  const trend = emaFast > emaSlow ? "uptrend (EMA9 > EMA21)" : "downtrend (EMA9 < EMA21)";
  const momentum = rsiValue === null ? "RSI n/a" : rsiValue >= 70 ? "overbought" : rsiValue <= 30 ? "oversold" : "neutral";
  return {
    symbol,
    lastPrice: last,
    ema9: round(emaFast),
    ema21: round(emaSlow),
    rsi14: rsiValue === null ? null : round(rsiValue, 1),
    trend,
    momentum,
    candles: closes.length,
  };
}

function round(value, digits = 2) {
  return value === null || value === undefined ? null : Number(value.toFixed(digits));
}

/** Compare declared semver ranges with the registry's latest version. */
export function dependencyDrift(declared, latestByName) {
  return Object.entries(declared).map(([name, range]) => {
    const latest = latestByName[name] ?? null;
    const wanted = String(range).replace(/^[\^~>=<\s]+/, "");
    return { name, declared: range, latest, outdated: latest !== null && latest !== wanted };
  });
}

/** One-line facts block handed to the agents; wording may vary, facts may not. */
export function factsText({ repo, triage, deps, market }) {
  const cats = Object.entries(triage.byCategory).map(([k, v]) => `${k}=${v}`).join(", ") || "none";
  const outdated = deps.filter((d) => d.outdated).map((d) => `${d.name} ${d.declared} -> ${d.latest}`).join("; ") || "none";
  const top = triage.top.map((t) => `#${t.number} [${t.priority}/${t.category}] ${t.title}`).join(" | ") || "none";
  const ta = market.map((m) => `${m.symbol} $${m.lastPrice} ${m.trend}, RSI14=${m.rsi14} (${m.momentum})`).join("; ");
  return [
    `Repo ${repo}: ${triage.total} open issues (${cats}).`,
    `Top triage: ${top}.`,
    `Dependency drift: ${outdated}.`,
    `Market (Binance public data, 1h candles): ${ta}.`,
  ].join("\n");
}

/** Deterministic analyst/reviewer wording used by the keyless provider. */
export function deterministicReply(requestText) {
  const isReview = /REVIEWER/i.test(requestText);
  const facts = requestText.split("FACTS:").at(-1).trim().slice(0, 1200);
  if (isReview) {
    return [
      "Reviewer check: every number below is copied from the scout facts, nothing added.",
      facts,
      "Action for the morning: look at the P1/P2 issues first, then any dependency drift. Market lines are context only, not financial advice.",
    ].join("\n");
  }
  return [
    "Analyst summary of tonight's chore:",
    facts,
    "Reading: bugs and old, discussed issues are the risk; dependency drift is routine unless a major version moved; market trend/momentum is reported as-is.",
  ].join("\n");
}
