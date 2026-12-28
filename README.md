# k6 QuickPizza Performance Portfolio

Performance test portfolio for the public QuickPizza demo at `https://quickpizza.grafana.com`, written with Grafana k6. QuickPizza is Grafana's own demo app for load testing practice, so the test load stays on a target that expects it.

This repository is one of my QA automation portfolio pieces: scenario design, negative cases, thresholds, and continuous integration.

New to performance testing? Start with [docs/performance-testing-guide.md](docs/performance-testing-guide.md) (English) or [docs/performance-testing-guide.id.md](docs/performance-testing-guide.id.md) (Bahasa Indonesia): what performance testing is, the main test types, what k6 does, and common real-world cases.

## What is covered

| File | Purpose | Load |
| --- | --- | --- |
| `tests/smoke.js` | Functional smoke over the API: health check, public quotes, login, pizza recommendation, rating, and one negative case without a token | 1 VU, 1 iteration |
| `tests/load-quotes.js` | Load test of the public `GET /api/quotes` endpoint with thresholds | Ramps to 5 VUs for 35 seconds |

`tests/smoke.js` checks these points:

1. `GET /healthz` returns 200.
2. `GET /api/quotes` returns 200 with a non-empty `quotes` array.
3. Login as the public demo user returns 200 with a token.
4. `POST /api/pizza` with a valid token returns 200 with an id and a name.
5. The recommendation respects the excluded ingredients (`anchovies`, `bacon`).
6. The recommendation respects the vegetarian restriction.
7. `POST /api/pizza` without a token returns 401 with `{"error":"authentication failed"}`.
8. `POST /api/ratings` for the created pizza returns 201.

The 401 from the negative case is registered through `http.expectedStatuses(200, 201, 401)`, so it does not count as a failed request.

Thresholds in `tests/load-quotes.js`:

- `http_req_failed` below 1%.
- `http_req_duration` p95 below 1500 ms.
- `checks` above 99%.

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
```

To target another instance, pass `BASE_URL`:

```bash
k6 run -e BASE_URL=http://localhost:3333 tests/smoke.js
```

The demo account credentials default to `default` / `default`, the values published in Grafana's QuickPizza examples. Override them with `DEMO_USERNAME` and `DEMO_PASSWORD` when needed.

## First run results

Run on 22 December 2026, 13.47 to 13.51 WIB, k6 v2.4.0, from Jakarta:

| Scenario | Result |
| --- | --- |
| `tests/smoke.js` | 12/12 checks passed, 0% failed requests, p95 338 ms |
| `tests/load-quotes.js` | 108 requests, 0% failed, p95 297 ms, max 589 ms |

## Tools

- Grafana k6 v2.4.0
- GitHub Actions for CI

## About me

QA Engineer with 10+ years in manual and exploratory testing. I test web, mobile, and API flows, and I use k6 to check how an API behaves under load. My resume: [ardituran/idris-ardi-resume](https://github.com/ardituran/idris-ardi-resume).
