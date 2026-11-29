// STORE ADMIN load test (a store owner managing orders and stock). Use a TEST store only.
// Run:  k6 run -e BASE=http://localhost:5002 -e SUBDOMAIN=teststore1 -e PASSWORD='xxxx' -e PROFILE=smoke store-admin.js
// Logs in ONCE, then reuses the session. Read-only calls.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const BASE = __ENV.BASE || 'http://localhost:5002';
const SUB = __ENV.SUBDOMAIN, PASS = __ENV.PASSWORD;
if (!SUB || !PASS) throw new Error('Set SUBDOMAIN and PASSWORD of a TEST store');

const PROFILES = {
  smoke:    [{ duration: '30s', target: 2 }],
  baseline: [{ duration: '2m', target: 10 }, { duration: '3m', target: 10 }],
  target:   [{ duration: '2m', target: 30 }, { duration: '8m', target: 30 }, { duration: '1m', target: 0 }],
  stress:   [{ duration: '2m', target: 30 }, { duration: '3m', target: 60 }, { duration: '3m', target: 100 }, { duration: '3m', target: 150 }, { duration: '2m', target: 0 }],
};

export const options = {
  stages: PROFILES[__ENV.PROFILE || 'smoke'],
  insecureSkipTLSVerify: true,
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:orders_list}': ['p(95)<1500'],
    'http_req_duration{name:orders_stats}': ['p(95)<1500'],
    'http_req_duration{name:inventory}': ['p(95)<2000'],
    rate_limited_429: ['count==0'],
  },
};
const rateLimited = new Counter('rate_limited_429');
const rand = (a, b) => a + Math.random() * (b - a);

export function setup() {
  const r = http.post(`${BASE}/api/store-admin/login`, JSON.stringify({ subdomain: SUB, password: PASS }), { headers: { 'Content-Type': 'application/json' } });
  if (r.status !== 200) throw new Error(`Login failed (${r.status}): ${r.body}`);
  const d = r.json('data');
  return { token: d.token, storeId: d.storeId };
}

export default function (s) {
  const h = (name) => ({ tags: { name }, headers: { Authorization: `Bearer ${s.token}` } });
  const call = (path, name) => {
    const r = http.get(`${BASE}/api/store/${s.storeId}${path}`, h(name));
    if (r.status === 429) rateLimited.add(1);
    check(r, { [`${name} 200`]: (x) => x.status === 200 });
  };
  call('/admin/orders/stats', 'orders_stats'); sleep(rand(1, 3));
  call('/admin/orders', 'orders_list'); sleep(rand(2, 5));
  call('/inventory', 'inventory'); sleep(rand(2, 5));
  if (Math.random() < 0.4) call('/admin/customers', 'customers');
  sleep(rand(3, 8));
}
