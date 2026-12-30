# k6 QuickPizza Performance Portfolio

[![k6](https://github.com/ardituran/k6-quickpizza-performance/actions/workflows/k6.yml/badge.svg)](https://github.com/ardituran/k6-quickpizza-performance/actions/workflows/k6.yml)

Performance test portfolio for the public QuickPizza demo at `https://quickpizza.grafana.com`, written with Grafana k6. QuickPizza is Grafana's own demo app for load testing practice, so the test load stays on a target that expects it.

This repository is one of my QA automation portfolio pieces: scenario design, negative cases, thresholds, and continuous integration.

New to performance testing? Start with [docs/performance-testing-guide.md](docs/performance-testing-guide.md) (English) or [docs/performance-testing-guide.id.md](docs/performance-testing-guide.id.md) (Bahasa Indonesia): what performance testing is, the main test types, what k6 does, and common real-world cases.

To read k6 results and write a report, use [docs/reporting-guide.md](docs/reporting-guide.md) or [docs/reporting-guide.id.md](docs/reporting-guide.id.md), with a blank template in [docs/report-template.md](docs/report-template.md) and a filled example in [docs/sample-report.md](docs/sample-report.md).

## Repo card

- **What is this?** A k6 performance test portfolio for the public QuickPizza demo at `https://quickpizza.grafana.com`.
- **What is it for?** A QA portfolio piece. It shows smoke, load, stress, spike, and soak tests with thresholds, plus a GitHub Actions workflow that prints a summary.
- **How does it run?** Install k6, then run `k6 run tests/smoke.js`. Load, stress, spike, and soak run the same way with their own file.
- **What do I need?** k6 v2.4.0 and Node.js only if you run `scripts/summary-to-markdown.js`. No account is needed beyond the demo default.
- **What are the limits?** The target is a shared public demo. Stress, spike, and soak run by hand only, and the numbers describe one moment, not the service's normal speed.

### Frequently asked questions

**Why do the stress, spike, and soak jobs not run on every pull request?** They send heavy or long load to a shared demo. The workflow runs them only when started by hand with `workflow_dispatch`.

**Do I need my own QuickPizza account?** No. The default demo credentials are `default` / `default`, the values published in Grafana's examples. Override them with `DEMO_USERNAME` and `DEMO_PASSWORD` when needed.

**Can I use an AI assistant on this repo?** Yes. Read [docs/maintain-with-ai.md](docs/maintain-with-ai.md) first. It lists ready-to-paste prompts and the rules an AI must respect.

## Docs

- [docs/performance-testing-guide.md](docs/performance-testing-guide.md) and [docs/performance-testing-guide.id.md](docs/performance-testing-guide.id.md): what performance testing is, in English and Indonesian.
- [docs/install-k6.md](docs/install-k6.md) and [docs/install-k6.id.md](docs/install-k6.id.md): install k6 on every platform.
- [docs/reporting-guide.md](docs/reporting-guide.md) and [docs/reporting-guide.id.md](docs/reporting-guide.id.md): how to read k6 results and write a report.
- [docs/report-template.md](docs/report-template.md) and [docs/report-template.id.md](docs/report-template.id.md): blank report templates.
- [docs/sample-report.md](docs/sample-report.md) and [docs/sample-report.id.md](docs/sample-report.id.md): filled report examples.
- [docs/maintain-with-ai.md](docs/maintain-with-ai.md): how to change this repo with an AI assistant, with prompts and rules.

## What is covered

| File | Purpose | Load |
| --- | --- | --- |
| `tests/smoke.js` | Functional smoke over the API: health check, public quotes, login, pizza recommendation, rating, and four negative cases | 1 VU, 1 iteration |
| `tests/load-quotes.js` | Load test of the public `GET /api/quotes` endpoint with thresholds | Ramps to 5 VUs for 35 seconds |
| `tests/load-pizza-flow.js` | Load test of the authenticated flow: login, pizza recommendation, rating | Ramps to 5 VUs for 35 seconds |
| `tests/stress-quotes.js` | Stress test of `GET /api/quotes`: raises load in steps to look for slowdown or failures | Ramps 0 to 5 to 10 to 15 VUs, 60 seconds |
| `tests/spike-quotes.js` | Spike test of `GET /api/quotes`: sudden jump from 2 to 15 VUs, then back to baseline | 2 VUs baseline, 15 VUs peak, 50 seconds |
| `tests/soak-quotes.js` | Soak test of `GET /api/quotes`: steady 5 VUs for a long time to catch slow drift | 5 VUs, default 5 minutes (override with `SOAK_DURATION`) |

### Test cases in `tests/smoke.js`

| ID | Scenario | Steps | Expected result | Type |
| --- | --- | --- | --- | --- |
| TC-SMOKE-01 | Health check | Send `GET /healthz` | Status 200 | Positive |
| TC-SMOKE-02 | Public quotes | Send `GET /api/quotes` | Status 200, body has `quotes` array with at least one item | Positive |
| TC-SMOKE-03 | Demo user login | Send `POST /api/users/token/login` with demo credentials | Status 200, body has a non-empty `token` | Positive |
| TC-SMOKE-04 | Pizza recommendation with token | Send `POST /api/pizza` with the token and restrictions | Status 200, body has `pizza.id` as number and `pizza.name` as text | Positive |
| TC-SMOKE-05 | Excluded ingredients respected | Check the ingredients of the pizza from TC-SMOKE-04 | No ingredient named `anchovies` or `bacon` | Positive |
| TC-SMOKE-06 | Vegetarian restriction respected | Check the ingredients of the pizza from TC-SMOKE-04 | Every ingredient has `vegetarian` true | Positive |
| TC-SMOKE-07 | Pizza recommendation without token | Send `POST /api/pizza` without `Authorization` | Status 401, body error is `authentication failed` | Negative |
| TC-SMOKE-08 | Rate a pizza | Send `POST /api/ratings` with `pizza_id` from TC-SMOKE-04 and 5 stars | Status 201 | Positive |
| TC-SMOKE-09 | Pizza recommendation with invalid token | Send `POST /api/pizza` with a made-up token | Status 401, body error is `authentication failed` | Negative |
| TC-SMOKE-10 | Rate without token | Send `POST /api/ratings` without `Authorization` | Status 401, body error is `authentication failed` | Negative |
| TC-SMOKE-11 | Rate with invalid stars | Send `POST /api/ratings` with a valid token and 9 stars | Status 400, body error is `number of stars must be between 1 and 5 (inclusive)` | Negative |
| TC-SMOKE-12 | Rate an unknown pizza | Send `POST /api/ratings` with a valid token and `pizza_id` 999999999 | Status 400, body error is `pizza ID 999999999 not found` | Negative |

These twelve test cases produce 20 checks in one run.

Two notes on how the smoke test behaves:

- The 401 and 400 responses from the negative cases are registered through `http.expectedStatuses(200, 201, 400, 401)`, so they do not count as failed requests. Without that, expected rejections would look like failures.
- If TC-SMOKE-04 fails and no pizza id exists, the rating step marks a check as failed instead of skipping silently, so a broken flow cannot pass as green.

### Test cases in the load, stress, spike, and soak tests

| ID | Scenario | Steps | Expected result | Type |
| --- | --- | --- | --- | --- |
| TC-LOAD-01 | Public quotes under load | Ramps from 0 to 5 VUs in 10s, holds 5 VUs for 20s, ramps down to 0 in 5s. Each iteration sends `GET /api/quotes` then sleeps 1s | Every request returns 200, and all three thresholds below pass | Load |
| TC-LOAD-02 | Authenticated flow under load | Same stages. Each iteration logs in, asks for a pizza recommendation with the token, rates the pizza, then sleeps 1s | Login 200 with token, pizza 200 with id and name, rating 201, and all three thresholds pass | Load |
| TC-STRESS-01 | Public quotes under stress | Ramps 0 to 5 VUs in 10s, 10 VUs in 20s, 15 VUs in 20s, down to 0 in 10s. Each iteration sends `GET /api/quotes` then sleeps 1s | Every request returns 200; failed requests below 5% (run aborts early above that), p95 below 3000 ms, checks above 95% | Stress |
| TC-SPIKE-01 | Public quotes under spike | 2 VUs for 10s, jump to 15 VUs in 5s, hold 10s, drop to 2 VUs in 5s, stay 10s, down to 0 in 5s | Every request returns 200; failed requests below 10%, p95 below 3000 ms, checks above 90% | Spike |
| TC-SOAK-01 | Public quotes under steady long load | 5 VUs send `GET /api/quotes` then sleep 1s for the whole duration, default 5 minutes | Every request returns 200; failed requests below 1%, p95 below 1500 ms, checks above 99% | Soak |

Thresholds in `tests/load-quotes.js` (the other scenarios list their thresholds in the expected result column):

| Metric | Threshold | Meaning |
| --- | --- | --- |
| `http_req_failed` | `rate<0.01` | At most 1% of requests may fail |
| `http_req_duration` | `p(95)<1500` | 95% of requests must finish under 1500 ms |
| `checks` | `rate>0.99` | More than 99% of checks must pass |

## Install k6

```bash
# Debian or Ubuntu (apt repository, see docs for full steps)
curl -fsSL https://dl.k6.io/key.gpg | sudo gpg --dearmor -o /usr/share/keyrings/k6-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update && sudo apt-get install k6

# macOS
brew install k6

# Windows
winget install k6 --source winget
```

Other options: `dnf` for Fedora or CentOS, Chocolatey or the MSI installer on Windows, Docker image `grafana/k6`, and the standalone binary from GitHub Releases.

Full steps for every platform, upgrade, and troubleshooting: [docs/install-k6.md](docs/install-k6.md) (English) or [docs/install-k6.id.md](docs/install-k6.id.md) (Bahasa Indonesia). After install, check with `k6 version`. The official page is https://grafana.com/docs/k6/latest/set-up/install-k6/.

## Run locally

```bash
k6 run tests/smoke.js
k6 run tests/load-quotes.js
k6 run tests/load-pizza-flow.js
k6 run tests/stress-quotes.js
k6 run tests/spike-quotes.js
k6 run tests/soak-quotes.js
k6 run -e SOAK_DURATION=30m tests/soak-quotes.js
```

To target another instance, pass `BASE_URL`:

```bash
k6 run -e BASE_URL=http://localhost:3333 tests/smoke.js
```

The demo account credentials default to `default` / `default`, the values published in Grafana's QuickPizza examples. Override them with `DEMO_USERNAME` and `DEMO_PASSWORD` when needed.

Stress, spike, and soak send higher or longer load than the default tests. Run them on purpose, not as part of a quick check.

## First run results

Run on 22 December 2026, 13.47 to 13.51 WIB, k6 v2.4.0, from Jakarta. These numbers came from the first version of the repo, before the extra negative cases and scenarios were added. For current numbers, open a CI job summary.

| Scenario | Result |
| --- | --- |
| `tests/smoke.js` | 12/12 checks passed, 0% failed requests, p95 338 ms |
| `tests/load-quotes.js` | 108 requests, 0% failed, p95 297 ms, max 589 ms |

## Continuous integration

The GitHub Actions workflow runs `tests/smoke.js`, `tests/load-quotes.js`, and `tests/load-pizza-flow.js` on every push and pull request. The stress, spike, and soak jobs run only when the workflow is started manually (`workflow_dispatch`), so a normal pull request does not push the shared demo hard. The manual run accepts a soak duration input, default `5m`. Each run prints a Markdown summary on the job page (checks, failed requests, duration, thresholds) and uploads the raw k6 summary JSON as an artifact. The converter lives in `scripts/summary-to-markdown.js`.

## Tools

- Grafana k6 v2.4.0
- GitHub Actions for CI
- Node.js for `scripts/summary-to-markdown.js`

## About me

QA Engineer with 10+ years in manual and exploratory testing. I test web, mobile, and API flows, and I use k6 to check how an API behaves under load. My resume: [ardituran/idris-ardi-resume](https://github.com/ardituran/idris-ardi-resume).

## License

MIT, see [LICENSE](LICENSE).
