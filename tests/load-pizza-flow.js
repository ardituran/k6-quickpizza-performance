// Load test for the authenticated flow: login, get a pizza, then rate it.
//
// Goal: check how the protected endpoints behave when several virtual users
// run the whole flow at the same time, not just one call in isolation.
import http from "k6/http";
import { check, sleep } from "k6";
import {
  BASE_URL,
  DEMO_USERNAME,
  DEMO_PASSWORD,
  PIZZA_RESTRICTIONS,
  JSON_HEADERS,
} from "../lib/config.js";

export const options = {
  // Same small peak shape as load-quotes.js: arrive, stay, leave.
  stages: [
    // Ramp up from 0 to 5 virtual users in 10 seconds.
    { duration: "10s", target: 5 },
    // Hold 5 virtual users for 20 seconds to measure steady load.
    { duration: "20s", target: 5 },
    // Ramp down to 0 in 5 seconds.
    { duration: "5s", target: 0 },
  ],
  // Pass/fail rules for the whole flow. One failed rule fails the run.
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
  // Step 1: log in as the demo user and keep the token for the next calls.
  const loginRes = http.post(
    `${BASE_URL}/api/users/token/login`,
    JSON.stringify({ username: DEMO_USERNAME, password: DEMO_PASSWORD }),
    { headers: JSON_HEADERS }
  );
  check(loginRes, {
    "login returns 200": (r) => r.status === 200,
    "login returns a token": (r) => {
      const body = r.json();
      return typeof body.token === "string" && body.token.length > 0;
    },
  });
  const token = loginRes.json().token || "";
  const authHeaders = { ...JSON_HEADERS, Authorization: `token ${token}` };

  // Step 2: ask for a pizza recommendation that follows the restrictions.
  const pizzaRes = http.post(
    `${BASE_URL}/api/pizza`,
    JSON.stringify(PIZZA_RESTRICTIONS),
    { headers: authHeaders }
  );
  check(pizzaRes, {
    "pizza returns 200": (r) => r.status === 200,
    "pizza has id and name": (r) => {
      const p = r.json().pizza;
      return p && typeof p.id === "number" && typeof p.name === "string";
    },
  });
  const pizzaId = pizzaRes.json().pizza ? pizzaRes.json().pizza.id : null;

  // Step 3: rate the pizza only when step 2 produced an id.
  if (pizzaId !== null) {
    const ratingRes = http.post(
      `${BASE_URL}/api/ratings`,
      JSON.stringify({ pizza_id: pizzaId, stars: 5 }),
      { headers: authHeaders }
    );
    check(ratingRes, {
      "rating returns 201": (r) => r.status === 201,
    });
  } else {
    // Mark a failed check instead of skipping, so a broken pizza step
    // cannot leave the run green.
    check(null, { "rating skipped because pizza id missing": () => false });
  }

  // Think time: wait 1 second between iterations, like a user reading the result.
  sleep(1);
}
