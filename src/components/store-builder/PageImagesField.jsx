import React, { useState } from 'react';
import imageService from '../../services/imageService';
import { compressForPage, PAGE_IMAGE_ACCEPT } from '../../utils/compressImage';
import { pageImages, pageLayout } from '../../utils/profilePages';

// Pictures for one profile page (About Us, Returns, Shipping, Privacy, Terms, FAQ).
// Same rules as the Step 2 banner: JPG/PNG/WebP, any ratio, best 1200 x 509 px, max 500 KB.
// Photos that are too big are shrunk here, so owners never have to resize by hand.
// Stored in profile.pages: About keeps `aboutImages`; the others use `pageImages[id]`. Layout in `imageLayout[id]`.
const LBL = 'block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs';

export default function PageImagesField({ id, pages, setPage, currentStoreId, tenantId }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const list = pageImages(id, pages);
  const layout = pageLayout(id, pages);

  const saveList = (next) => {
    if (id === 'about') setPage('aboutImages', next);
    else setPage('pageImages', { ...((pages && pages.pageImages) || {}), [id]: next });
  };
  const setLayout = (value) => setPage('imageLayout', { ...((pages && pages.imageLayout) || {}), [id]: value });

  const onPick = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!currentStoreId || !tenantId) { setError('Save your store first (go to the previous step and back), then add pictures.'); return; }
    if (PAGE_IMAGE_ACCEPT.indexOf(file.type) === -1) { setError('Please choose a JPG, PNG or WebP picture.'); return; }
    if (file.size > 25 * 1024 * 1024) { setError('This picture is ' + (file.size / 1048576).toFixed(0) + ' MB. Please choose one under 25 MB.'); return; }
    setBusy(true); setError('');
    try {
      var small;
      try { small = await compressForPage(file); }
      catch (err) {
        setError(err && err.message === 'too_big' ? 'This picture could not be made small enough (500 KB). Please try a simpler picture.' : 'Could not read this picture. Try a different JPG or PNG.');
        setBusy(false); return;
      }
      const res = await imageService.uploadImage(currentStoreId, tenantId, 'PAGE_IMAGE', small, id);
      const url = res && res.data && res.data.url;
      if (res && res.success && url) saveList([...list, url].slice(0, 4));
      else setError((res && res.error) || 'Upload failed. Please try again.');
    } catch (err) {
      const d = err && err.response && err.response.data;
      const st = err && err.response && err.response.status;
      setError((d && (d.error || d.message)) || (st === 401 ? 'Your login expired. Refresh the page and sign in again.' : st === 413 ? 'This picture is too large. Try a smaller one.' : !err.response ? 'Could not reach the server. Check your internet and try again.' : 'Upload failed (error ' + st + '). Please try again.'));
    }
    setBusy(false);
  };

  const opt = (value, label, hint) => (
    <label key={value} className={'flex-1 min-w-[150px] cursor-pointer rounded-lg border px-3 py-2 text-xs ' + (layout === value ? 'border-[#006d2f] bg-[#f0faf4]' : 'border-[#bbcbb9] bg-white')}>
      <input type="radio" name={'layout-' + id} className="mr-2" checked={layout === value} onChange={() => setLayout(value)} />
      <span className="font-semibold text-[#191c1e]">{label}</span>
      <span className="block text-[#556067] mt-0.5 ml-5">{hint}</span>
    </label>
  );

  return (
    <div className="mt-5" data-testid={'page-images-' + id}>
      <label className={LBL}>Pictures <span className="text-[#8e9eab] normal-case font-normal">(optional, up to 4)</span></label>
      <div className="flex flex-wrap gap-3 mt-2">
        {list.map((u) => (
          <div key={u} className="relative w-24 h-24 rounded-lg overflow-hidden border border-[#e0e3e6]">
            <img src={u} alt="" className="w-full h-full object-cover" />
            <button type="button" onClick={() => saveList(list.filter((x) => x !== u))} aria-label="Remove picture"
              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center">
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </div>
        ))}
        {list.length < 4 && (
          <label className="w-24 h-24 rounded-lg border-2 border-dashed border-[#bbcbb9] text-[#006d2f] flex flex-col items-center justify-center cursor-pointer hover:bg-[#f0faf4] text-xs font-semibold">
            <span className="material-symbols-outlined">{busy ? 'hourglass_top' : 'add_photo_alternate'}</span>
            {busy ? 'Uploading' : 'Add'}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onPick} disabled={busy} />
          </label>
        )}
      </div>
      {error
        ? <p className="text-xs text-red-600 mt-2">{error}</p>
        : <div className="flex gap-3 mt-2 text-[11px] text-[#556067] flex-wrap"><span>📐 Best 1200×509 px</span><span>📄 PNG/JPG/WebP</span><span>📦 Max 500KB (bigger photos are shrunk for you)</span><span>↔ Any ratio</span></div>}
      {list.length > 0 && (
        <div className="mt-3">
          <label className={LBL}>Where do pictures go?</label>
          <div className="flex gap-2 mt-2 flex-wrap">
            {opt('top', 'Top (default)', 'Pictures above the text')}
            {opt('sides', 'Left and right', 'Pictures beside the text, one side then the other')}
          </div>
        </div>
      )}
    </div>
  );
}
