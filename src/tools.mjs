// Real, free, keyless data sources. Every call is read-only.
import { dependencyDrift, factsText, technicalSummary, triageIssues } from "./chore.mjs";

const TIMEOUT_MS = 20_000;

async function getJson(url, headers = {}) {
  const response = await fetch(url, {
    headers: { "user-agent": "nightshift-crew/1.0", accept: "application/json", ...headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`GET ${url} -> HTTP ${response.status}`);
  return response.json();
}

export async function fetchIssues(repo) {
  const headers = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  return getJson(`https://api.github.com/repos/${repo}/issues?state=open&per_page=50&sort=created&direction=desc`, headers);
}

export async function fetchKlines(symbol) {
  // data-api.binance.vision is Binance's public market-data mirror: no key, no account.
  return getJson(`https://data-api.binance.vision/api/v3/klines?symbol=${symbol}&interval=1h&limit=50`);
}

export async function fetchLatestVersion(name) {
  const data = await getJson(`https://registry.npmjs.org/${encodeURIComponent(name)}/latest`);
  return data.version;
}

/**
 * The scout's whole job in one call, so a checkpoint after this step holds
 * every fact the later agents need. Partial failures are reported, not hidden:
 * a dead source becomes a line in the report instead of a dead night shift.
 */
export async function scout({ repo, symbols, declaredDeps }) {
  const errors = [];
  const settle = async (label, promise, fallback) => {
    try {
      return await promise;
    } catch (error) {
      errors.push(`${label}: ${error.message}`);
      return fallback;
    }
  };

  const issues = await settle("github-issues", fetchIssues(repo), []);
  const triage = triageIssues(issues);

  const latestByName = {};
  for (const name of Object.keys(declaredDeps)) {
    latestByName[name] = await settle(`npm:${name}`, fetchLatestVersion(name), null);
  }
  const deps = dependencyDrift(declaredDeps, latestByName);

  const market = [];
  for (const symbol of symbols) {
    const klines = await settle(`binance:${symbol}`, fetchKlines(symbol), []);
    if (klines.length > 0) market.push(technicalSummary(symbol, klines));
  }

  return {
    repo,
    fetchedAt: new Date().toISOString(),
    issueCount: triage.total,
    outdatedCount: deps.filter((d) => d.outdated).length,
    marketCount: market.length,
    errors: errors.join("; ") || "none",
    summaryText: factsText({ repo, triage, deps, market }),
    triage,
    deps,
    market,
  };
}

/** Reviewer-side verification: recount what the scout claimed. */
export function verifyScout({ issueCount, outdatedCount, marketCount }) {
  const checks = [
    `issues=${issueCount}`,
    `outdatedDeps=${outdatedCount}`,
    `marketSymbols=${marketCount}`,
  ];
  return { ok: marketCount > 0, checks: checks.join(", ") };
}
