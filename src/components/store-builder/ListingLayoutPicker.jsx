import React from 'react';

// Which layouts a store can really use today. Flip a layout to true when it is built.
export const LAYOUT_READY = { classic: true, bento: true, showcase: true, quickorder: true, marketplace: true, split: true };

export const LISTING_LAYOUTS = [
  { id: 'classic',     name: 'Classic',         min: 50,  max: 1000, why: 'Image-first grid. Good all-rounder.' },
  { id: 'bento',       name: 'Bento Box',       min: 10,  max: 60,   why: 'Mixed-size tiles that show off a small range.' },
  { id: 'showcase',    name: 'Showcase Bento',  min: 6,   max: 40,   why: 'Big full-picture tiles. A small arrow opens the product details.' },
  { id: 'quickorder',  name: 'Quick-Order List', min: 100, max: 5000, why: 'Compact rows. Fast repeat and bulk ordering.' },
  { id: 'marketplace', name: 'Marketplace & Deals', min: 100, max: 2000, why: 'Category icons on top, deals and discounts up front.' },
  { id: 'split',       name: 'Split-Screen',    min: 200, max: 5000, why: 'Category list on the side. Best with many categories.' },
];

const fmt = (n) => (n >= 1000 ? n.toLocaleString('en-IN') : String(n));
export const rangeLabel = (l) => `${fmt(l.min)} – ${fmt(l.max)}+ products`;

const G = '#cbd5e1', D = '#94a3b8', A = '#006d2f', W = '#ffffff';
const Box = ({ x, y, w, h, r = 2, fill = W, stroke = G }) => <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={stroke} strokeWidth="1" />;

// Small inline drawings of each layout (no image files to load)
const Thumb = ({ id }) => {
  let body = null;
  if (id === 'classic') {
    body = (<>
      {[14, 34, 54, 74, 94].map(x => <circle key={x} cx={x} cy="10" r="5" fill={x === 14 ? A : G} />)}
      {[0, 1, 2].map(c => [0, 1].map(r => (
        <g key={c + '-' + r}><Box x={6 + c * 37} y={22 + r * 28} w={33} h={25} /><rect x={9 + c * 37} y={25 + r * 28} width={27} height={11} rx="1" fill={G} /><rect x={9 + c * 37} y={39 + r * 28} width={14} height={3} fill={D} /><rect x={27 + c * 37} y={39 + r * 28} width={9} height={5} rx="1" fill={A} /></g>
      )))}
    </>);
  } else if (id === 'bento') {
    body = (<>
      {[6, 28, 50, 72].map((x, i) => <rect key={x} x={x} y="4" width="18" height="7" rx="3" fill={i === 0 ? '#0f172a' : G} />)}
      <Box x={6} y={16} w={108} h={20} /><rect x={9} y={19} width={20} height={14} rx="1" fill={G} /><rect x={34} y={21} width={30} height={3} fill={D} /><rect x={86} y={28} width={24} height={5} rx="1" fill={A} />
      <Box x={6} y={40} w={34} h={36} /><rect x={9} y={43} width={28} height={18} rx="1" fill={G} /><rect x={9} y={65} width={16} height={3} fill={D} />
      <Box x={44} y={40} w={34} h={17} /><rect x={47} y={43} width={14} height={11} rx="1" fill={G} />
      <Box x={82} y={40} w={32} h={17} /><rect x={85} y={43} width={14} height={11} rx="1" fill={G} />
      <Box x={44} y={61} w={70} h={15} /><rect x={47} y={64} width={12} height={9} rx="1" fill={G} /><rect x={96} y={67} width={14} height={4} rx="1" fill={A} />
    </>);
  } else if (id === 'showcase') {
    body = (<>
      <rect x={6} y={6} width={52} height={68} rx="4" fill={G} /><circle cx={50} cy={66} r={5} fill="#0f172a" /><rect x={10} y={60} width={22} height={3} fill={W} /><rect x={10} y={66} width={14} height={3} fill={W} />
      <rect x={62} y={6} width={52} height={32} rx="4" fill={D} /><circle cx={106} cy={30} r={4} fill="#0f172a" />
      <rect x={62} y={42} width={25} height={32} rx="4" fill={G} /><circle cx={80} cy={66} r={3.5} fill="#0f172a" />
      <rect x={91} y={42} width={23} height={32} rx="4" fill={D} /><circle cx={107} cy={66} r={3.5} fill="#0f172a" />
    </>);
  } else if (id === 'quickorder') {
    body = (<>
      {[6, 30, 54].map((x, i) => <rect key={x} x={x} y="4" width="20" height="7" rx="3.5" fill={i === 0 ? '#0f172a' : G} />)}
      {[0, 1, 2, 3].map(r => (
        <g key={r}><Box x={6} y={16 + r * 16} w={108} h={13} /><rect x={9} y={18 + r * 16} width={13} height={9} rx="1" fill={G} /><rect x={26} y={19 + r * 16} width={30} height={3} fill={D} /><rect x={26} y={24 + r * 16} width={18} height={2} fill={G} /><rect x={72} y={19 + r * 16} width={10} height={6} rx="1" fill={G} /><rect x={90} y={19 + r * 16} width={20} height={6} rx="1" fill={A} /></g>
      ))}
    </>);
  } else if (id === 'marketplace') {
    body = (<>
      {[14, 34, 54, 74, 94].map((x, i) => <circle key={x} cx={x} cy="9" r="5" fill={i === 0 ? '#0f172a' : G} />)}
      <Box x={6} y={18} w={108} h={9} stroke="#0f172a" /><rect x={9} y={21} width={36} height={3} fill={D} /><rect x={94} y={20} width={16} height={5} rx="1" fill="#0f172a" />
      {[0, 1].map(c => [0, 1].map(r => (
        <g key={c + '-' + r}><Box x={6 + c * 55} y={31 + r * 24} w={51} h={21} /><rect x={8} y={33} width={0} height={0} /><rect x={9 + c * 55} y={34 + r * 24} width={45} height={9} rx="1" fill={G} /><rect x={9 + c * 55} y={46 + r * 24} width={14} height={3} fill={D} /><rect x={40 + c * 55} y={45 + r * 24} width={11} height={4} rx="1" fill={A} /><rect x={10 + c * 55} y={35 + r * 24} width={9} height={4} rx="1" fill="#0f172a" /></g>
      )))}
    </>);
  } else {
    body = (<>
      <Box x={6} y={4} w={26} h={72} />
      {[0, 1, 2, 3, 4].map(r => <g key={r}><circle cx="13" cy={13 + r * 13} r="4" fill={r === 0 ? A : G} /><rect x={20} y={11 + r * 13} width={9} height={3} fill={r === 0 ? A : D} /></g>)}
      {[0, 1, 2].map(r => (
        <g key={r}><Box x={36} y={4 + r * 25} w={78} h={22} /><rect x={39} y={7 + r * 25} width={16} height={16} rx="1" fill={G} /><rect x={60} y={9 + r * 25} width={30} height={3} fill={D} /><rect x={60} y={15 + r * 25} width={20} height={2} fill={G} /><rect x={96} y={16 + r * 25} width={15} height={5} rx="1" fill={A} /></g>
      ))}
    </>);
  }
  return <svg viewBox="0 0 120 80" className="w-full h-auto rounded-md bg-[#f8fafc]" role="img" aria-label={`${id} layout preview`}>{body}</svg>;
};

const ListingLayoutPicker = ({ value, onChange, productCount = 0 }) => (
  <div>
    <p className="text-xs text-[#556067] mb-3">
      How your categories and products are laid out for shoppers. Colours, zoom and everything else stay the same.
      {productCount > 0 && <> You have <b>{fmt(productCount)}</b> product{productCount === 1 ? '' : 's'}.</>}
    </p>
    {/* One row of five. On a narrow screen the row scrolls sideways instead of wrapping. */}
    <div role="radiogroup" aria-label="Product list layout" className="overflow-x-auto pt-3 pr-3 pb-1">
      <div className="grid grid-cols-6 gap-2 min-w-[760px] items-stretch">
        {LISTING_LAYOUTS.map(l => {
          const ready = LAYOUT_READY[l.id];
          const selected = (value || 'classic') === l.id;
          const fits = productCount >= l.min && productCount <= l.max;
          return (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!ready}
              title={l.why}
              data-testid={`layout-${l.id}`}
              onClick={() => ready && onChange(l.id)}
              className={`relative flex flex-col items-stretch justify-start text-left rounded-xl border-2 p-2 transition-all ${selected ? 'border-[#006d2f] bg-[#f0fdf4] ring-2 ring-[#006d2f]/20' : 'border-[#e0e3e6] bg-white'} ${ready ? 'hover:border-[#006d2f]' : 'opacity-60 cursor-not-allowed'}`}
            >
              {selected && (
                <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#006d2f] text-white flex items-center justify-center text-[11px] font-bold shadow">&#10003;</span>
              )}
              <Thumb id={l.id} />
              <div className="mt-1.5 text-xs font-semibold leading-tight text-[#191c1e]">{l.name}</div>
              <div className="text-[10px] leading-tight mt-0.5" style={{ color: fits ? '#006d2f' : '#8e9eab' }}>
                {fits ? '\u2713 ' : ''}{fmt(l.min)} &ndash; {fmt(l.max)}{l.max >= 1000 ? '+' : ''} products
              </div>
              {!ready && <div className="mt-1 inline-block text-[9px] font-semibold px-1.5 py-0.5 rounded bg-[#eceef1] text-[#556067]">Coming soon</div>}
              {ready && selected && <div className="mt-1 inline-block text-[9px] font-semibold px-1.5 py-0.5 rounded bg-[#006d2f] text-white">Selected</div>}
            </button>
          );
        })}
      </div>
    </div>
    <p className="text-[11px] text-[#8e9eab] mt-2">Green tick = fits the number of products you have now. It is advice only and never blocks a choice.</p>
  </div>
);

export default ListingLayoutPicker;
