// Stress test for the public quotes endpoint.
//
// Goal: raise the load step by step to see where the endpoint starts to slow
// down or fail. Unlike load-quotes.js, this run is allowed to go beyond the
// normal load on purpose.
import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL } from "../lib/config.js";

export const options = {
  // Each stage adds 5 more virtual users, then the run ramps down.
  stages: [
    // Ramp up from 0 to 5 virtual users in 10 seconds.
    { duration: "10s", target: 5 },
    // Raise to 10 virtual users over 20 seconds.
    { duration: "20s", target: 10 },
    // Raise to 15 virtual users over 20 seconds.
    { duration: "20s", target: 15 },
    // Ramp down to 0 in 10 seconds.
    { duration: "10s", target: 0 },
  ],
  // Loose limits: a stress test looks for the breaking point, so some
  // slowdown is expected. If failures pass 5%, the run aborts early to keep
  // the shared public demo from getting hammered.
  thresholds: {
    http_req_failed: [
      { threshold: "rate<0.05", abortOnFail: true, delayAbortEval: "20s" },
    ],
    http_req_duration: ["p(95)<3000"],
    checks: ["rate>0.95"],
  },
};

// Runs in a loop for every virtual user for the whole test duration.
export default function () {
  const res = http.get(`${BASE_URL}/api/quotes`);
  check(res, { "quotes returns 200": (r) => r.status === 200 });
  // Think time keeps the load close to the planned VU count.
  sleep(1);
}
