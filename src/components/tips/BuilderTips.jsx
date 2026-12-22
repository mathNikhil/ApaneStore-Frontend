import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TIPS, CTX } from './tipsContent';

// First-time tips. Shows the tips for a page or builder step once, then stays quiet.
//  - "Don't show tips again" (on every tip) turns them all off for this browser.
//  - The builder's Help button fires the 'ae-tips-start' event to show this step's tips again.
const who = () => {
  try { const u = JSON.parse(localStorage.getItem('user') || '{}'); return String(u.id || u.phone || u.mobile || 'anon'); }
  catch { return 'anon'; }
};
const offKey = () => `ae_tips_off_${who()}`;
const seenKey = () => `ae_tips_seen_${who()}`;
const isOff = () => { try { return localStorage.getItem(offKey()) === '1'; } catch { return false; } };
const setOff = (on) => { try { on ? localStorage.setItem(offKey(), '1') : localStorage.removeItem(offKey()); } catch { /* storage blocked */ } };
const readSeen = () => { try { return JSON.parse(localStorage.getItem(seenKey()) || '{}') || {}; } catch { return {}; } };
const markSeen = (k) => { try { localStorage.setItem(seenKey(), JSON.stringify({ ...readSeen(), [k]: true })); } catch { /* storage blocked */ } };

const ctxKey = () => `ae_tips_ctx_${who()}`;
const readCtx = () => { try { return JSON.parse(localStorage.getItem(ctxKey()) || '{}') || {}; } catch { return {}; } };
const markCtx = (ids) => { try { const o = readCtx(); ids.forEach((id) => { o[id] = true; }); localStorage.setItem(ctxKey(), JSON.stringify(o)); } catch { /* storage blocked */ } };

const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
const notCard = (el) => !el.closest('[data-tips-card]');

function findTarget(tip) {
  if (tip.heading) {
    // A section heading only (never a button or tab with the same words).
    const want = tip.heading.toLowerCase();
    for (const el of document.querySelectorAll('h1,h2,h3,h4')) {
      if (!visible(el) || !notCard(el)) continue;
      const t = (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (t.includes(want) && t.length < want.length + 30) return el;
    }
    return null;
  }
  if (tip.target) {
    for (const el of document.querySelectorAll(tip.target)) if (visible(el) && notCard(el)) return el;
  }
  if (tip.text) {
    const want = tip.text.toLowerCase();
    for (const sel of ['button', 'h1,h2,h3,h4,h5,label,legend', 'p,span,div']) {
      let best = null; let bestLen = Infinity;
      document.querySelectorAll(sel).forEach((el) => {
        if (!visible(el) || !notCard(el)) return;
        const t = (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (t.includes(want) && t.length < want.length + 40 && t.length < bestLen) { best = el; bestLen = t.length; }
      });
      if (best) return best;
    }
  }
  return null;
}

const BuilderTips = ({ page }) => {
  const [list, setList] = useState(null);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const [off, setOffState] = useState(isOff());
  const [cardH, setCardH] = useState(180);
  const cardRef = useRef(null);
  const nextRef = useRef(null);

  const start = useCallback((force) => {
    const all = TIPS[page] || [];
    let usable = all.filter((t) => findTarget(t));
    // The Tips button also explains whatever is open on screen right now (an open product, an open tab).
    if (force) {
      const here = (CTX[page] || []).filter((t) => findTarget(t));
      usable = usable.concat(here);
      if (!usable.length) return;
    }
    if (!usable.length) { if (!force) markSeen(page); return; }
    setOffState(isOff());
    setI(0);
    setList(usable);
    if (!force) markSeen(page);
    else markCtx(usable.filter((t) => t.id).map((t) => t.id));
  }, [page]);

  // First visit to this page or step.
  useEffect(() => {
    if (!TIPS[page] || isOff() || readSeen()[page]) return undefined;
    const t = setTimeout(() => { if (!openRef.current) start(false); }, 900);
    return () => clearTimeout(t);
  }, [page, start]);

  // Tips that wait for something to appear (a product being added, a tab being opened).
  // They show once, together with the others in their group, and only while tips are on.
  const openRef = useRef(false);
  const checkRef = useRef(null);
  useEffect(() => {
    openRef.current = !!list;
  }, [list]);
  useEffect(() => {
    const ctx = CTX[page];
    if (!ctx) return undefined;
    let timer;
    const check = () => {
      if (isOff() || openRef.current) return;
      if (TIPS[page] && !readSeen()[page]) return; // the step's own tips go first
      const seen = readCtx();
      const fresh = ctx.filter((t) => !seen[t.id] && findTarget(t));
      if (!fresh.length) return;
      const g = fresh[0].group;
      const batch = fresh.filter((t) => t.group === g);
      markCtx(batch.map((t) => t.id));
      setOffState(false);
      setI(0);
      setList(batch);
    };
    checkRef.current = check;
    const mo = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(check, 650); });
    mo.observe(document.body, { childList: true, subtree: true });
    timer = setTimeout(check, 1500);
    return () => { mo.disconnect(); clearTimeout(timer); checkRef.current = null; };
  }, [page]);

  // Help button.
  useEffect(() => {
    const on = () => start(true);
    window.addEventListener('ae-tips-start', on);
    return () => window.removeEventListener('ae-tips-start', on);
  }, [start]);

  const tip = list ? list[i] : null;

  const measure = useCallback(() => {
    if (!tip) return;
    const el = findTarget(tip);
    if (!el) { setRect(null); return; }
    const r = el.getBoundingClientRect();
    // A very tall target (a whole tab or card): point at its top strip so the tip does not cover it.
    const h = r.height > window.innerHeight * 0.5 ? 56 : r.height;
    setRect({ top: r.top, left: r.left, width: r.width, height: h, bottom: r.top + h, right: r.right });
  }, [tip]);

  // Bring the thing into view, then follow it while the page scrolls or resizes.
  useEffect(() => {
    if (!tip) return undefined;
    const el = findTarget(tip);
    if (el) el.scrollIntoView({ block: el.getBoundingClientRect().height > window.innerHeight * 0.5 ? 'start' : 'center', behavior: 'auto' });
    measure();
    const timers = [60, 250, 600].map((ms) => setTimeout(measure, ms));
    window.addEventListener('scroll', measure, true);
    window.addEventListener('resize', measure);
    return () => { timers.forEach(clearTimeout); window.removeEventListener('scroll', measure, true); window.removeEventListener('resize', measure); };
  }, [tip, measure]);

  useLayoutEffect(() => { if (cardRef.current) setCardH(cardRef.current.offsetHeight); }, [tip, rect]);
  useEffect(() => { if (tip && nextRef.current) nextRef.current.focus(); }, [tip]);

  const close = useCallback(() => { setList(null); setRect(null); setTimeout(() => { if (checkRef.current) checkRef.current(); }, 700); }, []);
  useEffect(() => {
    if (!list) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [list, close]);

  if (!list || !tip) return null;

  const last = i === list.length - 1;
  const vw = window.innerWidth; const vh = window.innerHeight;
  const small = vw < 640;
  const W = Math.min(340, vw - 24);
  let pos;
  if (!rect || small) {
    pos = { left: 12, right: 12, bottom: 12 };
  } else {
    // Try below, above, right, then left of the target. Take the first spot where the whole card fits,
    // so the card never covers the thing it points at.
    const gap = 14;
    const clampL = (x) => Math.min(Math.max(12, x), vw - W - 12);
    const clampT = (y) => Math.min(Math.max(12, y), vh - cardH - 12);
    const tries = [
      { top: rect.bottom + gap, left: clampL(rect.left), ok: rect.bottom + gap + cardH <= vh - 12 },
      { top: rect.top - cardH - gap, left: clampL(rect.left), ok: rect.top - cardH - gap >= 12 },
      { top: clampT(rect.top), left: rect.right + gap, ok: rect.right + gap + W <= vw - 12 },
      { top: clampT(rect.top), left: rect.left - W - gap, ok: rect.left - W - gap >= 12 },
    ];
    const pick = tries.find((t) => t.ok) || tries[0];
    pos = { top: clampT(pick.top), left: clampL(pick.left), width: W };
  }

  return createPortal(
    <>
      {rect && (
        <div
          aria-hidden="true"
          data-testid="tips-spot"
          style={{
            position: 'fixed', top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12,
            borderRadius: 10, border: '2px solid #25D366', boxShadow: '0 0 0 9999px rgba(15,17,23,0.55)',
            pointerEvents: 'none', zIndex: 199, transition: 'all .18s ease',
          }}
        />
      )}
      <div
        ref={cardRef}
        data-tips-card=""
        data-testid="tips-card"
        role="dialog"
        aria-label={tip.title}
        style={{
          position: 'fixed', zIndex: 200, background: '#fff', borderRadius: 14, padding: 16,
          boxShadow: '0 12px 40px rgba(0,0,0,0.28)', border: '1px solid #bbcbb9', color: '#191c1e',
          fontFamily: 'inherit', ...pos,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#006d2f', letterSpacing: 0.5 }}>TIP {i + 1} OF {list.length}</span>
          <button type="button" data-testid="tips-skip" onClick={close} style={{ fontSize: 12, color: '#556067', background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>Skip</button>
        </div>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{tip.title}</div>
        <div style={{ fontSize: 14, lineHeight: 1.45, color: '#3c4a3d', marginBottom: 12 }}>{tip.body}</div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#556067', marginBottom: 12, cursor: 'pointer' }}>
          <input
            type="checkbox"
            data-testid="tips-off"
            checked={off}
            onChange={(e) => { setOff(e.target.checked); setOffState(e.target.checked); }}
          />
          Don't show tips again
        </label>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            type="button" data-testid="tips-back" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}
            style={{ fontSize: 13, color: '#556067', background: 'none', border: 'none', cursor: i === 0 ? 'default' : 'pointer', opacity: i === 0 ? 0.35 : 1, padding: '8px 4px' }}
          >Back</button>
          <button
            ref={nextRef} type="button" data-testid="tips-next"
            onClick={() => (last ? close() : setI(i + 1))}
            style={{ fontSize: 14, fontWeight: 700, background: '#25D366', color: '#005523', border: 'none', borderRadius: 10, padding: '9px 18px', cursor: 'pointer' }}
          >{last ? 'Got it' : 'Next'}</button>
        </div>
      </div>
    </>,
    document.body
  );
};

export default BuilderTips;
