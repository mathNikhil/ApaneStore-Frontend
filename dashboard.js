// DASHBOARD load test (tenants building/editing stores). Read-only. Use a TEST tenant only.
// Option A: -e TENANT_TOKEN=<token copied from the logged-in test tenant>
// Option B: -e TEST_PHONE=<test mobile> -e TEST_OTP=<its test OTP>   (works only for numbers in TEST_MOBILES on the server)
// Run:  k6 run -e BASE=http://localhost:5002 -e TENANT_TOKEN=xxxx -e PROFILE=smoke dashboard.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const BASE = __ENV.BASE || 'http://localhost:5002';
const PROFILES = {
  smoke:    [{ duration: '30s', target: 2 }],
  baseline: [{ duration: '2m', target: 10 }, { duration: '3m', target: 10 }],
  target:   [{ duration: '2m', target: 30 }, { duration: '8m', target: 30 }, { duration: '1m', target: 0 }],
  stress:   [{ duration: '2m', target: 30 }, { duration: '3m', target: 60 }, { duration: '3m', target: 100 }, { duration: '2m', target: 0 }],
};
export const options = {
  stages: PROFILES[__ENV.PROFILE || 'smoke'],
  insecureSkipTLSVerify: true,
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:store_get}': ['p(95)<1500'],
    rate_limited_429: ['count==0'],
  },
};
const rateLimited = new Counter('rate_limited_429');
const rand = (a, b) => a + Math.random() * (b - a);
const J = { 'Content-Type': 'application/json' };

export function setup() {
  let token = __ENV.TENANT_TOKEN;
  if (!token && __ENV.TEST_PHONE && __ENV.TEST_OTP) {
    const r = http.post(`${BASE}/api/auth/otp/verify`, JSON.stringify({ phone: __ENV.TEST_PHONE, otp: __ENV.TEST_OTP }), { headers: J });
    const b = r.json();
    token = (b.data && (b.data.token || b.data.accessToken)) || b.token;
  }
  if (!token) throw new Error('No tenant token. Set TENANT_TOKEN, or TEST_PHONE + TEST_OTP');
  const auth = { headers: { Authorization: `Bearer ${token}` } };
  const list = http.get(`${BASE}/api/stores`, auth);
  if (list.status !== 200) throw new Error(`Could not list stores (${list.status}): ${list.body}`);
  const body = list.json();
  const arr = Array.isArray(body.data) ? body.data : (body.data && body.data.stores) || [];
  if (!arr.length) throw new Error('This tenant has no stores. Create one test store first.');
  return { token, storeId: arr[0].id };
}

export default function (s) {
  const h = (name) => ({ tags: { name }, headers: { Authorization: `Bearer ${s.token}` } });
  const call = (path, name) => {
    const r = http.get(`${BASE}${path}`, h(name));
    if (r.status === 429) rateLimited.add(1);
    check(r, { [`${name} 200`]: (x) => x.status === 200 });
  };
  call('/api/stores', 'store_list'); sleep(rand(2, 4));
  call(`/api/stores/${s.storeId}`, 'store_get'); sleep(rand(3, 8));       // the editor loading the whole store config
  call(`/api/stores/${s.storeId}/publish-flow`, 'publish_flow'); sleep(rand(2, 4));
  call('/api/pricing-plans', 'pricing_plans'); sleep(rand(3, 8));
}
