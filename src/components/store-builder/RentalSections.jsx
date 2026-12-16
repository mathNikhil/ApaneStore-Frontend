// Rental parts of the store builder (step 2). Only shown for Rent & Sell stores.
//   RentalStoreSettings  store-level rules (switch, advance, late fee, grace, ...), all in one row
//   RentalProductSection per-product Sell / Rent switches, rates, deposit, and what the customer will see
import React, { useState } from 'react';
import Card from '../Common/Card';
import Toggle from '../Common/Toggle';

const box = 'px-2 py-1.5 bg-[#f2f4f7] rounded-lg border border-[#bbcbb9] text-sm outline-none focus:ring-2 focus:ring-[#25D366] focus:border-[#006d2f]';
const lab = 'text-[11px] font-semibold uppercase tracking-wide text-[#3c4a3d]';

export const RENTAL_DEFAULTS = {
  enabled: false, advancePercent: 0, lateFeePercent: 0, graceHours: 24, handoverMode: 'walkin',
  pendingExpiryHours: 24, autoCloseDays: 7, autoAcceptHours: 12, terms: '',
};

// A small "i" that shows its note on hover, keyboard focus or tap.
function InfoTip({ text }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex align-middle" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-label="More information" onClick={() => setOpen(o => !o)} onBlur={() => setOpen(false)}
        className="ml-1 w-4 h-4 rounded-full border border-[#8e9eab] text-[#556067] text-[10px] leading-none font-bold flex items-center justify-center hover:bg-[#e8f0e8]">i</button>
      {open && (
        <span role="tooltip" className="absolute z-30 left-1/2 -translate-x-1/2 top-5 w-56 p-2 rounded-lg bg-[#191c1e] text-white text-[11px] font-normal normal-case tracking-normal leading-snug shadow-lg">
          {text}
        </span>
      )}
    </span>
  );
}

const Field = ({ label, tip, value, onChange, min = 0, max, step = 1, suffix, width = 'w-20' }) => (
  <div className="flex flex-col">
    <span className={lab}>{label}{tip && <InfoTip text={tip} />}</span>
    <div className="flex items-center gap-1 mt-1">
      <input type="number" className={`${box} ${width}`} value={value ?? ''} min={min} max={max} step={step}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />
      {suffix && <span className="text-xs text-[#556067]">{suffix}</span>}
    </div>
  </div>
);

export function RentalStoreSettings({ data, onChange }) {
  const d = { ...RENTAL_DEFAULTS, ...(data || {}) };
  const set = (k, v) => onChange({ [k]: v });
  return (
    <Card className="mb-6">
      <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
        <h2 className="font-title-lg text-title-lg text-[#191c1e]">
          Rental settings
          <InfoTip text="Off by default. While off, customers see your products as normal and no rental option appears. Customers only ever see amounts in rupees, never these percentages." />
        </h2>
        <Toggle label="Accept rental requests" checked={!!d.enabled} onChange={() => set('enabled', !d.enabled)} />
      </div>
      <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
        <Field width="w-14" label="Late fee / day" suffix="%" max={500} value={d.lateFeePercent} onChange={(v) => set('lateFeePercent', v)}
          tip="Percent of the product's daily rate, charged for each started day after the grace period. Rent, late fee and damage are all taken from the customer's security deposit when the item is returned." />
        <Field width="w-14" label="Grace" suffix="hrs" max={168} value={d.graceHours} onChange={(v) => set('graceHours', v)}
          tip="Time after the rental ends to hand the item back before late fees start. It applies only if the customer asked for the return before the rental ended." />
        <Field width="w-14" label="Request expiry" suffix="hrs" min={1} max={168} value={d.pendingExpiryHours} onChange={(v) => set('pendingExpiryHours', v)}
          tip="A rental request you do not answer in this time expires by itself. Nothing is reserved for a pending request." />
        <Field width="w-14" label="Auto-close" suffix="days" min={7} max={10} value={d.autoCloseDays} onChange={(v) => set('autoCloseDays', v)}
          tip="A rental closes by itself this many days (7 to 10) after the deposit refund, if no problem is raised." />
        <Field width="w-14" label="Auto-accept" suffix="hrs" min={1} max={72} value={d.autoAcceptHours} onChange={(v) => set('autoAcceptHours', v)}
          tip="If the customer does not confirm receipt within this many hours of delivery, it counts as accepted." />
      </div>
      <div className="mt-4">
        <span className={lab}>Delivery and pickup<InfoTip text="Decides when the rental clock starts. The customer's chosen length is kept, and the period counts from the moment they receive the item." /></span>
        <div className="mt-1 grid gap-2 sm:grid-cols-3">
          {[['walkin', 'Walk-in store', 'Customer collects and returns at your store. The clock starts when you hand it over.'],
            ['company_delivery', 'We deliver and collect (our cost)', 'You drop it and pick it up at your cost. The clock starts when you mark it delivered.'],
            ['customer_delivery', 'We deliver and collect (customer pays)', 'You drop it and pick it up, charged to the customer. The clock starts when you mark it delivered.']].map(([k, t, note]) => (
            <label key={k} className="flex items-start gap-2 p-2 rounded-lg border cursor-pointer" style={{ borderColor: d.handoverMode === k ? '#006d2f' : '#bbcbb9', background: d.handoverMode === k ? '#f0fdf4' : '#fff' }}>
              <input type="radio" name="handoverMode" checked={d.handoverMode === k} onChange={() => set('handoverMode', k)} className="mt-1" />
              <span><span className="block text-sm font-semibold text-[#191c1e]">{t}</span><span className="block text-xs text-[#3c4a3d]">{note}</span></span>
            </label>))}
        </div>
        <p className="text-xs text-[#3c4a3d] mt-1">Return within the grace period after the rental ends: no late fee. After the grace period, the late fee starts. Delivery charges are not collected here; agree them with the customer.</p>
      </div>
      <div className="mt-4">
        <span className={lab}>Rental terms<InfoTip text="Shown to the customer when they book. Cover item condition, damage, late return and who pays for courier damage." /></span>
        <textarea rows={2} className={`${box} w-full mt-1`} value={d.terms} maxLength={4000} onChange={(e) => set('terms', e.target.value)}
          placeholder="Condition of items, damage, late return, who pays for courier damage..." />
      </div>
    </Card>
  );
}

const rupees = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

// Lowest sale price across the product's variations and sizes, after the product discount.
function saleFrom(product) {
  const prices = [];
  (product.variations || []).forEach(v => (v.sizes || []).forEach(s => { const p = Number(s.price); if (p > 0) prices.push(p); }));
  if (!prices.length) return null;
  const disc = Math.min(100, Math.max(0, Number(product.discount) || 0));
  return Math.round(Math.min(...prices) * (1 - disc / 100) * 100) / 100;
}

// Rate sheet check. When the week or month rate is too cheap compared with the day rate, the last days of that
// period all cost the same, so customers book the whole period and keep the item longer than they need.
// Returns amber warnings; never blocks saving.
export function rentRateGaps(rates) {
  const day = Number(rates && rates.day), week = Number(rates && rates.week), month = Number(rates && rates.month);
  const out = [];
  if (!(day > 0)) return out;
  const rs = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  if (week > 0) {
    const from = Math.min(7, Math.ceil(week / day));
    if (week < day * 5) out.push({ key: 'week', text: `Week rate is only ${(week / day).toFixed(1)} times the day rate, so customers pay the same from day ${from} to day 7 and will book the full week. Aim for 5 to 6 times the day rate (${rs(day * 5)} to ${rs(day * 6)}).` });
  }
  if (month > 0) {
    // cheapest way to cover d days without the month rate, using the day and week rates
    const best = [0];
    for (let d = 1; d <= 30; d++) { best[d] = best[d - 1] + day; if (week > 0) best[d] = Math.min(best[d], best[Math.max(0, d - 7)] + week); }
    let from = 31; for (let d = 1; d <= 30; d++) if (best[d] >= month) { from = d; break; }
    if (from < 20) out.push({ key: 'month', text: `Month rate is cheap: customers pay the same from day ${from} to day 30, so they will keep the item ${30 - from} extra days for free. Aim for about 20 to 22 times the day rate (${rs(day * 20)} to ${rs(day * 22)}).` });
  }
  return out;
}

export function RentalProductSection({ product, onChange }) {
  const r = product.rental || {};
  const mode = ['buy', 'rent', 'both'].includes(r.mode) ? r.mode : 'buy';
  const rates = r.rates || {};
  const sells = mode === 'buy' || mode === 'both';
  const rents = mode === 'rent' || mode === 'both';
  const depMode = ['fixed', 'percent', 'multiplier'].includes(r.depositMode) ? r.depositMode : 'fixed';
  const patch = (p) => onChange({ ...r, mode, ...p });
  const setRate = (k, v) => patch({ rates: { ...rates, [k]: v } });
  const pick = (nextSell, nextRent) => {
    if (!nextSell && !nextRent) return; // a product has to be sold, rented, or both
    patch({ mode: nextSell && nextRent ? 'both' : nextRent ? 'rent' : 'buy' });
  };
  const rateGaps = rentRateGaps(rates);
  const rateParts = [['hour', 'hour'], ['day', 'day'], ['week', 'week'], ['month', 'month']].filter(([k]) => Number(rates[k]) > 0).map(([k, l]) => `${rupees(rates[k])}/${l}`);
  const noRates = rents && rateParts.length === 0;
  const sale = saleFrom(product);

  return (
    <div className="mt-3 p-3 rounded-xl border border-[#d6e6d6] bg-[#f6fbf7]" data-testid="rental-product-section">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#3c4a3d]">
          <span className="material-symbols-outlined text-base text-[#006d2f]">key</span>Rental
          <InfoTip text="Switch Sell and Rent on or off for this product. Turning Rent off hides renting from customers straight away, and your rates stay saved. At least one of the two must stay on." />
        </span>
        <Toggle label="Sell" checked={sells} disabled={sells && !rents} onChange={() => pick(!sells, rents)} />
        <Toggle label="Rent" checked={rents} disabled={rents && !sells} onChange={() => pick(sells, !rents)} />
      </div>

      {rents && (
        <>
          <div className="flex flex-wrap items-end gap-x-4 gap-y-3 mt-3">
            <Field label="Per hour" suffix="₹" value={rates.hour} onChange={(v) => setRate('hour', v)} tip="Fill any of the four rates and leave the rest empty. The customer is charged the cheapest combination that covers the time they book." />
            <Field label="Per day" suffix="₹" value={rates.day} onChange={(v) => setRate('day', v)} />
            <Field label="Per week" suffix="₹" value={rates.week} onChange={(v) => setRate('week', v)} />
            <Field label="Per month" suffix="₹" value={rates.month} onChange={(v) => setRate('month', v)} />
            <div className="flex flex-col">
              <span className={lab}>Deposit method<InfoTip text="How the security deposit is worked out. Fixed: one amount. Percent of item value: for costly items, usually 20 to 50 percent. Days of rent: a quick rule of thumb, with a cap. It does not change with how long the item is rented. Rent, late fee and damage are taken from it at return." /></span>
              <select className={`${box} w-44 mt-1`} value={depMode} onChange={(e) => patch({ depositMode: e.target.value })} data-testid="deposit-mode">
                <option value="fixed">Fixed amount</option>
                <option value="percent">Percent of item value</option>
                <option value="multiplier">Days of rent</option>
              </select>
            </div>
            {depMode === 'fixed' && <Field label="Deposit" suffix="₹" value={r.deposit} onChange={(v) => patch({ deposit: v })} tip="Per item. Refunded after the item is returned and checked." />}
            {depMode === 'percent' && <>
              <Field label="Deposit" suffix="% of value" width="w-16" max={500} value={r.depositPercent} onChange={(v) => patch({ depositPercent: v })} tip="Share of the item's value held as deposit, per item." />
              <Field label="Item value" suffix="₹" value={r.itemValue} onChange={(v) => patch({ itemValue: v })} tip="What it costs you to replace the item. Leave empty to use the price you sell it at, for the size the customer picks." />
            </>}
            {depMode === 'multiplier' && <>
              <Field label="Deposit" suffix="x daily rent" width="w-16" step={0.5} max={100} value={r.depositMultiplier} onChange={(v) => patch({ depositMultiplier: v })} tip="For example 2 means two days of the daily rate." />
              <Field label="Cap" suffix="₹" value={r.depositCap} onChange={(v) => patch({ depositCap: v })} tip="Highest deposit allowed. Leave empty for no cap." />
            </>}
            <Field label="Buffer" suffix="hrs" step={0.5} width="w-16" value={r.bufferHours} onChange={(v) => patch({ bufferHours: v })} tip="Time kept free after each return for cleaning or servicing." />
            <Field label="Minimum" suffix="hrs" step={0.5} width="w-16" value={r.minHours} onChange={(v) => patch({ minHours: v })} tip="Shortest rental a customer can book." />
          </div>
          {depMode === 'percent' && !(Number(r.itemValue) > 0) && sale == null && <p className="text-[11px] text-red-600 mt-2">Add an item value or a sale price, or the deposit will be zero.</p>}
          {rateGaps.map((g) => <p key={g.key} className="text-[11px] text-amber-700 mt-2" data-testid={`rate-gap-${g.key}`}>{g.text}</p>)}
          {noRates && <p className="text-[11px] text-red-600 mt-2">Add at least one rental price, or customers cannot rent this product.</p>}
          <p className="text-[11px] text-[#8e9eab] mt-2">How many units you own: use the rent_instock column in your Excel file, or set it in Store Admin under Rentals, Stock.</p>
        </>
      )}

      <div className="mt-3 pt-2 border-t border-[#d6e6d6] text-xs text-[#191c1e]" data-testid="rental-summary">
        <span className="font-semibold text-[#3c4a3d]">Customer sees: </span>
        {sells && <span>Buy {sale != null ? `from ${rupees(sale)}` : <em className="text-[#8e9eab]">add a price above</em>}</span>}
        {sells && rents && <span className="mx-2 text-[#bbcbb9]">|</span>}
        {rents && <span>Rent {rateParts.length ? rateParts.join(' · ') : <em className="text-[#8e9eab]">add a rate</em>}{depMode === 'fixed' && Number(r.deposit) > 0 ? ` · deposit ${rupees(r.deposit)}` : ''}{depMode === 'percent' && Number(r.depositPercent) > 0 ? ` · deposit ${r.depositPercent}% of value` : ''}{depMode === 'multiplier' && Number(r.depositMultiplier) > 0 ? ` · deposit ${r.depositMultiplier}x daily rent` : ''}</span>}
        {!rents && <span className="ml-2 text-[#8e9eab]">(renting is off for this product)</span>}
        {!sells && <span className="ml-2 text-[#8e9eab]">(sale price hidden)</span>}
      </div>
    </div>
  );
}
