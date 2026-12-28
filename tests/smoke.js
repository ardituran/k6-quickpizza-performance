// Functional smoke test for the QuickPizza API.
//
// Goal: prove that the main API flow works end to end, one step at a time.
// This is not a load test. It runs one virtual user through the flow once,
// so a failure points straight at the step that broke.
import http from "k6/http";
import { check, group, sleep } from "k6";
import {
  BASE_URL,
  DEMO_USERNAME,
  DEMO_PASSWORD,
  PIZZA_RESTRICTIONS,
  JSON_HEADERS,
} from "../lib/config.js";

export const options = {
  // One virtual user runs the script one time, so every group runs exactly once.
  vus: 1,
  iterations: 1,
  // Strict rules: every check must pass and no request may fail.
  // Result: any broken step turns the whole run red.
  thresholds: {
    checks: ["rate==1"],
    http_req_failed: ["rate==0"],
  },
};

// The 401 from the negative case is expected, so it must not count as a failed request.
// Only 200, 201, 400, and 401 are treated as normal responses here.
// 400 and 401 appear in the negative cases below and are expected there.
http.setResponseCallback(http.expectedStatuses(200, 201, 400, 401));

export default function () {
  // Step 1: the service is up at all.
  group("health check", () => {
    const res = http.get(`${BASE_URL}/healthz`);
    check(res, {
      "healthz returns 200": (r) => r.status === 200,
    });
  });

  // Step 2: a public endpoint answers without a token and returns usable data.
  group("public quotes endpoint", () => {
    const res = http.get(`${BASE_URL}/api/quotes`);
    check(res, {
      "quotes returns 200": (r) => r.status === 200,
      "quotes body has non-empty quotes array": (r) => {
        const body = r.json();
        return Array.isArray(body.quotes) && body.quotes.length > 0;
      },
    });
  });

  // Kept outside the group so later steps can reuse the token.
  let token = "";

  // Step 3: the demo user can log in and gets a token for protected calls.
  group("login as demo user", () => {
    const res = http.post(
      `${BASE_URL}/api/users/token/login`,
      JSON.stringify({ username: DEMO_USERNAME, password: DEMO_PASSWORD }),
      { headers: JSON_HEADERS }
    );
    check(res, {
      "login returns 200": (r) => r.status === 200,
      "login returns a token": (r) => {
        const body = r.json();
        return typeof body.token === "string" && body.token.length > 0;
      },
    });
    token = res.json().token || "";
  });

  // Kept outside the group so the rating step can use the created pizza.
  let pizzaId = null;

  // Step 4: with a valid token, the app returns a pizza that follows the request rules.
  group("pizza recommendation with valid token", () => {
    const res = http.post(
      `${BASE_URL}/api/pizza`,
      JSON.stringify(PIZZA_RESTRICTIONS),
      {
        headers: {
          ...JSON_HEADERS,
          Authorization: `token ${token}`,
        },
      }
    );
    check(res, {
      "pizza returns 200": (r) => r.status === 200,
      "pizza has id and name": (r) => {
        const p = r.json().pizza;
        return p && typeof p.id === "number" && typeof p.name === "string";
      },
      "pizza respects excluded ingredients": (r) => {
        const names = (r.json().pizza.ingredients || []).map((i) =>
          i.name.toLowerCase()
        );
        return !names.some((n) => n.includes("anchovies") || n.includes("bacon"));
      },
      "pizza respects vegetarian restriction": (r) => {
        const items = r.json().pizza.ingredients || [];
        return items.every((i) => i.vegetarian === true);
      },
    });
    pizzaId = res.json().pizza ? res.json().pizza.id : null;
  });

  // Step 5: negative case. Without a token the request must be rejected.
  // The test expects 401, not success, so a leaked endpoint would fail this check.
  group("pizza recommendation without token is rejected", () => {
    const res = http.post(
      `${BASE_URL}/api/pizza`,
      JSON.stringify(PIZZA_RESTRICTIONS),
      { headers: JSON_HEADERS }
    );
    check(res, {
      "no token returns 401": (r) => r.status === 401,
      "error body explains authentication failed": (r) =>
        r.json().error === "authentication failed",
    });
  });

  // Step 6: a made-up token must get the same 401 as no token at all.
  group("pizza recommendation with invalid token is rejected", () => {
    const res = http.post(
      `${BASE_URL}/api/pizza`,
      JSON.stringify(PIZZA_RESTRICTIONS),
      {
        headers: {
          ...JSON_HEADERS,
          Authorization: "token invalid-token-123",
        },
      }
    );
    check(res, {
      "invalid token returns 401": (r) => r.status === 401,
      "invalid token error body explains authentication failed": (r) =>
        r.json().error === "authentication failed",
    });
  });

  // Step 7: rate the pizza from step 4 to close the whole loop.
  group("rating a pizza", () => {
    if (pizzaId === null) {
      // If step 4 failed there is nothing to rate. Mark this check failed
      // instead of silently skipping, so the run cannot look green by accident.
      check(null, { "rating skipped because pizza id missing": () => false });
      return;
    }
    const res = http.post(
      `${BASE_URL}/api/ratings`,
      JSON.stringify({ pizza_id: pizzaId, stars: 5 }),
      {
        headers: {
          ...JSON_HEADERS,
          Authorization: `token ${token}`,
        },
      }
    );
    check(res, {
      "rating returns 201": (r) => r.status === 201,
    });
  });

  // Step 8: rating without a token must also be rejected.
  group("rating without token is rejected", () => {
    const res = http.post(
      `${BASE_URL}/api/ratings`,
      JSON.stringify({ pizza_id: pizzaId === null ? 1 : pizzaId, stars: 5 }),
      { headers: JSON_HEADERS }
    );
    check(res, {
      "rating without token returns 401": (r) => r.status === 401,
      "rating error body explains authentication failed": (r) =>
        r.json().error === "authentication failed",
    });
  });

  // Step 9: stars outside 1 to 5 must be rejected with a clear message.
  group("rating with invalid stars is rejected", () => {
    const res = http.post(
      `${BASE_URL}/api/ratings`,
      JSON.stringify({ pizza_id: pizzaId === null ? 1 : pizzaId, stars: 9 }),
      {
        headers: {
          ...JSON_HEADERS,
          Authorization: `token ${token}`,
        },
      }
    );
    check(res, {
      "invalid stars returns 400": (r) => r.status === 400,
      "stars error body explains the valid range": (r) =>
        r.json().error === "number of stars must be between 1 and 5 (inclusive)",
    });
  });

  // Step 10: rating a pizza that does not exist must fail with a clear message.
  group("rating for unknown pizza is rejected", () => {
    const missingPizzaId = 999999999;
    const res = http.post(
      `${BASE_URL}/api/ratings`,
      JSON.stringify({ pizza_id: missingPizzaId, stars: 5 }),
      {
        headers: {
          ...JSON_HEADERS,
          Authorization: `token ${token}`,
        },
      }
    );
    check(res, {
      "unknown pizza returns 400": (r) => r.status === 400,
      "unknown pizza error body names the missing id": (r) =>
        r.json().error === `pizza ID ${missingPizzaId} not found`,
    });
  });

  // Small pause at the end of each iteration, like a user reading the result.
  sleep(1);
}
