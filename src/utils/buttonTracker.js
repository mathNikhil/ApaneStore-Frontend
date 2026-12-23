// Generic button tracking — click rate, rage clicks, dead clicks.
// Works on EVERY button automatically (no per-button wiring needed): a document-level listener
// catches every click, works out a stable name for whatever was clicked, and reports it.
//
// Two different things get sent, and they are NOT the same request:
//  - "seen"  : fires once per button name per visit. Always sent — this just tells the owner's admin
//              panel that this button exists, so they can find it in a pick-list. No click behaviour.
//  - "event" : click / dead_click / rage_click. Always SENT, but the backend only keeps it if the
//              owner has switched tracking ON for that exact button, AND the click falls inside that
//              button's scheduled start/end window. Nothing is kept by default.
//
// Two tracking CONTEXTS:
//  - step  (inside the store builder, tenant already logged in) — key: `step{N}:{base}`
//  - page  (Login, Onboarding, Dashboard, About Us, Publish flow, ...) — key: `page:{pageKey}:{base}`
// A page context is further either authenticated (Dashboard/Onboarding — a token exists) or public
// (the Login page itself, and "Login / Sign Up" on About Us when nobody is signed in yet) — public
// context posts to the unauthenticated endpoints with no tenant attached.
const API = import.meta.env.VITE_API_URL || 'https://api.aapnaestore.com';
const AUTH_SEEN_URL = `${API}/api/builder/analytics/button-seen`;
const AUTH_EVENT_URL = `${API}/api/builder/analytics/button-event`;
const PUBLIC_SEEN_URL = `${API}/api/public/platform-analytics/button-seen`;
const PUBLIC_EVENT_URL = `${API}/api/public/platform-analytics/button-event`;

const RAGE_WINDOW_MS = 1000;
const RAGE_COUNT = 3;
const DEAD_CLICK_WAIT_MS = 700;

let active = false;
// context is one of: { type: 'step', step, storeId } | { type: 'page', page, authenticated }
let context = null;
let seenThisLoad = new Set();
let clickHistory = new Map(); // key -> [timestamps]

function post(url, payload, authenticated) {
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (authenticated) headers.Authorization = `Bearer ${localStorage.getItem('token')}`;
    fetch(url, { method: 'POST', body: JSON.stringify(payload), headers, keepalive: true }).catch(() => {});
  } catch (e) { /* never break the page */ }
}

function slug(v, n) {
  return String(v || '').trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9_:.\-]/g, '').slice(0, n);
}

// Material Symbols icons render as raw ligature text ("arrow_forward", "chevron_left") inside the
// button; plain textContent glues that straight onto the real label with no separator, producing
// garbage like "Save & Continuearrow_forward". Strip icon nodes before reading text, and collapse
// whatever whitespace is left between the remaining fragments.
function labelText(el) {
  let text = '';
  try {
    const clone = el.cloneNode(true);
    clone.querySelectorAll('.material-symbols-outlined, .material-icons, [class*="material-symbols"]').forEach((n) => n.remove());
    text = clone.textContent || '';
  } catch (e) { text = el.textContent || ''; }
  text = (text || el.value || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
  return text.slice(0, 60);
}

function contextPrefix() {
  if (!context) return 'step0';
  return context.type === 'page' ? `page:${context.page}` : `step${context.step || 0}`;
}

// Work out a stable, human-recognisable key for whatever was clicked.
function describe(el) {
  const isToggle = el.tagName === 'INPUT';
  const testid = isToggle ? toggleTestidOrAria(el) : (el.getAttribute('data-testid') || el.getAttribute('data-tour'));
  const text = labelText(el);
  const label = text || testid || el.tagName.toLowerCase();
  const base = testid ? slug(testid, 60) : slug(text, 60) || el.tagName.toLowerCase();
  const key = `${contextPrefix()}:${base}`;
  return { key, label };
}

function isClickable(el) {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'BUTTON') return true;
  if (tag === 'A' && el.getAttribute('href')) return true;
  const role = el.getAttribute('role');
  if (role === 'button') return true;
  // Checkbox/radio "toggle" switches — these never match button/a/role=button above. A click
  // on a <label> wrapping one of these re-dispatches a second click straight onto the <input>
  // (browser behaviour), so only the <input> is tracked here — tracking the label too would
  // double-count every single toggle.
  if (tag === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) return true;
  return false;
}

function toggleTestidOrAria(el) {
  return el.getAttribute('data-testid') || el.getAttribute('aria-label') || null;
}

function isAuthenticatedContext() {
  if (!context) return false;
  return context.type === 'step' || (context.type === 'page' && context.authenticated);
}

function sendSeen(key, label) {
  if (seenThisLoad.has(key)) return;
  seenThisLoad.add(key);
  const auth = isAuthenticatedContext();
  const payload = context && context.type === 'page'
    ? { key, page: context.page, label }
    : { key, step: context ? context.step : null, label };
  post(auth ? AUTH_SEEN_URL : PUBLIC_SEEN_URL, payload, auth);
}

function sendEvent(key, kind) {
  const auth = isAuthenticatedContext();
  const payload = { key, kind, storeId: context && context.type === 'step' ? context.storeId : null };
  post(auth ? AUTH_EVENT_URL : PUBLIC_EVENT_URL, payload, auth);
}

// A button many levels deep in a big SPA can "change" the DOM anywhere on the page for reasons that
// have nothing to do with the click (another component's timer, an unrelated re-render). Watching the
// WHOLE document would make almost every click look like it "did something", even when it didn't.
// So each click gets its own short-lived observer scoped to a nearby container, not the whole page.
function nearbyContainer(el) {
  let node = el;
  for (let i = 0; i < 4 && node && node.parentElement; i++) node = node.parentElement;
  return node || document.body;
}

function onClick(e) {
  if (!active) return;
  const el = e.target && e.target.closest
    ? e.target.closest('button, a[href], [role="button"], input[type="checkbox"], input[type="radio"]')
    : null;
  if (!isClickable(el)) return;
  const { key, label } = describe(el);
  sendSeen(key, label);
  sendEvent(key, 'click');

  // Rage click: 3+ clicks on the same button within a short window.
  const now = Date.now();
  const hist = (clickHistory.get(key) || []).filter(t => now - t < RAGE_WINDOW_MS);
  hist.push(now);
  clickHistory.set(key, hist);
  if (hist.length >= RAGE_COUNT) {
    sendEvent(key, 'rage_click');
    clickHistory.set(key, []); // don't re-fire on every further click in the same burst
  }

  // Dead click: nothing visibly happened nearby, and the page didn't navigate, within a short wait.
  const pathAtClick = window.location.pathname;
  let sawChange = false;
  let localObserver = null;
  try {
    localObserver = new MutationObserver(() => { sawChange = true; });
    localObserver.observe(nearbyContainer(el), { childList: true, subtree: true, attributes: true });
  } catch (err) { /* ignore — falls back to path-only check below */ }
  setTimeout(() => {
    try { localObserver && localObserver.disconnect(); } catch (err) { /* ignore */ }
    const pathChanged = window.location.pathname !== pathAtClick;
    if (!pathChanged && !sawChange) sendEvent(key, 'dead_click');
  }, DEAD_CLICK_WAIT_MS);
}

function ensureListening() {
  if (active) return;
  try {
    active = true;
    document.addEventListener('click', onClick, true);
  } catch (e) { active = false; }
}

// Call when entering/leaving a store-builder step. step/storeId keep the current context for key-building.
export function startButtonTracking(step, storeId) {
  context = { type: 'step', step, storeId: storeId || null };
  ensureListening();
}

export function updateButtonTrackingContext(step, storeId) {
  if (context && context.type === 'step') { context.step = step; context.storeId = storeId || null; }
  else context = { type: 'step', step, storeId: storeId || null };
}

// Call once when a non-builder page mounts (Login, Onboarding, Dashboard, About Us, Publish flow...).
// authenticated: true if a logged-in tenant token exists (Dashboard/Onboarding); false for pages reached
// before login (the Login page itself, About Us when signed out) — those post to the public endpoints.
export function startPageButtonTracking(pageKey, authenticated = false) {
  context = { type: 'page', page: pageKey, authenticated };
  ensureListening();
}

export function stopButtonTracking() {
  active = false;
  context = null;
  try { document.removeEventListener('click', onClick, true); } catch (e) { /* ignore */ }
  clickHistory = new Map();
}
