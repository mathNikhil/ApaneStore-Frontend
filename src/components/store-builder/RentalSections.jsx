// Rental parts of the store builder (step 2). Only shown for Rent & Sell stores.
//   RentalStoreSettings  store-level rules (switch, advance, late fee, grace, ...)
//   RentalProductSection per-product mode, rates, deposit, buffer, minimum
import React from 'react';
import Card from '../Common/Card';
import Toggle from '../Common/Toggle';

const box = 'w-full px-3 py-2 bg-[#f2f4f7] rounded-lg border border-[#bbcbb9] text-sm outline-none focus:ring-2 focus:ring-[#25D366] focus:border-[#006d2f]';
const lab = 'font-label-md text-label-md text-[#3c4a3d] block uppercase tracking-wider text-xs mb-1';

export const RENTAL_DEFAULTS = {
  enabled: false, advancePercent: 0, lateFeePercent: 0, graceHours: 24,
  pendingExpiryHours: 24, autoCloseDays: 7, autoAcceptHours: 12, terms: '',
};

const Num = ({ label, hint, value, onChange, min = 0, max, step = 1, suffix }) => (
  <div>
    <label className={lab}>{label}</label>
    <div className="flex items-center gap-2">
      <input type="number" className={box} value={value ?? ''} min={min} max={max} step={step}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />
      {suffix && <span className="text-xs text-[#556067] whitespace-nowrap">{suffix}</span>}
    </div>
    {hint && <p className="text-[11px] text-[#8e9eab] mt-1">{hint}</p>}
  </div>
);

export function RentalStoreSettings({ data, onChange }) {
  const d = { ...RENTAL_DEFAULTS, ...(data || {}) };
  const set = (k, v) => onChange({ [k]: v });
  return (
    <Card className="mb-6">
      <div className="flex items-center justify-between mb-1 flex-wrap gap-2">
        <h2 className="font-title-lg text-title-lg text-[#191c1e]">Rental settings</h2>
        <Toggle label="Accept rental requests" checked={!!d.enabled} onChange={() => set('enabled', !d.enabled)} />
      </div>
      <p className="text-xs text-[#556067] mb-4">
        Off by default. While off, customers see your products as normal and no rental option appears.
        Customers only ever see amounts in rupees, never these percentages.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Num label="Advance" suffix="% of rental price" value={d.advancePercent} max={100} onChange={(v) => set('advancePercent', v)}
          hint="Asked at booking, together with the product's security deposit. 0 means no advance." />
        <Num label="Late fee per day" suffix="% of the daily rate" value={d.lateFeePercent} max={500} onChange={(v) => set('lateFeePercent', v)}
          hint="Charged for each started day after the grace period." />
        <Num label="Grace period" suffix="hours" value={d.graceHours} max={168} onChange={(v) => set('graceHours', v)}
          hint="Time after the rental ends to hand the item back, before late fees start." />
        <Num label="Unanswered requests expire after" suffix="hours" min={1} max={168} value={d.pendingExpiryHours} onChange={(v) => set('pendingExpiryHours', v)} />
        <Num label="Auto-close after refund" suffix="days (7 to 10)" min={7} max={10} value={d.autoCloseDays} onChange={(v) => set('autoCloseDays', v)}
          hint="A rental closes by itself this long after the deposit refund, if no problem is raised." />
        <Num label="Courier delivery auto-accepted after" suffix="hours" min={1} max={72} value={d.autoAcceptHours} onChange={(v) => set('autoAcceptHours', v)}
          hint="If the customer does not confirm receipt by then." />
      </div>
      <div className="mt-4">
        <label className={lab}>Rental terms (shown to the customer at checkout)</label>
        <textarea rows={4} className={box} value={d.terms} maxLength={4000} onChange={(e) => set('terms', e.target.value)}
          placeholder="Condition of items, damage, late return, who pays for courier damage..." />
      </div>
    </Card>
  );
}

const MODES = [
  { value: 'buy', title: 'Sell only', desc: 'Customers can only buy' },
  { value: 'rent', title: 'Rent only', desc: 'Customers can only rent' },
  { value: 'both', title: 'Rent and sell', desc: 'Customer chooses' },
];

export function RentalProductSection({ product, onChange }) {
  const r = product.rental || {};
  const mode = ['buy', 'rent', 'both'].includes(r.mode) ? r.mode : 'buy';
  const rates = r.rates || {};
  const patch = (p) => onChange({ ...r, mode, ...p });
  const setRate = (k, v) => patch({ rates: { ...rates, [k]: v } });
  const renting = mode !== 'buy';
  const noRates = renting && !['hour', 'day', 'week', 'month'].some(k => Number(rates[k]) > 0);

  return (
    <div className="mt-3 p-3 rounded-xl border border-[#d6e6d6] bg-[#f6fbf7]">
      <div className="flex items-center gap-2 mb-2">
        <span className="material-symbols-outlined text-base text-[#006d2f]">key</span>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#3c4a3d]">Rental</p>
      </div>
      <div className="grid grid-cols-3 gap-2 mb-3">
        {MODES.map(m => (
          <button key={m.value} type="button" onClick={() => patch({ mode: m.value })}
            className={`p-2 rounded-lg border-2 text-left ${mode === m.value ? 'border-[#006d2f] bg-white' : 'border-[#e0e3e6] bg-white hover:border-[#bbcbb9]'}`}>
            <p className={`text-xs font-semibold ${mode === m.value ? 'text-[#006d2f]' : 'text-[#191c1e]'}`}>{m.title}</p>
            <p className="text-[10px] text-[#556067]">{m.desc}</p>
          </button>
        ))}
      </div>
      {mode === 'rent' && (
        <p className="text-[11px] text-[#556067] mb-3">Rent only hides the sale price from customers. The price stays saved here if you switch back.</p>
      )}
      {renting && (
        <>
          <p className="text-[11px] text-[#556067] mb-2">Fill any of these. Leave the rest empty. The customer is charged the cheapest combination that covers the time they book.</p>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <Num label="Per hour (₹)" value={rates.hour} onChange={(v) => setRate('hour', v)} />
            <Num label="Per day (₹)" value={rates.day} onChange={(v) => setRate('day', v)} />
            <Num label="Per week (₹)" value={rates.week} onChange={(v) => setRate('week', v)} />
            <Num label="Per month (₹)" value={rates.month} onChange={(v) => setRate('month', v)} />
          </div>
          {noRates && <p className="text-[11px] text-red-600 mb-2">Add at least one rental price, or this product cannot be rented.</p>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Num label="Security deposit (₹)" value={r.deposit} onChange={(v) => patch({ deposit: v })} hint="Refunded after return" />
            <Num label="Buffer after return" suffix="hours" value={r.bufferHours} step={0.5} onChange={(v) => patch({ bufferHours: v })} hint="Cleaning or servicing time" />
            <Num label="Minimum rental" suffix="hours" value={r.minHours} step={0.5} onChange={(v) => patch({ minHours: v })} />
          </div>
          <p className="text-[11px] text-[#8e9eab] mt-2">How many units you own is set in Store Admin, under Rentals, Inventory.</p>
        </>
      )}
    </div>
  );
}
