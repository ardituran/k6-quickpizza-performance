# Maintain this repo with AI

This guide shows how to change this k6 repo with an AI assistant (ChatGPT, Claude, Gemini, or Copilot in VS Code) without wasting load on the shared QuickPizza demo. Read the rules before you paste a prompt.

## 1. Get the repo and k6 ready

```bash
git clone https://github.com/ardituran/k6-quickpizza-performance.git
cd k6-quickpizza-performance
k6 version
```

If `k6 version` fails, install k6 first with [install-k6.md](install-k6.md) (English) or [install-k6-id.md](install-k6-id.md). Then run the cheapest check: `k6 run tests/smoke.js`.

## 2. Ready-to-paste prompts

### Explain the repo

```
Read README.md and docs/performance-testing-guide.md in this repo.
Explain in simple English, in 10 lines:
- which test types exist and what each one answers
- which script uses heavy load and must not run on every push
- where thresholds are defined
Do not change any file. Do not run any test.
```

### Add a scenario or check

```
I want to add a new check to this k6 repo.
Scenario: [what to call, what it should prove].
Rules:
- Put shared settings in lib/config.js. Do not hardcode the base URL.
- Set a threshold for every check you add, so a bad run fails.
- Keep the smoke test at 1 VU and 1 iteration.
- Never add heavy load to a test that runs on every push.
- Do not edit .github/workflows/k6.yml unless I ask.
Show me the plan first, then the diff. Do not commit.
```

### Explain a failed threshold

```
This run failed: [paste the threshold line and the metric values].
Read the script, lib/config.js, and the thresholds in it.
List the 3 most likely causes in order, with the file and line to check.
Do not raise a threshold to make the run green without telling me why.
```

## 3. Rules: what the AI must not touch

- Never let the AI run `stress-quotes.js`, `spike-quotes.js`, or `soak-quotes.js` without you asking. That is real load on a shared demo.
- Never let the AI add credentials, tokens, or a private `BASE_URL` to the repo. Use environment options: `-e BASE_URL=...`, `-e DEMO_USERNAME=...`.
- Never let the AI delete or raise a threshold just to get a green run. A red threshold is a result, not a bug.
- Never let the AI add a new script to the push-and-pull-request workflow. Heavy load stays on `workflow_dispatch`.
- Never let the AI commit, push, or open a pull request. You do that yourself.

## 4. Check the result before you commit

1. `k6 run tests/smoke.js` must pass and report 0% failed requests.
2. Run the script you changed once, for example `k6 run tests/load-quotes.js`. Every threshold must have a value.
3. If you touched `scripts/summary-to-markdown.js`, feed it one saved summary JSON and check the Markdown output by hand.
4. `git diff` must touch only the files you asked about.
5. Commit on a new branch, push, and open a pull request. Merging is the owner's call.

If the AI reports numbers without a run behind them, throw the numbers away and ask it to point at the command or the artifact.
