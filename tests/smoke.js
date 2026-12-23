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
  vus: 1,
  iterations: 1,
  thresholds: {
    checks: ["rate==1"],
    http_req_failed: ["rate==0"],
  },
};

// The 401 from the negative case is expected, so it must not count as a failed request.
http.setResponseCallback(http.expectedStatuses(200, 201, 401));

export default function () {
  group("health check", () => {
    const res = http.get(`${BASE_URL}/healthz`);
    check(res, {
      "healthz returns 200": (r) => r.status === 200,
    });
  });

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

  let token = "";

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

  let pizzaId = null;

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

  group("rating a pizza", () => {
    if (pizzaId === null) {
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

  sleep(1);
}
