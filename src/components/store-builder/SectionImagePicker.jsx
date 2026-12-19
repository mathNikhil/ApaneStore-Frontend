import React, { useState } from 'react';
import imageService from '../../services/imageService';
import { compressForPage, PAGE_IMAGE_ACCEPT } from '../../utils/compressImage';

// One picture for one paragraph (or one FAQ answer), with its own placement: Top, Left or Right.
// Same rules as the Step 2 banner: JPG/PNG/WebP, any ratio, max 500 KB. Bigger photos are shrunk here
// so owners never have to resize by hand. The picture is shown in full on the store (never cropped).
const PLACEMENTS = [
  { v: 'top', label: 'Top', hint: 'Above the text' },
  { v: 'left', label: 'Left', hint: 'Text on the right' },
  { v: 'right', label: 'Right', hint: 'Text on the left' },
];

export default function SectionImagePicker({ image, placement, onChange, currentStoreId, tenantId, refId, name }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const place = placement || 'top';

  const onPick = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!currentStoreId || !tenantId) { setError('Save your store first (go to the previous step and back), then add pictures.'); return; }
    if (PAGE_IMAGE_ACCEPT.indexOf(file.type) === -1) { setError('Please choose a JPG, PNG or WebP picture.'); return; }
    if (file.size > 25 * 1024 * 1024) { setError('This picture is ' + (file.size / 1048576).toFixed(0) + ' MB. Please choose one under 25 MB.'); return; }
    setBusy(true); setError('');
    try {
      let small;
      try { small = await compressForPage(file); }
      catch (err) {
        setError(err && err.message === 'too_big' ? 'This picture could not be made small enough (500 KB). Please try a simpler picture.' : 'Could not read this picture. Try a different JPG or PNG.');
        setBusy(false); return;
      }
      const res = await imageService.uploadImage(currentStoreId, tenantId, 'PAGE_IMAGE', small, refId);
      const url = res && res.data && res.data.url;
      if (res && res.success && url) onChange(url, place);
      else setError((res && res.error) || 'Upload failed. Please try again.');
    } catch (err) {
      const d = err && err.response && err.response.data;
      const st = err && err.response && err.response.status;
      setError((d && (d.error || d.message)) || (st === 401 ? 'Your login expired. Refresh the page and sign in again.' : st === 413 ? 'This picture is too large. Try a smaller one.' : !err.response ? 'Could not reach the server. Check your internet and try again.' : 'Upload failed (error ' + st + '). Please try again.'));
    }
    setBusy(false);
  };

  return (
    <div className="mt-3" data-testid={'picker-' + refId}>
      {!image ? (
        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-[#006d2f] text-[#006d2f] text-xs font-semibold cursor-pointer hover:bg-[#f0faf4]">
          <span className="material-symbols-outlined text-base">{busy ? 'hourglass_top' : 'add_photo_alternate'}</span>
          {busy ? 'Uploading…' : 'Add a picture to this paragraph'}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onPick} disabled={busy} data-testid={'file-' + refId} />
        </label>
      ) : (
        <div className="flex gap-3 items-start">
          <img src={image} alt="" className="rounded-lg border border-[#e0e3e6] bg-[#f2f4f7]" style={{ width: 96, maxHeight: 140, objectFit: 'contain' }} />
          <div className="flex-1 min-w-0">
            <div className="flex gap-2 flex-wrap">
              {PLACEMENTS.map((o) => (
                <label key={o.v} className={'cursor-pointer rounded-lg border px-3 py-1.5 text-xs ' + (place === o.v ? 'border-[#006d2f] bg-[#f0faf4]' : 'border-[#bbcbb9] bg-white')}>
                  <input type="radio" name={'place-' + refId + (name || '')} className="mr-1.5" checked={place === o.v} onChange={() => onChange(image, o.v)} />
                  <span className="font-semibold text-[#191c1e]">{o.label}</span>
                  <span className="text-[#556067]"> · {o.hint}</span>
                </label>
              ))}
            </div>
            <div className="flex gap-3 mt-2 text-xs">
              <label className="text-[#006d2f] font-semibold cursor-pointer">
                {busy ? 'Uploading…' : 'Replace picture'}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onPick} disabled={busy} />
              </label>
              <button type="button" onClick={() => onChange('', place)} className="text-red-500 font-semibold">Remove picture</button>
            </div>
          </div>
        </div>
      )}
      {error
        ? <p className="text-xs text-red-600 mt-2">{error}</p>
        : <p className="text-[11px] text-[#556067] mt-2">JPG, PNG or WebP · max 500 KB (bigger photos are shrunk for you) · any size, shown in full · best 1200×509 px</p>}
    </div>
  );
}
