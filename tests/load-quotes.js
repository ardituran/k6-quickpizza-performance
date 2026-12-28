// Load test for the public quotes endpoint.
//
// Goal: see how one public endpoint behaves while several virtual users
// call it at the same time. The test ramps traffic up, holds it, then lets it go.
import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL, JSON_HEADERS } from "../lib/config.js";

export const options = {
  // Stages shape the traffic like a small peak: users arrive, stay, then leave.
  stages: [
    // Ramp up: grow from 0 to 5 virtual users in 10 seconds.
    { duration: "10s", target: 5 },
    // Hold: keep 5 virtual users active for 20 seconds to measure steady load.
    { duration: "20s", target: 5 },
    // Ramp down: go back to 0 in 5 seconds, so the test ends cleanly.
    { duration: "5s", target: 0 },
  ],
  // Thresholds are the pass/fail rules. If any rule fails, k6 exits non-zero.
  thresholds: {
    // At most 1% of requests may fail (rate below 0.01).
    http_req_failed: ["rate<0.01"],
    // 95% of requests must finish under 1500 ms (1.5 seconds).
    http_req_duration: ["p(95)<1500"],
    // More than 99% of checks must pass.
    checks: ["rate>0.99"],
  },
};

// Runs in a loop for every virtual user for the whole test duration.
export default function () {
  const res = http.get(`${BASE_URL}/api/quotes`);
  check(res, { "quotes returns 200": (r) => r.status === 200 });
  // Think time: wait 1 second between calls so users do not fire at full speed.
  sleep(1);
}
