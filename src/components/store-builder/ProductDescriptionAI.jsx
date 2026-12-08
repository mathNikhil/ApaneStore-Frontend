import React, { useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'https://api.aapnaestore.com';

// One-click "Write description" for a single product/service in Step 2.
// Sends only what the tenant already entered (name, category, option names,
// sizes) and tells the AI not to invent anything else. The tenant picks one
// draft, edits it, and decides. Nothing is saved until they pick.
export default function ProductDescriptionAI({ product, categoryName, brandData, storeType, onPick }) {
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState([]);
  const [error, setError] = useState('');
  const name = String((product && product.name) || '').trim();
  const noun = storeType === 'service' ? 'service' : 'product';

  const facts = () => {
    const vars = Array.isArray(product && product.variations) ? product.variations : [];
    const optionNames = vars.map((v) => String((v && v.name) || '').trim()).filter(Boolean).slice(0, 6);
    const sizes = vars.flatMap((v) => (v && v.sizes) || [])
      .map((z) => [z && z.size, z && z.unit].filter((x) => x !== undefined && x !== null && String(x).trim() !== '').join(' '))
      .filter(Boolean).slice(0, 6);
    return [
      categoryName ? `Category: ${categoryName}` : '',
      optionNames.length ? `Options: ${optionNames.join(', ')}` : '',
      sizes.length ? `Available sizes: ${sizes.join(', ')}` : '',
      'Use only these facts. Do not invent materials, ingredients, certifications, offers, delivery promises or claims. Write in simple, natural English a shop owner would say, no hype.',
    ].filter(Boolean).join('. ');
  };

  const generate = async () => {
    setLoading(true); setError(''); setOptions([]);
    try {
      const res = await fetch(`${API}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token') || ''}` },
        body: JSON.stringify({
          type: 'product_description',
          productName: name,
          businessType: (brandData && (brandData.businessType || brandData.businessCategory)) || '',
          businessName: (brandData && (brandData.brandName || brandData.storeName)) || '',
          extraContext: facts(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) setError('Please log in again, then try once more.');
      else if (data.success && Array.isArray(data.data)) setOptions(data.data.filter((x) => typeof x === 'string' && x.trim()).slice(0, 3));
      else setError(data.error || 'Could not write a description right now. Please try again.');
    } catch (e) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={generate}
        disabled={loading || !name}
        title={name ? '' : `Add a ${noun} name first`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006d2f] border border-[#bbcbb9] rounded-lg px-3 py-1.5 hover:bg-[#f0faf4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span className="material-symbols-outlined text-base">auto_awesome</span>
        {loading ? 'Writing...' : options.length ? 'Write again' : 'Write description'}
      </button>
      {!name ? <span className="ml-2 text-xs text-[#8e9eab]">Add a {noun} name first.</span> : null}
      {error ? <p className="text-xs text-red-600 mt-1">{error}</p> : null}
      {options.length ? (
        <div className="mt-2 space-y-2">
          <p className="text-[11px] text-[#556067]">AI drafts. Check every detail is true for your {noun} before you use one.</p>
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
