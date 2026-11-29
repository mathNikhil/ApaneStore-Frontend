// STOREFRONT load test (what your tenants' customers do: open a store, browse the catalog)
// Run:  k6 run -e BASE=http://localhost:5002 -e STORES=teststore1,teststore2 -e PROFILE=smoke storefront.js
// PROFILE: smoke | baseline | target | stress | spike | soak
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Counter } from 'k6/metrics';

const BASE = __ENV.BASE || 'http://localhost:5002';
const STORES = (__ENV.STORES || '').split(',').map((s) => s.trim()).filter(Boolean);
if (!STORES.length) throw new Error('Set STORES=subdomain1,subdomain2  (TEST stores only)');
const HOST = __ENV.HOST_HEADER; // optional, e.g. api.aapnaestore.com when BASE is a raw IP

const PROFILES = {
  smoke:    [{ duration: '30s', target: 3 }],
  baseline: [{ duration: '2m', target: 25 }, { duration: '3m', target: 25 }],
  target:   [{ duration: '3m', target: 100 }, { duration: '10m', target: 100 }, { duration: '1m', target: 0 }],
  stress:   [{ duration: '3m', target: 100 }, { duration: '3m', target: 200 }, { duration: '3m', target: 300 }, { duration: '3m', target: 400 }, { duration: '2m', target: 0 }],
  spike:    [{ duration: '1m', target: 20 }, { duration: '30s', target: 300 }, { duration: '3m', target: 300 }, { duration: '30s', target: 20 }, { duration: '2m', target: 20 }],
  soak:     [{ duration: '5m', target: 50 }, { duration: '60m', target: 50 }, { duration: '2m', target: 0 }],
};

export const options = {
  stages: PROFILES[__ENV.PROFILE || 'smoke'],
  insecureSkipTLSVerify: true,
  thresholds: {
    http_req_failed: ['rate<0.01'],                       // under 1% errors
    'http_req_duration{name:store_shell}': ['p(95)<800'], // store page data
    'http_req_duration{name:catalog}': ['p(95)<1500'],    // product catalog
    rate_limited_429: ['count==0'],                       // nobody told "too many requests"
  },
};

const rateLimited = new Counter('rate_limited_429');
const catalogBytes = new Trend('catalog_bytes');
const rand = (a, b) => a + Math.random() * (b - a);
const params = (name) => ({ tags: { name }, headers: HOST ? { Host: HOST } : {} });

function get(url, name) {
  const r = http.get(url, params(name));
  if (r.status === 429) rateLimited.add(1);
  check(r, { [`${name} 200`]: (x) => x.status === 200 });
  return r;
}

export default function () {
  const sub = STORES[Math.floor(Math.random() * STORES.length)];
  get(`${BASE}/api/public/store/${sub}`, 'store_shell');
  sleep(rand(1, 3));
  const cat = get(`${BASE}/api/public/store/${sub}/catalog`, 'catalog');
  if (cat.status === 200) catalogBytes.add(cat.body.length);
  sleep(rand(2, 5));
  if (Math.random() < 0.3) get(`${BASE}/api/public/store/${sub}/resolve-delivery/110001`, 'delivery_check');
  sleep(rand(3, 8)); // reading time, like a real shopper
}
