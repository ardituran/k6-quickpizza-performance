import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL, JSON_HEADERS } from "../lib/config.js";

export const options = {
  stages: [
    { duration: "10s", target: 5 },
    { duration: "20s", target: 5 },
    { duration: "5s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<1500"],
    checks: ["rate>0.99"],
  },
};

export default function () {
  const res = http.get(`${BASE_URL}/api/quotes`);
  check(res, { "quotes returns 200": (r) => r.status === 200 });
  sleep(1);
}
