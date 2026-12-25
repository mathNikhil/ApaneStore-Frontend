import React from 'react';
import SectionImagePicker from './SectionImagePicker';
import { wrapSelection } from '../../utils/richText';

// Paragraph-by-paragraph editor for a profile page. Each paragraph can have ONE picture
// (Top / Left / Right). The parent keeps the plain text field in sync (see Step7 setSections).
const TA = 'w-full bg-[#f2f4f7] border border-[#bbcbb9] rounded-lg px-4 py-3 focus:ring-2 focus:ring-[#25D366] focus:border-[#006d2f] outline-none transition-all resize-y';

const FORMAT_BUTTONS = [
  { label: 'B', style: { fontWeight: 700 }, open: '<b>', close: '</b>' },
  { label: 'I', style: { fontStyle: 'italic' }, open: '<i>', close: '</i>' },
  { label: 'U', style: { textDecoration: 'underline' }, open: '<u>', close: '</u>' },
  { label: 'H', style: { fontWeight: 700 }, open: '<h3>', close: '</h3>' },
];

export default function PageSectionsEditor({ id, sections, onChange, firstFieldId, placeholder, currentStoreId, tenantId }) {
  const patch = (i, change) => onChange(sections.map((s, k) => (k === i ? { ...s, ...change } : s)));
  const applyFormat = (taId, i, openTag, closeTag) => {
    const ta = document.getElementById(taId);
    if (!ta) return;
    const { newValue, newCursor } = wrapSelection(ta, openTag, closeTag);
    patch(i, { t: newValue });
    requestAnimationFrame(() => {
      const el = document.getElementById(taId);
      if (el) { el.focus(); el.setSelectionRange(newCursor, newCursor); }
    });
  };
  const add = () => onChange([...sections, { t: '', image: '', placement: 'top' }]);
  const remove = (i) => onChange(sections.length > 1 ? sections.filter((_, k) => k !== i) : [{ t: '', image: '', placement: 'top' }]);
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= sections.length) return;
    const next = sections.slice(); const t = next[i]; next[i] = next[j]; next[j] = t;
    onChange(next);
  };

  return (
    <div data-testid={'sections-' + id}>
      {sections.map((s, i) => {
        const taId = i === 0 && firstFieldId ? firstFieldId : `sections-ta-${id}-${i}`;
        return (
        <div key={i} className="border border-[#e0e3e6] rounded-xl p-3 mb-3 bg-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#556067]">Paragraph {i + 1}</span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="text-[#556067] disabled:opacity-30"><span className="material-symbols-outlined text-base">arrow_upward</span></button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === sections.length - 1} aria-label="Move down" className="text-[#556067] disabled:opacity-30"><span className="material-symbols-outlined text-base">arrow_downward</span></button>
              {(sections.length > 1 || s.t || s.image) && (
                <button type="button" onClick={() => remove(i)} aria-label="Delete paragraph" className="text-red-400 hover:text-red-600"><span className="material-symbols-outlined text-base">delete</span></button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 mb-1">
            {FORMAT_BUTTONS.map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => applyFormat(taId, i, btn.open, btn.close)}
                style={btn.style}
                className="w-7 h-7 flex items-center justify-center rounded border border-[#bbcbb9] bg-[#f2f4f7] text-xs text-[#3c4a3d] hover:bg-[#e0e3e6]"
                aria-label={btn.label}
              >
                {btn.label}
              </button>
            ))}
          </div>
          <textarea
            id={taId}
            value={s.t}
            onChange={(e) => patch(i, { t: e.target.value.replace(/\n\s*\n/g, '\n') })}
            className={TA}
            rows={i === 0 && sections.length === 1 ? 7 : 4}
            placeholder={i === 0 ? placeholder : 'Write this paragraph…'}
          />
          <SectionImagePicker
            image={s.image} placement={s.placement} refId={id} name={'-' + i}
            currentStoreId={currentStoreId} tenantId={tenantId}
            onChange={(image, placement) => patch(i, { image, placement })}
          />
        </div>
        );
      })}
      <button type="button" onClick={add}
        className="w-full py-2.5 border-2 border-dashed border-[#006d2f] text-[#006d2f] rounded-xl text-sm font-semibold hover:bg-[#f0faf4] transition-all flex items-center justify-center gap-2">
        <span className="material-symbols-outlined text-base">add</span>
        Add paragraph
      </button>
      <p className="text-xs text-[#556067] mt-2">Each paragraph can have one picture. Use Add paragraph for a new paragraph (a blank line inside a box is not needed).</p>
    </div>
  );
}
