import React, { useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'https://api.aapnaestore.com';
const ASK_KEY = 'ai_what_you_sell';

// What a store sells, in a few words, taken from the tenant's own categories.
// Used when the tenant has not told us a business type.
export function categoriesLabel(categories, max = 2) {
  const names = (categories || []).map((c) => String((c && c.name) || '').trim()).filter(Boolean);
  return names.slice(0, max).join(' & ');
}

const toList = (type, data) => {
  if (Array.isArray(data)) {
    const items = data.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim());
    if (type === 'keywords') return items.length ? [items.join(', ')] : [];
    return items.slice(0, 5);
  }
  if (data && typeof data.about === 'string' && data.about.trim()) return [data.about.trim()];
  return [];
};

// One "write it for me" button, used the same way next to every field.
// - type:       what to write (store_name, tagline, about_us, seo_title, ...)
// - getInput:   returns the facts to write from (businessType, businessName, productName, extraContext)
// - onPick:     called with the chosen text; nothing is saved until the tenant picks one
// - fallback:   optional; builds a plain draft from the tenant's own data when the AI cannot answer
// - askLabel:   optional one-line question shown above the button (e.g. "What do you sell?")
// - note:       optional line shown with the suggestions (e.g. check policy terms are true)
export default function AIWriteButton({
  type, label = 'Write for me', getInput, onPick, fallback, askLabel, askPlaceholder,
  note, disabled = false, disabledHint = '',
}) {
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState([]);
  const [message, setMessage] = useState('');
  const [fromFallback, setFromFallback] = useState(false);
  const [ask, setAsk] = useState(() => { try { return localStorage.getItem(ASK_KEY) || ''; } catch (e) { return ''; } });

  const changeAsk = (v) => { setAsk(v); try { localStorage.setItem(ASK_KEY, v); } catch (e) { /* optional */ } };

  const useFallback = () => {
    let list = [];
    try { list = fallback ? (fallback() || []).filter((x) => typeof x === 'string' && x.trim()) : []; } catch (e) { list = []; }
    if (list.length) { setOptions(list); setFromFallback(true); }
    else setMessage('Suggestions are not available right now. Please try again in a few minutes.');
  };

  const generate = async () => {
    setLoading(true); setMessage(''); setOptions([]); setFromFallback(false);
    try {
      const input = (getInput && getInput(ask)) || {};
      const res = await fetch(`${API}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token') || ''}` },
        body: JSON.stringify({ type, businessType: '', businessName: '', productName: '', targetCustomer: '', extraContext: '', ...input }),
      });
      const data = await res.json().catch(() => ({}));
      const list = data.success ? toList(type, data.data) : [];
      if (res.status === 401) setMessage('Please log in again, then try once more.');
      else if (list.length) setOptions(list);
      else if (res.status === 429 && data.error && /used today/i.test(data.error)) setMessage(data.error);
      else useFallback();
    } catch (e) {
      useFallback();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-2">
      {askLabel ? (
        <div className="mb-2">
          <label className="block text-[11px] font-semibold text-[#556067] mb-1">{askLabel}</label>
          <input
            type="text"
            value={ask}
            onChange={(e) => changeAsk(e.target.value.slice(0, 120))}
            placeholder={askPlaceholder || ''}
            className="w-full px-3 py-2 bg-white border border-[#bbcbb9] rounded-lg text-sm focus:outline-none focus:border-[#006d2f]"
          />
        </div>
      ) : null}
      <button
        type="button"
        onClick={generate}
        disabled={loading || disabled || (!!askLabel && !ask.trim())}
        title={disabled ? disabledHint : ''}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006d2f] border border-[#bbcbb9] rounded-lg px-3 py-1.5 hover:bg-[#f0faf4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span className="material-symbols-outlined text-base">auto_awesome</span>
        {loading ? 'Writing...' : options.length ? 'Try again' : label}
      </button>
      {disabled && disabledHint ? <span className="ml-2 text-xs text-[#8e9eab]">{disabledHint}</span> : null}
      {message ? <p className="text-xs text-[#556067] mt-1">{message}</p> : null}
      {options.length ? (
        <div className="mt-2 space-y-2">
          <p className="text-[11px] text-[#556067]">
            {fromFallback ? 'A starting draft from your details. Edit it to make it yours.' : 'Drafts to start from. Check every detail is true before you use one.'}
            {note ? ` ${note}` : ''}
          </p>
          {options.map((text, i) => (
            <div key={i} className="rounded-lg border border-[#e0e3e6] bg-white p-3">
              <p className="text-sm text-[#191c1e] whitespace-pre-line">{text}</p>
              <button
                type="button"
                onClick={() => { onPick(text); setOptions([]); }}
                className="mt-2 text-xs font-semibold text-white bg-[#006d2f] rounded-lg px-3 py-1.5 hover:opacity-90"
              >
                Use this
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
