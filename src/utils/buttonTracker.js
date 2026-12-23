// Generic button tracking for the store builder — click rate, rage clicks, dead clicks.
// Works on EVERY button automatically (no per-button wiring needed): a document-level listener
// catches every click, works out a stable name for whatever was clicked, and reports it.
//
// Two different things get sent, and they are NOT the same request:
//  - "seen"  : fires once per button name per builder visit. Always sent — this just tells the
//              owner's admin panel that this button exists, so they can find it in a pick-list.
//              Carries no click behaviour at all.
//  - "event" : click / dead_click / rage_click. Always SENT, but the backend only keeps it if the
//              owner has switched tracking ON for that exact button. Nothing is kept by default.
const API = import.meta.env.VITE_API_URL || 'https://api.aapnaestore.com';
const SEEN_URL = `${API}/api/builder/analytics/button-seen`;
const EVENT_URL = `${API}/api/builder/analytics/button-event`;

const RAGE_WINDOW_MS = 1000;
const RAGE_COUNT = 3;
const DEAD_CLICK_WAIT_MS = 700;

let active = false;
let currentStep = null;
let currentStoreId = null;
let seenThisLoad = new Set();
let clickHistory = new Map(); // key -> [timestamps]

function post(url, payload) {
  try {
    const token = localStorage.getItem('token');
    fetch(url, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      keepalive: true,
    }).catch(() => {});
  } catch (e) { /* never break the builder */ }
}

function slug(v, n) {
  return String(v || '').trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9_:.\-]/g, '').slice(0, n);
}

// Work out a stable, human-recognisable key for whatever was clicked.
function describe(el) {
  const testid = el.getAttribute('data-testid') || el.getAttribute('data-tour');
  const text = (el.textContent || el.value || el.getAttribute('aria-label') || '').trim().slice(0, 60);
  const label = text || testid || el.tagName.toLowerCase();
  const base = testid ? slug(testid, 60) : slug(text, 60) || el.tagName.toLowerCase();
  const key = `step${currentStep || 0}:${base}`;
  return { key, label };
}

function isClickable(el) {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'BUTTON') return true;
  if (tag === 'A' && el.getAttribute('href')) return true;
  const role = el.getAttribute('role');
  if (role === 'button') return true;
  return false;
}

function sendSeen(key, label) {
  if (seenThisLoad.has(key)) return;
  seenThisLoad.add(key);
  post(SEEN_URL, { key, step: currentStep, label });
}

function sendEvent(key, kind) {
  post(EVENT_URL, { key, storeId: currentStoreId, kind });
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
  const el = e.target && e.target.closest ? e.target.closest('button, a[href], [role="button"]') : null;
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

// Call when entering/leaving the store builder. step/storeId keep the current context for key-building.
export function startButtonTracking(step, storeId) {
  currentStep = step; currentStoreId = storeId || null;
  if (active) return;
  try {
    active = true;
    document.addEventListener('click', onClick, true);
  } catch (e) { active = false; }
}

export function updateButtonTrackingContext(step, storeId) {
  currentStep = step; currentStoreId = storeId || null;
}

export function stopButtonTracking() {
  active = false;
  try { document.removeEventListener('click', onClick, true); } catch (e) { /* ignore */ }
  clickHistory = new Map();
}
