#!/usr/bin/env node
// Turn a k6 --summary-export JSON file into a short Markdown section,
// so a CI run shows results in the GitHub Actions step summary.
//
// Usage: node scripts/summary-to-markdown.js <summary.json> [label]

const fs = require("fs");

const file = process.argv[2];
const label = process.argv[3] || "k6 run";

if (!file || !fs.existsSync(file)) {
  console.error("Summary file not found:", file);
  process.exit(1);
}

const summary = JSON.parse(fs.readFileSync(file, "utf8"));
const metrics = summary.metrics || {};

function num(value) {
  return typeof value === "number" ? value : null;
}

function ms(value) {
  const n = num(value);
  return n === null ? "n/a" : `${n.toFixed(2)} ms`;
}

function pct(value) {
  const n = num(value);
  return n === null ? "n/a" : `${(n * 100).toFixed(2)}%`;
}

// Compare a k6 threshold expression such as "p(95)<1500" or "rate<0.01"
// against the metric value in the summary file.
function thresholdResult(metric, expression) {
  const match = String(expression).match(/^(.+?)(<=|>=|==|<|>)(-?[\d.]+)$/);
  if (!match) return "n/a";
  const [, key, op, rawLimit] = match;
  const left = metric[key] !== undefined ? metric[key] : metric.value;
  const a = num(left);
  const b = Number(rawLimit);
  if (a === null || Number.isNaN(b)) return "n/a";
  let pass = false;
  if (op === "<") pass = a < b;
  if (op === "<=") pass = a <= b;
  if (op === ">") pass = a > b;
  if (op === ">=") pass = a >= b;
  if (op === "==") pass = a === b;
  return pass ? "PASS" : "FAIL";
}

function metricRow(name, valueText, metric) {
  const thresholds = metric && metric.thresholds ? Object.keys(metric.thresholds) : [];
  const rules = thresholds.map((t) => `${t}: ${thresholdResult(metric, t)}`).join(", ");
  return `| \`${name}\` | ${valueText} | ${rules || "-"} |`;
}

const checks = metrics.checks || {};
const totalChecks = (checks.passes || 0) + (checks.fails || 0);
const failedReq = metrics.http_req_failed || {};
const duration = metrics.http_req_duration || {};
const reqs = metrics.http_reqs || {};
const iterations = metrics.iterations || {};

const lines = [];
lines.push(`### ${label}`);
lines.push("");
lines.push("| Metric | Value | Threshold |");
lines.push("| --- | --- | --- |");
lines.push(metricRow("checks", `${checks.passes || 0}/${totalChecks} passed (${pct(checks.value)})`, checks));
lines.push(metricRow("http_req_failed", `${pct(failedReq.value)} failed`, failedReq));
lines.push(metricRow("http_req_duration", `avg ${ms(duration.avg)}, med ${ms(duration.med)}, p95 ${ms(duration["p(95)"])}, max ${ms(duration.max)}`, duration));
lines.push(`| \`http_reqs\` | ${reqs.count || 0} requests (${(reqs.rate || 0).toFixed(2)}/s) | - |`);
lines.push(`| \`iterations\` | ${iterations.count || 0} (${(iterations.rate || 0).toFixed(2)}/s) | - |`);
lines.push("");

// Per-check results, when the script used groups.
const groups = (summary.root_group && summary.root_group.groups) || {};
const checkRows = [];
for (const groupName of Object.keys(groups)) {
  const groupChecks = groups[groupName].checks || {};
  for (const checkName of Object.keys(groupChecks)) {
    const c = groupChecks[checkName];
    const status = (c.fails || 0) === 0 ? "PASS" : "FAIL";
    checkRows.push(`| ${groupName} | ${checkName} | ${c.passes || 0} | ${c.fails || 0} | ${status} |`);
  }
}

if (checkRows.length > 0) {
  lines.push("| Group | Check | Passes | Fails | Status |");
  lines.push("| --- | --- | --- | --- | --- |");
  lines.push(...checkRows);
  lines.push("");
}

process.stdout.write(lines.join("\n") + "\n");
