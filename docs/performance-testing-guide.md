# Performance Testing and k6: A Beginner's Guide

This guide is for readers new to performance testing. It explains the idea, the common test types, what k6 does, and what the work looks like in real projects. No prior knowledge is assumed.

Versi bahasa Indonesia: [docs/performance-testing-guide.id.md](performance-testing-guide.id.md).

## What is performance testing?

A functional test asks one question: does the feature work? A performance test asks a different one: does the feature keep working well when many people use it at the same time?

Three concrete questions performance testing can answer:

- How fast does the login page respond when 200 users open it together?
- At what amount of traffic does the checkout start returning errors?
- Does the app stay healthy after running for 8 hours, or does memory usage keep growing?

Speed is measured in response time, usually reported as percentiles such as p95. Reliability is measured in error rate. Together they tell you whether the system holds up under real traffic.

## Main types of performance test

| Type | What it asks | Typical shape |
| --- | --- | --- |
| Smoke | Does the script work at all under tiny load? | 1 VU, 1 short run |
| Load | Does the app meet its targets at expected traffic? | Ramp up to normal peak, hold, ramp down |
| Stress | Where does the app break? | Push past normal peak until errors or timeouts appear |
| Soak | Does the app degrade over time? | Normal traffic held for hours |

This repository has two scenarios: `tests/smoke.js` for smoke and `tests/load-quotes.js` for load.

## What is k6?

k6 is an open source load testing tool made by Grafana. You describe the traffic in a JavaScript file, then k6 runs it from the command line or from CI and prints a summary.

k6 sends HTTP requests directly, without opening a real browser. That makes it light enough to simulate many users from one machine. It complements browser automation (like Playwright) rather than replacing it: browser tools check what renders on screen, k6 checks how the server behaves under load.

Five words to know:

- **VU (virtual user)**: one scripted worker repeating your scenario. 5 VUs means 5 loops running in parallel.
- **Iteration**: one complete pass of the script by one VU.
- **Scenario**: how VUs and time are arranged, for example ramping from 0 to 5 VUs over 15 seconds.
- **Check**: a small assertion, for example "status is 200". k6 reports how many checks passed.
- **Threshold**: a pass/fail rule, for example "p95 below 1500 ms". If a threshold fails, k6 exits with a non-zero code, which is what lets CI fail a build.

## What real cases look like

The patterns below are common in the industry and written without data from any employer.

1. **Login slow during the morning rush.** One test user gets a response in 300 ms, so everything looks fine. Under load, the database query behind login starts queueing, and p95 climbs to several seconds while error rate stays at zero. A load test with a ramp catches this before users complain.
2. **Promo traffic triggers errors.** A campaign starts and the app begins returning 500s. A stress test answers a sharper question: at what traffic level do the first errors appear? That number turns into a capacity target for the team.
3. **One slow dependency drags the page.** The page is fine until a third-party service slows down. Without a timeout, the page hangs as long as the dependency does. A load test reveals the dependency as the bottleneck.
4. **A leak that only shows over hours.** Everything passes in a 5-minute run, but the service crashes after several hours of steady traffic. A soak test runs normal load long enough to expose growing memory or disk use.

## Questions beginners ask

**Is k6 the same as Selenium or Playwright?**
No. Selenium and Playwright drive a browser and check what a user sees. k6 sends requests directly and checks server response time and errors under load.

**Why report p95 instead of the average?**
An average hides the slow tail. If 95% of requests take 300 ms and 5% take 5 seconds, the average still looks acceptable while many users wait. p95 shows the experience of the slowest group you care about.

**Is one VU the same as one real user?**
Not exactly. A real user thinks and reads between clicks; a VU runs the script as fast as it can unless you add pauses. k6 lets you add think time with `sleep()`.

**Why thresholds instead of just reading the numbers?**
Thresholds make a test pass or fail by itself. That lets CI stop a change when performance drops, instead of relying on someone reading a report.

**How many VUs do I need?**
Start from the traffic the app is expected to handle at peak, then verify the assumption. Never aim load at a site you do not own or do not have permission to test. This repository uses QuickPizza, Grafana's demo app built for load testing practice.

**Do small apps need performance testing?**
If slow responses or errors cost users time or money, it is worth at least a smoke and a load test on the main flow.

## Further reading

Official sources and references you can open:

- Grafana k6 official documentation: https://grafana.com/docs/k6/latest/
- Test types in the k6 docs: https://grafana.com/docs/k6/latest/testing-guides/test-types/
- Thresholds, how a test passes or fails by itself: https://grafana.com/docs/k6/latest/using-k6/thresholds/
- Scenarios, how VUs and time are arranged: https://grafana.com/docs/k6/latest/using-k6/scenarios/
- Metrics reported by k6: https://grafana.com/docs/k6/latest/using-k6/metrics/
- Official k6 script examples: https://grafana.com/docs/k6/latest/examples/
- k6 repository on GitHub: https://github.com/grafana/k6
- QuickPizza, the demo app this repository tests: https://github.com/grafana/quickpizza
- Nicole van der Hoeven, who joined k6.io in 2020 as a Developer Advocate focused on performance testing and is now at Grafana Labs. Work history: https://nicolevanderhoeven.com/work/ and YouTube channel: https://www.youtube.com/@nicolevdh

## Next step

Read the scenario files in `tests/`, run them locally as shown in the [README](../README.md), and change the thresholds to see how a failing rule looks.
