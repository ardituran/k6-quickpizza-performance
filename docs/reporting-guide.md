# Read k6 results and write a performance report

A k6 run prints a lot of numbers at the end. This guide shows which numbers matter, what they mean, and how to turn them into a short report someone can act on.

Bahasa Indonesia: [docs/reporting-guide-id.md](reporting-guide-id.md). A ready-to-fill template is in [report-template.md](report-template.md), and a filled example is in [sample-report.md](sample-report.md).

Official references: [End-of-test summary](https://grafana.com/docs/k6/latest/results-output/end-of-test/), [Thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/), [Metrics](https://grafana.com/docs/k6/latest/using-k6/metrics/).

## 1. Where the results come from

There are three places to read a run:

- **Terminal.** k6 prints the end-of-test summary after every local run.
- **GitHub Actions job page.** In this repository, each job writes the key numbers as a Markdown table and uploads the raw JSON as an artifact (`smoke-summary`, `load-summary`).
- **JSON file.** The `--summary-export` file holds the same numbers in machine-readable form, useful for charts or history later.

All three show the same data. The terminal and the job page are enough for a daily report.

## 2. How to read the summary

### Start with the thresholds

The `THRESHOLDS` block is the verdict of the run. Every line shows the rule, the actual value, and a mark: `✓` means the rule passed, `✗` means it failed. When any rule fails, k6 exits with a non-zero code, so the CI job turns red.

A green run only means the numbers stayed inside the limits you chose. It does not prove the service is fast for every user.

### Then the key metrics

| Line | What it means | How to read it |
| --- | --- | --- |
| `checks` | Your correctness checks inside the script | Should be near 100%. In this repo smoke must be exactly 100%, load above 99% |
| `http_req_failed` | Share of requests that failed, based on expected status codes | 0% is ideal. 1% means one bad request in a hundred |
| `http_req_duration` | Time from sending the request to reading the full response | Look at `p(95)`, not only `avg`. Compare with your threshold |
| `http_reqs` | Total requests sent and the rate per second | Confirm the run sent the load you planned |
| `iterations` | How many times the script body ran | One iteration can contain more than one request |
| `vus` and `vus_max` | Active virtual users and the peak allowed | Should match the stages you wrote |
| `data_received` and `data_sent` | Network volume | Useful to spot very large responses |

### Percentiles in plain words

`p(95)=317ms` means 95% of requests finished in 317 ms or faster. The slowest 5% took longer. `avg` is the average of all requests, so a few very slow responses can hide inside a low average. That is why performance reports lead with p95 and still show max.

One warning: percentiles need enough requests to be stable. With 6 requests, p95 is almost the same as max and says little. With 100 requests or more, p95 starts to be useful.

### What a duration line looks like

```text
http_req_duration: avg=273.64ms min=250.72ms med=264.82ms max=432.83ms p(90)=299.91ms p(95)=317.81ms
```

- `avg`: average of all requests.
- `min`: fastest request.
- `med`: median, half the requests were faster, half slower.
- `max`: slowest request. A high max next to a low p95 points at a few outliers.
- `p(90)` and `p(95)`: the value under which 90% and 95% of requests finished.

### Check groups when something fails

When a check fails, the summary lists checks with `✗`. In this repository each flow step is a group, so the failing group tells you which step broke: health, quotes, login, pizza, rating, or the negative case. That is your starting point for a defect, not the pass rate.

## 3. Common reading mistakes

| Mistake | Why it misleads | Do instead |
| --- | --- | --- |
| Reporting only the average | Slow outliers disappear in the average | Report p95 and max next to the threshold |
| Comparing runs on different targets, build, or time | Internet latency changes between runs and regions | Write target, date, time, and tool version in the report |
| Reading p95 from a handful of requests | With 6 requests, p95 is just the maximum | Say the sample is small, or skip duration claims for smoke |
| Setting thresholds after seeing the result | The test cannot fail anymore | Write thresholds before the run |
| Treating 0% failed as proof of health | The script only calls a few endpoints | State what was tested and what was not |
| Forgetting expected 401 | A negative case looks like a broken request | Register expected statuses, or explain it in the report |

## 4. Format of a good report

A good report answers four questions in one page: what was tested, how, what happened, and what to do next. Keep the detail in tables and link the evidence.

1. **Header.** Title, date and time in WIB, author, tool version.
2. **Goal and thresholds.** Why the test exists and what counts as pass, written before the run.
3. **Scope and environment.** Target URL, build or version if any, tester location, test type, load shape and duration, data used.
4. **Results table.** One row per metric: metric, threshold, actual value, PASS or FAIL. Include checks, failed requests, p95, max, request count.
5. **Reading.** Three to six sentences on what the numbers mean. Name the strongest number and the weakest one.
6. **Findings and risks.** What is still unknown, what looked close to the limit, what the test did not cover.
7. **Recommendation.** One of: `ready`, `ready with notes`, `not ready`. Add the reason and the remaining risk.
8. **Evidence.** Link to the script, CI run, and summary artifact.

Use full sentences in the reading and findings. A table without a reading makes the reader guess.

## 5. Worked example

See [sample-report.md](sample-report.md). It fills the template with a real run of both scenarios from this repository. Numbers there come from one run; a new run will produce slightly different values, and that is expected on the public internet.

## 6. What this repository can and cannot report

- It reports on the public QuickPizza demo, which is shared with other users. Results include noise from the internet and from other people's tests.
- It covers 12 smoke test cases over the API and one load test on `GET /api/quotes`. It does not cover the browser UI, database internals, or other endpoints under load yet.
- It reports functional pass and fail per check, and load behavior for one endpoint. It does not produce server-side CPU or memory data because the demo does not expose it.
