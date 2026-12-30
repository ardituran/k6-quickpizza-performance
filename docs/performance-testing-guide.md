# Performance Testing and k6: A Guide for Every QA Level

This guide explains performance testing from zero, then walks through what this repository does and how to run it. It is written for QA engineers at any level: junior, middle, or senior. No prior performance testing knowledge is assumed.

Versi bahasa Indonesia: [docs/performance-testing-guide.id.md](performance-testing-guide.id.md).

## How to read this guide

| If you are | Read | You should be able to |
| --- | --- | --- |
| Junior | Sections 1 to 6 | Explain what performance testing is and read a k6 result |
| Middle | Sections 1 to 8 | Pick a test type, set thresholds, and design a small scenario |
| Senior | All sections, especially 7 to 10 | Review a scenario, judge risk, and mentor someone else |

Each section ends with a source link so you can check the original explanation.

## 1. What is performance testing?

A functional test asks one question: does the feature work? A performance test asks another: does the feature keep working well when many people use it at the same time?

Three questions performance testing answers:

- How fast does login respond when 200 users open it at once?
- At what traffic level does checkout start returning errors?
- Does the app stay healthy after running for 8 hours, or does memory keep growing?

Speed is measured as response time, usually reported in percentiles such as p95. Reliability is measured as error rate. Together they show whether a system holds up under real traffic.

Why bother: the bugs that hurt most in production are rarely "the button does nothing". They are "the button works, but it takes 8 seconds at 9 AM" or "it works until 500 people press it".

Source: [Grafana k6 documentation](https://grafana.com/docs/k6/latest/).

## 2. Main types of performance test

| Type | Question it answers | Typical shape |
| --- | --- | --- |
| Smoke | Does the script work at all under tiny load? | 1 VU, one short run |
| Load | Does the app meet its target at expected peak traffic? | Ramp up, hold, ramp down |
| Stress | Where does the app start breaking? | Push past normal peak until errors appear |
| Spike | Does it survive a sudden short surge? | Jump to very high traffic, then back down |
| Soak | Does quality degrade over time? | Normal traffic held for hours |
| Breakpoint | At what exact load does performance collapse? | Step up traffic until it fails |

For a first test, start with smoke, then load. Only move to stress or soak once the basics are stable.

This repository has one smoke scenario and one load scenario:

- `tests/smoke.js` checks the API works at 1 VU, 1 iteration.
- `tests/load-quotes.js` ramps to 5 VUs for 35 seconds on one endpoint.
- `tests/load-pizza-flow.js` ramps to 5 VUs for 35 seconds over the authenticated flow: login, pizza, rating.
- `tests/stress-quotes.js` raises load in steps to 15 VUs over 60 seconds; `tests/spike-quotes.js` jumps from 2 to 15 VUs and back over 50 seconds.
- `tests/soak-quotes.js` holds 5 VUs steady for a long run, 5 minutes by default and adjustable with `SOAK_DURATION`.

Source: [Test types in the k6 docs](https://grafana.com/docs/k6/latest/testing-guides/test-types/). Individual pages: [smoke](https://grafana.com/docs/k6/latest/testing-guides/test-types/smoke-testing/), [load](https://grafana.com/docs/k6/latest/testing-guides/test-types/load-testing/), [stress](https://grafana.com/docs/k6/latest/testing-guides/test-types/stress-testing/), [spike](https://grafana.com/docs/k6/latest/testing-guides/test-types/spike-testing/), [soak](https://grafana.com/docs/k6/latest/testing-guides/test-types/soak-testing/), [breakpoint](https://grafana.com/docs/k6/latest/testing-guides/test-types/breakpoint-testing/).

## 3. What is k6?

k6 is an open source load testing tool made by Grafana. You describe traffic in a JavaScript file, then k6 runs it from the command line or from CI and prints a summary.

k6 sends HTTP requests directly, without opening a browser. That makes it light enough to simulate many users from one machine. It complements browser automation such as Playwright rather than replacing it: browser tools check what a user sees, k6 checks how the server behaves under load.

A minimal k6 script:

```js
import http from "k6/http";
import { check } from "k6";

export const options = {
  vus: 2,
  duration: "10s",
};

export default function () {
  const res = http.get("https://quickpizza.grafana.com/api/quotes");
  check(res, { "status 200": (r) => r.status === 200 });
}
```

`options` sets how the test runs. `default` is the code each virtual user repeats.

Source: [Grafana k6 documentation](https://grafana.com/docs/k6/latest/) and [k6 examples](https://grafana.com/docs/k6/latest/examples/).

## 4. Core words you will see

- **VU (virtual user)**: one scripted worker repeating the `default` function. 5 VUs means 5 loops running in parallel.
- **Iteration**: one complete pass of the script by one VU.
- **Scenario**: how VUs and time are arranged, for example ramping from 0 to 5 VUs over 10 seconds. The `stages` array in `load-quotes.js` is a scenario.
- **Executor**: the engine behind a scenario, such as constant VUs or constant arrival rate. This repo only uses the default ramping VUs executor.
- **Check**: a small assertion, for example "status is 200". k6 reports how many checks passed.
- **Threshold**: a pass/fail rule, for example "p95 below 1500 ms". If a threshold fails, k6 exits with a non-zero code, which lets CI fail the build.
- **Metric**: a number k6 collects, such as response time or request count.

Source: [Scenarios](https://grafana.com/docs/k6/latest/using-k6/scenarios/), [Thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/), [Metrics](https://grafana.com/docs/k6/latest/using-k6/metrics/).

## 5. Reading a k6 result

After a run, k6 prints a summary. Four lines matter most for a beginner:

| Metric | What it means | Healthy look |
| --- | --- | --- |
| `checks` | Share of assertions that passed, for example "status is 200" | 100%, or above the threshold |
| `http_req_failed` | Share of requests that returned errors or bad status | Below 1% |
| `http_req_duration` | Response time; p95 means 95% of requests were this fast or faster | Under the agreed limit |
| `iterations` | How many full script passes finished | Matches expectations for the duration |

Why p95 instead of average: an average hides the slow tail. If 95% of requests take 300 ms and 5% take 5 seconds, the average still looks fine while many users wait. p95 shows the slowest group you care about.

The percentiles and rates come from k6's built-in metrics, so you do not have to calculate them by hand.

Source: [Metrics in the k6 docs](https://grafana.com/docs/k6/latest/using-k6/metrics/) and [Thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/).

## 6. Walk through this repository

`tests/load-quotes.js` is the simplest complete example. It has three parts:

1. `options.stages` ramps to 5 VUs in 10 seconds, holds 20 seconds, then drops to 0 in 5 seconds.
2. `options.thresholds` sets three rules: `http_req_failed` rate below 0.01, `http_req_duration` p95 below 1500 ms, and `checks` rate above 0.99.
3. The `default` function sends `GET /api/quotes`, checks status 200, then sleeps 1 second before repeating. The sleep acts as think time, like a real user pausing between actions.

`tests/smoke.js` checks more of the API: health check, public quotes, login, pizza recommendation, rating, and five negative cases: pizza without a token, pizza with an invalid token, rating without a token, rating with invalid stars, and rating for an unknown pizza. Two details worth noting:

- `http.setResponseCallback(http.expectedStatuses(200, 201, 400, 401))` marks 400 and 401 as expected, so the negative cases do not count as failed requests.
- Thresholds are strict: `checks` rate must be 1 and `http_req_failed` rate must be 0.

First run results, 22 December 2026, 13.47 to 13.51 WIB, k6 v2.4.0, from Jakarta:

| Scenario | Result |
| --- | --- |
| `tests/smoke.js` | 12/12 checks passed, 0% failed requests, p95 338 ms |
| `tests/load-quotes.js` | 108 requests, 0% failed, p95 297 ms, max 589 ms |

Run both locally as shown in the [README](../README.md).

### Why these options?

**Why the stages look like that.** The three stages are a small peak: users arrive, stay, then leave. A 10 second ramp avoids a sudden burst at second zero. A 20 second hold gives enough requests to read p95. A 5 second ramp down ends the run cleanly. The numbers are small on purpose: the whole run takes 35 seconds, short enough for CI and for a public demo target.

**Why these thresholds.** The values fit a public demo, not a production service level. A 1% failure allowance absorbs an occasional network blip on the public internet. The 1500 ms p95 target leaves room for normal latency to the host. The 99% check target allows at most a few failed checks out of about a hundred requests. In a real project, the threshold should come from a business target, such as "search must answer within 1 second for 95% of users".

**Why this executor, and not another.** `stages` uses the `ramping-vus` executor: k6 keeps virtual users active and each one loops the script. That is the simplest shape for a ramp up, hold, and down. `smoke.js` uses `vus: 1` and `iterations: 1`, which behaves like the `shared-iterations` executor: one run of the script, then stop. `soak-quotes.js` uses the `constant-vus` executor on purpose: a soak test needs a flat, long load, not a ramp.

Other k6 executors and why they are not used here:

| Executor | What it does | Why not here |
| --- | --- | --- |
| `constant-vus` | Fixed number of VUs for a duration | Used by `soak-quotes.js`; the load test needs a ramp shape, so it uses `ramping-vus` |
| `per-vu-iterations` | Each VU runs a fixed number of iterations | Good for smoke, but does not measure behaviour over time |
| `constant-arrival-rate` | Fixed requests per second | Closer to a real traffic target, but needs known target rate plus `preAllocatedVUs` and `maxVUs` |
| `ramping-arrival-rate` | Request rate changed over time | Same extra setup, more than this demo needs |
| `externally-controlled` | Another process scales VUs while running | Needs a control interface, overkill for a portfolio run |

Stress, soak, spike, and breakpoint are test types (section 2), not executors. They reuse the same executors with a different shape.

## 7. What real cases look like

The patterns below are common in the industry and written without data from any employer. For each one, the test type and metric that reveal it are included.

1. **Login slow during the morning rush.** One test user gets 300 ms, so everything looks fine. Under load, the database query behind login queues, and p95 climbs to several seconds while error rate stays at zero. A load test with a ramp catches this before users complain. Watch: `http_req_duration` p95.
2. **Promo traffic triggers errors.** A campaign starts and the app returns 500s. A stress test answers a sharper question: at what traffic level do the first errors appear? That number becomes a capacity target. Watch: `http_req_failed` and error responses.
3. **One slow dependency drags the page.** The page is fine until a third-party service slows down. Without a timeout, the page hangs as long as the dependency does. A load test shows the dependency as the bottleneck. Watch: endpoint-level response time.
4. **A leak that only shows over hours.** Everything passes in a 5-minute run, but the service crashes after hours of steady traffic. A soak test runs normal load long enough to expose growing memory or disk use. Watch: long-run stability, not just p95.
5. **A sudden flash sale or announcement.** Traffic jumps tenfold for two minutes. A spike test checks whether the system survives the jump and recovers. Watch: errors during the jump and recovery time.

## 8. Questions beginners ask

**Is k6 the same as Selenium or Playwright?**
No. Selenium and Playwright drive a browser and check what a user sees. k6 sends requests directly and checks server response time and errors under load.

**Is one VU the same as one real user?**
Not exactly. A real user thinks between clicks; a VU runs the script as fast as it can unless you add `sleep()`. Think time matters: without it you send far more traffic than real users would.

**Why thresholds instead of just reading the numbers?**
Thresholds make a test pass or fail by itself. That lets CI stop a change when performance drops, instead of relying on someone reading a report.

**How many VUs do I need?**
Start from the traffic the app expects at peak, then verify the assumption. Never aim load at a site you do not own or lack permission to test. This repository uses QuickPizza, Grafana's demo app built for load testing practice.

**Do small apps need performance testing?**
If slow responses or errors cost users time or money, at least a smoke and a load test on the main flow is worth it.

## 9. What each level can do next

| Level | Practice | Goal |
| --- | --- | --- |
| Junior | Run both scripts, change one threshold so it fails, read the summary | Read k6 results without help |
| Middle | Add an endpoint to `load-quotes.js`, pick a threshold from a business target | Design a small load scenario |
| Senior | Review someone's scenario: is the ramp realistic, is think time present, is the threshold tied to a target, is the target allowed | Judge risk and teach |

## 10. Ground rules before you test anything

- Only send load to a site you own or have written permission to test. Use QuickPizza or another demo target for practice.
- Start small. A smoke test first tells you the script works before any load arrives.
- Write the threshold before the run, not after. Choosing a limit after seeing numbers is not a test.
- Keep the target and the numbers in the report so someone else can repeat the run.

## Next step

Install k6 first if you have not yet: [docs/install-k6.md](install-k6.md). Then read the scenario files in `tests/`, run them locally as shown in the [README](../README.md), and change the thresholds to see how a failing rule looks.

## References

1. Grafana k6 official documentation: https://grafana.com/docs/k6/latest/
2. Test types: https://grafana.com/docs/k6/latest/testing-guides/test-types/
3. Thresholds: https://grafana.com/docs/k6/latest/using-k6/thresholds/
4. Scenarios: https://grafana.com/docs/k6/latest/using-k6/scenarios/
5. Metrics: https://grafana.com/docs/k6/latest/using-k6/metrics/
6. Official script examples: https://grafana.com/docs/k6/latest/examples/
7. k6 repository: https://github.com/grafana/k6 and QuickPizza demo repository: https://github.com/grafana/quickpizza
8. Nicole van der Hoeven, who joined k6.io in 2020 as a Developer Advocate focused on performance testing and is now at Grafana Labs. Work history: https://nicolevanderhoeven.com/work/ and YouTube channel: https://www.youtube.com/@nicolevdh
