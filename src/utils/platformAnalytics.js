// The platform's own analytics — marketing pages (home/login, about us) and store-builder usage.
// Fire-and-forget: this must never slow down or break the page it is measuring.
const API = import.meta.env.VITE_API_URL || 'https://api.aapnaestore.com';
const MARKETING_URL = `${API}/api/public/platform-analytics/collect`;
const BUILDER_URL = `${API}/api/builder/analytics/step`;

function sessionId() {
  try {
    let s = localStorage.getItem('ae_marketing_sid');
    if (!s) {
      const a = new Uint8Array(12);
      (window.crypto || window.msCrypto).getRandomValues(a);
      s = Array.from(a, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 24);
      localStorage.setItem('ae_marketing_sid', s);
    }
    return s;
  } catch (e) { return null; }
}

function send(url, payload, auth) {
  try {
    const body = JSON.stringify(payload);
    if (auth) {
      const token = localStorage.getItem('token');
      fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, keepalive: true }).catch(() => {});
      return;
    }
    if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }))) return;
    fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true, credentials: 'omit' }).catch(() => {});
  } catch (e) { /* never break the page */ }
}

// Call once when a marketing page (home/login or about us) mounts.
export function trackMarketingView(pageKey) {
  try {
    if (typeof window === 'undefined') return;
    const h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return;
    const q = new URLSearchParams(window.location.search);
    send(MARKETING_URL, {
      pg: pageKey,
      sid: sessionId(),
      r: document.referrer || '',
      u: { s: q.get('utm_source') || '', m: q.get('utm_medium') || '', c: q.get('utm_campaign') || '' },
    }, false);
  } catch (e) { /* ignore */ }
}

// Call once, right when a brand-new tenant reaches onboarding after signup — ties back to whichever
// marketing-page session (if any) led them here.
export function trackMarketingSignup() {
  try {
    const sid = sessionId();
    if (!sid) return;
    send(MARKETING_URL, { t: 'signup', sid }, false);
  } catch (e) { /* ignore */ }
}

// ── Store builder step tracking (tenant already logged in) ─────────────────
let curStep = null;
let curStoreId = null;
let enteredAt = null;

function flushBuilderStep() {
  if (curStep == null || !enteredAt) return;
  const seconds = Math.round((Date.now() - enteredAt) / 1000);
  enteredAt = null; // never double-count the same stretch of time
  if (seconds >= 1) send(BUILDER_URL, { step: curStep, storeId: curStoreId, kind: 'leave', seconds }, true);
}

// Call whenever the tenant lands on (or switches to) a builder step, e.g. page={`step${n}`}.
export function trackBuilderStep(step, storeId) {
  try {
    const n = Number(step);
    if (!Number.isFinite(n)) return;
    if (curStep === n && curStoreId === (storeId || null)) return;
    flushBuilderStep();
    curStep = n; curStoreId = storeId || null; enteredAt = Date.now();
    send(BUILDER_URL, { step: n, storeId: curStoreId, kind: 'enter' }, true);
  } catch (e) { /* ignore */ }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushBuilderStep);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushBuilderStep();
    else if (curStep != null && !enteredAt) enteredAt = Date.now(); // resume timing this step
  });
}
