// Soak test for the public quotes endpoint.
//
// Goal: keep a steady load for a long time to catch slow problems such as
// memory leaks, connection exhaustion, or latency that creeps up over time.
// Unlike the load test, the load stays flat and lasts much longer.
import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL } from "../lib/config.js";

// Default duration is 5 minutes. Override it from the command line:
// k6 run -e SOAK_DURATION=30m tests/soak-quotes.js
const SOAK_DURATION = __ENV.SOAK_DURATION || "5m";

export const options = {
  scenarios: {
    soak: {
      // Same number of virtual users for the whole run: steady load.
      executor: "constant-vus",
      vus: 5,
      duration: SOAK_DURATION,
    },
  },
  // Same limits as the load test. A slow drift over time will show up here.
  thresholds: {
    // At most 1% of requests may fail.
    http_req_failed: ["rate<0.01"],
    // 95% of requests must finish under 1500 ms.
    http_req_duration: ["p(95)<1500"],
    // More than 99% of checks must pass.
    checks: ["rate>0.99"],
  },
};

// Runs in a loop for every virtual user for the whole test duration.
export default function () {
  const res = http.get(`${BASE_URL}/api/quotes`);
  check(res, { "quotes returns 200": (r) => r.status === 200 });
  // Think time: wait 1 second between calls, same as the load test.
  sleep(1);
}
