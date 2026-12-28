// Spike test for the public quotes endpoint.
//
// Goal: check how the endpoint reacts to a sudden traffic jump, then a drop
// back to normal. A spike is short on purpose: a few seconds of high load,
// not a long ramp.
import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL } from "../lib/config.js";

export const options = {
  stages: [
    // Baseline: 2 virtual users for 10 seconds.
    { duration: "10s", target: 2 },
    // Spike: jump from 2 to 15 virtual users in 5 seconds.
    { duration: "5s", target: 15 },
    // Hold the spike for 10 seconds.
    { duration: "10s", target: 15 },
    // Drop back to 2 virtual users in 5 seconds.
    { duration: "5s", target: 2 },
    // Recovery: stay at baseline for 10 seconds to see if it settles.
    { duration: "10s", target: 2 },
    // Ramp down to 0 in 5 seconds.
    { duration: "5s", target: 0 },
  ],
  // Limits allow some pain during the spike, but most checks must still pass.
  thresholds: {
    http_req_failed: ["rate<0.10"],
    http_req_duration: ["p(95)<3000"],
    checks: ["rate>0.90"],
  },
};

// Runs in a loop for every virtual user for the whole test duration.
export default function () {
  const res = http.get(`${BASE_URL}/api/quotes`);
  check(res, { "quotes returns 200": (r) => r.status === 200 });
  // Think time keeps each user from firing faster than a real reader.
  sleep(1);
}
