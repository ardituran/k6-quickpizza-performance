# Performance test report: <title>

| Field | Value |
| --- | --- |
| Date and time | <YYYY-MM-DD HH.MM WIB> |
| Author | <name> |
| Tool | k6 <version> |
| Target | <URL> |
| Build or version | <build, commit, or "not available"> |
| Location | <city or network, e.g. Jakarta> |

## 1. Goal and thresholds

<One or two sentences: why this test exists and what decision it supports.>

| Metric | Threshold | Why this limit |
| --- | --- | --- |
| `http_req_failed` | <e.g. rate<0.01> | <reason> |
| `http_req_duration` | <e.g. p(95)<1500> | <reason> |
| `checks` | <e.g. rate>0.99> | <reason> |

## 2. Scope and test design

- Test type: <smoke, load, stress, spike, soak>
- In scope: <endpoints or flows>
- Out of scope: <what was not tested>
- Load shape: <stages, VUs, duration>
- Think time: <sleep between requests>
- Test data: <accounts, fixtures, or "public demo data">

## 3. Results

| Metric | Threshold | Actual | Verdict |
| --- | --- | --- | --- |
| `checks` | <threshold> | <passed/total, percent> | <PASS or FAIL> |
| `http_req_failed` | <threshold> | <percent> | <PASS or FAIL> |
| `http_req_duration` | <threshold> | <avg, med, p95, max> | <PASS or FAIL> |
| Requests sent | - | <count and rate> | - |
| Peak virtual users | - | <count> | - |

Notes on any failed or skipped check: <check name, group, and what happened>.

## 4. Reading

<Three to six sentences. Name the strongest number and the weakest number. Explain what p95 and max mean for this run. Mention if the sample is small.>

## 5. Findings and risks

- <Finding fact, with number>
- <Gap or risk that remains>
- <What the test did not cover>

## 6. Recommendation

<Verdict: ready / ready with notes / not ready.>

Reason: <one or two sentences tied to the numbers and thresholds.>

Remaining risk: <what could still go wrong after this run.>

## 7. Evidence

- Script: <link or path>
- CI run: <link>
- Summary artifact: <link or name>
- Raw summary JSON: <link or path>
