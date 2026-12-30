# Repo notes

Repo overview, FAQ, and docs index kept out of [README.md](../README.md).

## Repo card

- **What is this?** A k6 performance test portfolio for the public QuickPizza demo at `https://quickpizza.grafana.com`.
- **What is it for?** A QA portfolio piece. It shows smoke, load, stress, spike, and soak tests with thresholds, plus a GitHub Actions workflow that prints a summary.
- **How does it run?** Install k6, then run `k6 run tests/smoke.js`. Load, stress, spike, and soak run the same way with their own file.
- **What do I need?** k6 v2.4.0 and Node.js only if you run `scripts/summary-to-markdown.js`. No account is needed beyond the demo default.
- **What are the limits?** The target is a shared public demo. Stress, spike, and soak run by hand only, and the numbers describe one moment, not the service's normal speed.

### Frequently asked questions

**Why do the stress, spike, and soak jobs not run on every pull request?** They send heavy or long load to a shared demo. The workflow runs them only when started by hand with `workflow_dispatch`.

**Do I need my own QuickPizza account?** No. The default demo credentials are `default` / `default`, the values published in Grafana's examples. Override them with `DEMO_USERNAME` and `DEMO_PASSWORD` when needed.

**Can I use an AI assistant on this repo?** Yes. Read [maintain-with-ai.md](maintain-with-ai.md) first. It lists ready-to-paste prompts and the rules an AI must respect.

## Docs

- [performance-testing-guide.md](performance-testing-guide.md) and [performance-testing-guide.id.md](performance-testing-guide.id.md): what performance testing is, in English and Indonesian.
- [install-k6.md](install-k6.md) and [install-k6.id.md](install-k6.id.md): install k6 on every platform.
- [reporting-guide.md](reporting-guide.md) and [reporting-guide.id.md](reporting-guide.id.md): how to read k6 results and write a report.
- [report-template.md](report-template.md) and [report-template.id.md](report-template.id.md): blank report templates.
- [sample-report.md](sample-report.md) and [sample-report.id.md](sample-report.id.md): filled report examples.
- [maintain-with-ai.md](maintain-with-ai.md): how to change this repo with an AI assistant, with prompts and rules.
