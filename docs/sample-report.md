# Performance test report: QuickPizza smoke and public quotes load

| Field | Value |
| --- | --- |
| Date and time | 2026-12-28 14.00 to 14.01 WIB |
| Author | Idris Ardi |
| Tool | k6 v2.4.0 |
| Target | https://quickpizza.grafana.com |
| Build or version | not available (shared public demo) |
| Location | Jakarta |

## 1. Goal and thresholds

Check that the main API flow works end to end, and see how the public quotes endpoint behaves with 5 virtual users. The thresholds were set before the run.

| Metric | Threshold | Why this limit |
| --- | --- | --- |
| `http_req_failed` | smoke `rate==0`, load `rate<0.01` | Smoke must have no failed request at all; load allows 1% for internet noise |
| `http_req_duration` | load `p(95)<1500` | 95% of requests should answer under 1.5 seconds from Jakarta to a public demo host |
| `checks` | smoke `rate==1`, load `rate>0.99` | Every smoke check must pass; more than 99% of load checks must pass |

## 2. Scope and test design

- Test type: smoke and load.
- In scope: `GET /healthz`, `GET /api/quotes`, `POST /api/users/token/login`, `POST /api/pizza` with and without token, `POST /api/ratings`.
- Out of scope: browser UI, other endpoints, database, server CPU and memory.
- Load shape: 0 to 5 VUs in 10s, hold 5 VUs for 20s, down to 0 in 5s (35s total).
- Think time: 1 second per iteration in the load test.
- Test data: the public demo account published by Grafana (`default`).

## 3. Results

| Metric | Threshold | Actual | Verdict |
| --- | --- | --- | --- |
| `checks` (smoke) | `rate==1` | 12/12 passed (100%) | PASS |
| `http_req_failed` (smoke) | `rate==0` | 0.00% failed | PASS |
| `http_req_duration` (smoke) | - | avg 278.60 ms, med 271.88 ms, p95 317.23 ms, max 330.30 ms | - |
| `checks` (load) | `rate>0.99` | 108/108 passed (100%) | PASS |
| `http_req_failed` (load) | `rate<0.01` | 0.00% failed | PASS |
| `http_req_duration` (load) | `p(95)<1500` | avg 273.64 ms, med 264.82 ms, p95 317.81 ms, max 432.83 ms | PASS |
| Requests sent (load) | - | 108 requests, 3.04 per second | - |
| Peak virtual users (load) | - | 5 | - |

Notes: the smoke run sends 6 requests because one step is the expected 401 without a token. That 401 is registered as expected and does not count as a failed request.

## 4. Reading

Both scenarios passed all thresholds. Load p95 was 317.81 ms against a 1500 ms limit, about a fifth of the limit, and no request failed out of 108. Max was 432.83 ms, higher than p95 but still under half a second, so no single request stood out badly. Smoke duration came from only 6 requests, so its p95 is close to max and should not be read as a performance result. The load sample of 108 requests is enough to show the endpoint answered cleanly at 5 VUs, not enough to prove behavior at higher load.

## 5. Findings and risks

- FACT: all 12 smoke checks and all 108 load checks passed, 0% failed requests in both runs.
- OBSERVATION: load p95 317.81 ms is well below the threshold, with max 432.83 ms.
- Risk: the target is a shared public demo, so latency varies with internet conditions and other users' tests.
- Gap: only `GET /api/quotes` was tested under load; login, pizza, and rating were only checked once in smoke.

## 6. Recommendation

Ready with notes, for the purpose of this repository (practice and portfolio evidence).

Reason: all thresholds pass and the measured p95 is far below the limit. The result shows the demo endpoint handles 5 VUs cleanly during this run.

Remaining risk: this run does not cover authenticated endpoints under load, browser flows, or the server side. Do not present it as a production capacity result.

## 7. Evidence

- Script: `tests/smoke.js` and `tests/load-quotes.js`
- CI run: https://github.com/ardituran/k6-quickpizza-performance/actions/workflows/k6.yml
- Summary artifact: `smoke-summary`, `load-summary` on each CI run
- Raw summary JSON: produced by `--summary-export`, for example `summary/load.json`
