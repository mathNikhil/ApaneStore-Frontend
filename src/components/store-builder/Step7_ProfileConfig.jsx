import AIWriteButton, { categoriesLabel } from './AIWriteButton';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStoreBuilder } from '../../Context/StoreBuilderContext';
import StoreBuilderLayout from './StoreBuilderLayout';
import { SeoHealthMeter } from './SeoQuality';
import Card from '../Common/Card';
import Input from '../Common/Input';
import imageService from '../../services/imageService';

const Step7_ProfileConfig = () => {
  const navigate = useNavigate();
  const { profileData, setProfileData, productData, brandData, currentStoreId, saveStore, storeType, currentSubdomain, storeStatus, tenantId } = useStoreBuilder();
  const profileDataRef = React.useRef(false);

  // Sitemap link — only real once the store is published (draft stores 404).
  const sitemapUrl = currentSubdomain ? `https://${currentSubdomain}.aapnaestore.com/sitemap.xml` : '';
  const sitemapReady = !!sitemapUrl && storeStatus === 'published';
  const [sitemapCopied, setSitemapCopied] = useState(false);
  const copySitemapUrl = async () => {
    try {
      await navigator.clipboard.writeText(sitemapUrl);
    } catch (e) {
      // clipboard API blocked (http / old browser): fall back to a hidden textarea
      const ta = document.createElement('textarea');
      ta.value = sitemapUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      document.body.removeChild(ta);
    }
    setSitemapCopied(true);
    setTimeout(() => setSitemapCopied(false), 2000);
  };

  var hasProducts = false;
  if (productData.categories) {
    for (var i = 0; i < productData.categories.length; i++) {
      if (productData.categories[i].products && productData.categories[i].products.length > 0) {
        hasProducts = true;
        break;
      }
    }
  }

  var [profile, setProfile] = useState({
    officeNumber: profileData.officeNumber || '',
    storeAddress: profileData.storeAddress || '',
    supportTime: profileData.supportTime || '9:00 AM - 6:00 PM',
    supportEmail: profileData.supportEmail || '',
    aboutUs: profileData.aboutUs || '',
    facebook: profileData.socialLinks && profileData.socialLinks.facebook ? profileData.socialLinks.facebook : '',
    instagram: profileData.socialLinks && profileData.socialLinks.instagram ? profileData.socialLinks.instagram : '',
    twitter: profileData.socialLinks && profileData.socialLinks.twitter ? profileData.socialLinks.twitter : '',
    youtube: profileData.socialLinks && profileData.socialLinks.youtube ? profileData.socialLinks.youtube : '',
    facebookReviews: profileData.feedbackLinks && profileData.feedbackLinks.facebookReviews ? profileData.feedbackLinks.facebookReviews : '',
    instagramFeedback: profileData.feedbackLinks && profileData.feedbackLinks.instagramFeedback ? profileData.feedbackLinks.instagramFeedback : '',
    returnPolicy: profileData.returnPolicy || '',
    shippingInfo: profileData.shippingInfo || '',
    seoTitle: profileData.seoTitle || '',
    seoDescription: profileData.seoDescription || '',
    seoKeywords: profileData.seoKeywords || '',
    storeLocations: profileData.storeLocations || [],
    storeState: profileData.storeState || '',
    storeCity: profileData.storeCity || '',
    storePincode: profileData.storePincode || '',
    pages: profileData.pages || {},
  });

  // Sync when store changes (store switch or refresh)
  useEffect(function() {
    setProfile({
      officeNumber: profileData.officeNumber || '',
      storeAddress: profileData.storeAddress || '',
      supportTime: profileData.supportTime || '9:00 AM - 6:00 PM',
      supportEmail: profileData.supportEmail || '',
      aboutUs: profileData.aboutUs || '',
      facebook: (profileData.socialLinks && profileData.socialLinks.facebook) || '',
      instagram: (profileData.socialLinks && profileData.socialLinks.instagram) || '',
      twitter: (profileData.socialLinks && profileData.socialLinks.twitter) || '',
      youtube: (profileData.socialLinks && profileData.socialLinks.youtube) || '',
      facebookReviews: (profileData.feedbackLinks && profileData.feedbackLinks.facebookReviews) || '',
      instagramFeedback: (profileData.feedbackLinks && profileData.feedbackLinks.instagramFeedback) || '',
      returnPolicy: profileData.returnPolicy || '',
    shippingInfo: profileData.shippingInfo || '',
    seoTitle: profileData.seoTitle || '',
    seoDescription: profileData.seoDescription || '',
    seoKeywords: profileData.seoKeywords || '',
      storeLocations: profileData.storeLocations || [],
      storeState: profileData.storeState || '',
      storeCity: profileData.storeCity || '',
      storePincode: profileData.storePincode || '',
      pages: profileData.pages || {},
    });
  }, [currentStoreId]);

  useEffect(function() {
    setProfileData({
      officeNumber: profile.officeNumber,
      storeAddress: profile.storeAddress,
      supportTime: profile.supportTime,
      supportEmail: profile.supportEmail,
      aboutUs: profile.aboutUs,
      socialLinks: {
        facebook: profile.facebook || '',
        instagram: profile.instagram || '',
        twitter: profile.twitter || '',
        youtube: profile.youtube || '',
      },
      feedbackLinks: {
        facebookReviews: profile.facebookReviews || '',
        instagramFeedback: profile.instagramFeedback || '',
      },
      returnPolicy: profile.returnPolicy || '',
      shippingInfo: profile.shippingInfo || '',
      seoTitle: profile.seoTitle || '',
      seoDescription: profile.seoDescription || '',
      seoKeywords: profile.seoKeywords || '',
      storeLocations: profile.storeLocations || [],
      storeState: profile.storeState || '',
      storeCity: profile.storeCity || '',
      storePincode: profile.storePincode || '',
      pages: profile.pages || {},
    });
  }, [profile]);

  var addLocation = function() {
    var newLoc = { id: 'loc_' + Date.now(), name: '', address: '', phone: '' };
    handleChange('storeLocations', [...(profile.storeLocations || []), newLoc]);
  };

  var updateLocation = function(id, field, value) {
    var updated = (profile.storeLocations || []).map(function(loc) {
      if (loc.id === id) { return { ...loc, [field]: value }; }
      return loc;
    });
    handleChange('storeLocations', updated);
  };

  var removeLocation = function(id) {
    var updated = (profile.storeLocations || []).filter(function(loc) { return loc.id !== id; });
    handleChange('storeLocations', updated);
  };

  var handleChange = function(key, value) {
    var newProfile = { ...profile };
    newProfile[key] = value;
    setProfile(newProfile);
    setProfileData(newProfile);
  };


  // ---------- Tabs & pages (Step 7 redesign) ----------
  var [tab, setTab] = useState('contact');
  var [showMissing, setShowMissing] = useState(false);
  var pages = profile.pages || {};
  var griev = pages.grievance || {};
  var faqList = Array.isArray(pages.faq) ? pages.faq : [];
  var setPage = function(key, value) {
    handleChange('pages', { ...(profile.pages || {}), [key]: value });
  };
  var setGriev = function(key, value) {
    setPage('grievance', { ...(profile.pages && profile.pages.grievance || {}), [key]: value });
  };
  var has = function(v) { return !!(v && String(v).trim()); };
  var emailOk = function(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim()); };

  var missingRequired = function() {
    var m = [];
    if (!has(profile.officeNumber) && !has(profile.supportEmail)) m.push({ tab: 'contact', fieldId: 'field-supportEmail', text: 'Contact: add a phone number or support email' });
    if (!has(profile.storeAddress)) m.push({ tab: 'contact', fieldId: 'field-storeAddress', text: 'Contact: add your main store address' });
    if (!has(profile.aboutUs)) m.push({ tab: 'about', fieldId: 'field-aboutUs', text: 'About Us: write a few lines about your store' });
    if (!has(griev.name)) m.push({ tab: 'grievance', fieldId: 'field-grievanceName', text: 'Grievance officer: add a name' });
    if (!emailOk(griev.email)) m.push({ tab: 'grievance', fieldId: 'field-grievanceEmail', text: 'Grievance officer: add a valid email' });
    return m;
  };
  var missing = missingRequired();
  var missingTabs = {};
  missing.forEach(function(x) { missingTabs[x.tab] = true; });

  var TAB_GROUPS = [
    { label: 'Store details', tabs: [
      { id: 'contact', label: 'Contact Us', icon: 'call', required: true, done: !missingTabs.contact },
      { id: 'about', label: 'About Us', icon: 'info', required: true, done: !missingTabs.about },
      { id: 'social', label: 'Social links', icon: 'share', done: has(profile.facebook) || has(profile.instagram) || has(profile.twitter) || has(profile.youtube) },
    ]},
    { label: 'Policies', tabs: [
      { id: 'returns', label: 'Returns & Refunds', icon: 'assignment_return', done: has(profile.returnPolicy) },
      { id: 'shipping', label: 'Shipping', icon: 'local_shipping', done: has(profile.shippingInfo) },
      { id: 'privacy', label: 'Privacy', icon: 'lock', done: has(pages.privacy) },
      { id: 'terms', label: 'Terms', icon: 'gavel', done: has(pages.terms) },
    ]},
    { label: 'Legal & support', tabs: [
      { id: 'grievance', label: 'Grievance Officer', icon: 'support_agent', required: true, done: !missingTabs.grievance },
      { id: 'faq', label: 'FAQ', icon: 'help', done: faqList.some(function(f) { return has(f.q) && has(f.a); }) },
    ]},
    { label: 'Google & SEO', tabs: [
      { id: 'seo', label: 'SEO & Discoverability', icon: 'travel_explore', done: has(profile.seoTitle) && has(profile.seoDescription) },
    ]},
  ];

  var PAGE_SLUG = { contact: 'contact-us', about: 'about-us', returns: 'returns-refunds', shipping: 'shipping', privacy: 'privacy-policy', terms: 'terms', grievance: 'grievance', faq: 'faq' };
  var [linkCopied, setLinkCopied] = useState('');
  var pageUrl = function(id) { return currentSubdomain && PAGE_SLUG[id] ? 'https://' + currentSubdomain + '.aapnaestore.com/profile/' + PAGE_SLUG[id] : ''; };
  var copyPageLink = async function(id) {
    var u = pageUrl(id);
    try { await navigator.clipboard.writeText(u); } catch (e) {
      var ta = document.createElement('textarea'); ta.value = u; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (_) {} document.body.removeChild(ta);
    }
    setLinkCopied(id); setTimeout(function() { setLinkCopied(''); }, 2000);
  };

  // SEO "Fix" buttons: open the right tab first, then the field exists to scroll to.
  var FIELD_TAB = { 'field-supportEmail': 'contact', 'field-storeAddress': 'contact', 'field-aboutUs': 'about', 'field-returnPolicy': 'returns', 'field-shippingInfo': 'shipping', 'field-seoTitle': 'seo', 'field-seoDescription': 'seo' };
  var openTabForField = function(fieldId) { if (FIELD_TAB[fieldId]) setTab(FIELD_TAB[fieldId]); };

  // Page images (About Us). Up to 4, uploaded through the new page-image route.
  var [imgBusy, setImgBusy] = useState(false);
  var [imgError, setImgError] = useState('');
  var aboutImages = Array.isArray(pages.aboutImages) ? pages.aboutImages : [];
  // Shrinks big phone photos in the browser first: longest side 1400px, JPEG. Keeps every photo under the 3 MB server limit.
  var shrinkImage = function(file) {
    return new Promise(function(resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function() {
        URL.revokeObjectURL(url);
        var max = 1400, w = img.naturalWidth, h = img.naturalHeight;
        if (!w || !h) { reject(new Error('bad')); return; }
        if (w <= max && h <= max && file.size <= 2.5 * 1024 * 1024) { resolve(file); return; }
        var r = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * r); c.height = Math.round(h * r);
        var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function(b) {
          if (!b) { reject(new Error('bad')); return; }
          resolve(new File([b], (file.name || 'photo').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }));
        }, 'image/jpeg', 0.85);
      };
      img.onerror = function() { URL.revokeObjectURL(url); reject(new Error('bad')); };
      img.src = url;
    });
  };
  var addAboutImage = async function(e) {
    var file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!currentStoreId || !tenantId) { setImgError('Save your store first (go to the previous step and back), then add pictures.'); return; }
    if (['image/png', 'image/jpeg', 'image/webp'].indexOf(file.type) === -1) { setImgError('Please choose a JPG, PNG or WebP picture.'); return; }
    if (file.size > 20 * 1024 * 1024) { setImgError('This picture is ' + (file.size / 1048576).toFixed(1) + ' MB. Please choose one under 20 MB.'); return; }
    setImgBusy(true); setImgError('');
    try {
      var small;
      try { small = await shrinkImage(file); } catch (_) { setImgError('Could not read this picture. Try a different JPG or PNG.'); setImgBusy(false); return; }
      var res = await imageService.uploadImage(currentStoreId, tenantId, 'PAGE_IMAGE', small, 'about');
      var url = res && res.data && res.data.url;
      if (res && res.success && url) setPage('aboutImages', [...aboutImages, url].slice(0, 4));
      else setImgError((res && res.error) || 'Upload failed. Please try again.');
    } catch (err) {
      var d = err && err.response && err.response.data;
      var st = err && err.response && err.response.status;
      setImgError((d && (d.error || d.message)) || (st === 401 ? 'Your login expired. Refresh the page and sign in again.' : st === 413 ? 'This picture is too large. Try a smaller one.' : !err.response ? 'Could not reach the server. Check your internet and try again.' : 'Upload failed (error ' + st + '). Please try again.'));
    }
    setImgBusy(false);
  };
  var removeAboutImage = function(url) { setPage('aboutImages', aboutImages.filter(function(u) { return u !== url; })); };

  var addFaq = function(q) { setPage('faq', [...faqList, { id: 'faq_' + Date.now() + '_' + faqList.length, q: q || '', a: '' }]); };
  var updateFaq = function(id, key, val) { setPage('faq', faqList.map(function(f) { return f.id === id ? { ...f, [key]: val } : f; })); };
  var removeFaq = function(id) { setPage('faq', faqList.filter(function(f) { return f.id !== id; })); };
  var moveFaq = function(id, dir) {
    var i = faqList.findIndex(function(f) { return f.id === id; });
    var j = i + dir;
    if (i < 0 || j < 0 || j >= faqList.length) return;
    var next = faqList.slice(); var t = next[i]; next[i] = next[j]; next[j] = t;
    setPage('faq', next);
  };
  var FAQ_STARTERS = ['How long does delivery take?', 'What is your return and refund policy?', 'Which payment methods do you accept?', 'How can I track my order?', 'Can I cancel or change my order?'];
  var faqUsed = function(q) { return faqList.some(function(f) { return f.q === q; }); };

  var TA = 'w-full bg-[#f2f4f7] border border-[#bbcbb9] rounded-lg px-4 py-3 focus:ring-2 focus:ring-[#25D366] focus:border-[#006d2f] outline-none transition-all resize-y';
  var LBL = 'block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs';

  var handleSaveAndContinue = async function() {
    var miss = missingRequired();
    if (miss.length) {
      setShowMissing(true);
      setTab(miss[0].tab);
      return;
    }
    const result = saveStore ? await saveStore().catch(console.error) : null;
    if (storeType === 'service') {
      const storeId = currentStoreId || result?.data?.data?.id || localStorage.getItem('currentStoreId');
      navigate(storeId ? `/store-builder/preview?storeId=${storeId}` : '/store-builder/preview');
    } else {
      navigate('/store-builder/step/8');
    }
  };

  var handleCloseAndSaveDraft = function() {
    navigate('/dashboard');
  };

  var socialLinks = [
    { key: 'facebook', label: 'Facebook URL', icon: 'facebook' },
    { key: 'instagram', label: 'Instagram URL', icon: 'camera_alt' },
    { key: 'twitter', label: 'Twitter URL', icon: 'alternate_email' },
    { key: 'youtube', label: 'YouTube URL', icon: 'play_circle' },
  ];

  // Facts the AI buttons write from: only what the tenant already entered.
  const aiStoreName = (profile && profile.storeName) || (brandData && brandData.brandName) || '';
  const aiCategories = (productData && productData.categories) || [];
  const aiCats = categoriesLabel(aiCategories, 3);
  const aiCity = ((profile && profile.storeCity) || '').trim();
  const aiProductNames = aiCategories.flatMap((c) => (c.products || []).map((p) => String((p && p.name) || '').trim()).filter(Boolean));
  const aiFacts = [
    aiStoreName ? `Store: ${aiStoreName}` : '',
    aiCats ? `Sells: ${categoriesLabel(aiCategories, 5)}` : '',
    aiCity ? `Located in ${aiCity}` : '',
    'Use only these facts. Do not invent history, awards, years in business or claims.',
  ].filter(Boolean).join('. ');
  const aiBase = () => ({ businessType: aiCats || 'local', businessName: aiStoreName, extraContext: aiFacts });
  const aiFallbackTitle = () => aiStoreName ? [`${aiStoreName}${aiCats ? ` - ${aiCats}` : ''}${aiCity ? ` in ${aiCity}` : ''}`.slice(0, 60)] : [];
  const aiFallbackDesc = () => aiStoreName ? [`Shop ${aiCats || 'products'} from ${aiStoreName}${aiCity ? ` in ${aiCity}` : ''}. ${aiProductNames.length} item${aiProductNames.length === 1 ? '' : 's'} available to order online.`.slice(0, 160)] : [];
  const aiFallbackKeywords = () => {
    const names = aiCategories.map((c) => String((c && c.name) || '').trim().toLowerCase()).filter(Boolean);
    const list = [...names, ...aiProductNames.slice(0, 6).map((n) => n.toLowerCase()),
      ...(aiCity ? names.slice(0, 3).map((n) => `${n} ${aiCity.toLowerCase()}`) : []),
      aiStoreName.toLowerCase()].filter(Boolean);
    const uniq = Array.from(new Set(list)).slice(0, 15);
    return uniq.length ? [uniq.join(', ')] : [];
  };


  var PageLink = function(props) {
    var u = pageUrl(props.id);
    if (!u) return null;
    return (
      <div className="flex items-center gap-2 mb-4 text-xs">
        <span className="text-[#556067] shrink-0">Page link</span>
        {sitemapReady ? (
          <>
            <input readOnly value={u} onFocus={function(e) { e.target.select(); }} className="flex-1 min-w-0 bg-[#f2f4f7] border border-[#bbcbb9] rounded-lg px-3 py-2 text-xs outline-none" />
            <button type="button" onClick={function() { copyPageLink(props.id); }} className="shrink-0 px-3 py-2 rounded-lg bg-[#006d2f] text-white font-semibold">{linkCopied === props.id ? 'Copied!' : 'Copy'}</button>
          </>
        ) : (
          <span className="text-[#8e9eab]">Appears here once your store is published.</span>
        )}
      </div>
    );
  };

  return (
    <>
    <StoreBuilderLayout
      currentStep={7}
      totalSteps={8}
      title="Profile configuration"
      subtitle="Step 7 of 8"
      onContinue={handleSaveAndContinue}
      continueLabel="Save & Continue"
      showCloseButton={true}
      onClose={handleCloseAndSaveDraft}
    >
      {!hasProducts && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800">
            ⚠️ You haven't added any products yet. Your store preview will be empty.
            <button 
              onClick={function() { navigate('/store-builder/step/2'); }} 
              className="ml-2 font-semibold text-yellow-600 hover:underline"
            >
              Go to Products
            </button>
          </p>
        </div>
      )}

      <SeoHealthMeter
        profile={profile}
        productData={productData}
        storeType={storeType}
        onFixField={openTabForField}
        onGoToProducts={function() { navigate('/store-builder/step/2'); }}
      />

      {showMissing && missing.length > 0 && (
        <div className="mb-4 p-4 rounded-lg border border-red-200 bg-red-50" role="alert">
          <p className="text-sm font-semibold text-red-700 mb-2">Finish these before you continue:</p>
          <ul className="space-y-1">
            {missing.map(function(m) {
              return (
                <li key={m.text} className="text-sm text-red-700">
                  <button type="button" className="underline text-left" onClick={function() { setTab(m.tab); }}>{m.text}</button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="mb-6 overflow-x-auto" role="tablist" aria-label="Profile pages">
        <div className="flex gap-4 min-w-max pb-1">
          {TAB_GROUPS.map(function(g) {
            return (
              <div key={g.label}>
                <p className="text-[10px] uppercase tracking-wider text-[#8e9eab] mb-1 px-1">{g.label}</p>
                <div className="flex gap-1">
                  {g.tabs.map(function(t) {
                    var active = tab === t.id;
                    var dot = t.done ? '#006d2f' : (t.required ? '#c0392b' : '#bbcbb9');
                    return (
                      <button key={t.id} type="button" role="tab" aria-selected={active} data-tab={t.id}
                        onClick={function() { setTab(t.id); }}
                        className={'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold border transition-colors whitespace-nowrap ' + (active ? 'bg-[#006d2f] text-white border-[#006d2f]' : 'bg-white text-[#3c4a3d] border-[#e0e3e6] hover:bg-[#f2f4f7]')}>
                        <span className="w-2 h-2 rounded-full" style={{ background: active ? '#fff' : dot }} />
                        {t.label}
                        {t.required && !t.done ? <span className={active ? 'text-white' : 'text-[#c0392b]'}>*</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {tab === 'contact' && (<>
      <Card className="mb-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-[#e8f5e9] text-[#006d2f] flex items-center justify-center">
              <span className="material-symbols-outlined">call</span>
            </div>
            <div>
              <h2 className="font-headline-md text-headline-md text-[#191c1e] uppercase text-base">Contact Us</h2>
              <p className="text-xs text-[#556067]">Required. Your main store and branches. The pincode of each is used for delivery, so keep them accurate.</p>
            </div>
          </div>
        </div>
        <PageLink id="contact" />
        {/* Office Number + Support Time */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="space-y-1">
            <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Office Number</label>
            <Input value={profile.officeNumber} onChange={function(e) { handleChange('officeNumber', e.target.value); }} placeholder="+91 XXXXX XXXXX" />
          </div>
          <div className="space-y-1">
            <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Support Time</label>
            <Input value={profile.supportTime} onChange={function(e) { handleChange('supportTime', e.target.value); }} placeholder="e.g., 9 AM - 6 PM" />
          </div>
        </div>

        {/* Support Email */}
        <div className="space-y-1 mb-4">
          <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Support Email ID</label>
          <Input id="field-supportEmail" value={profile.supportEmail} onChange={function(e) { handleChange('supportEmail', e.target.value); }} placeholder="support@domain.com" />
        </div>

        {/* Main Store Address */}
        <div className="mb-4">
          <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs mb-1">Main Store Address</label>
          <textarea id="field-storeAddress" value={profile.storeAddress} onChange={function(e) { handleChange('storeAddress', e.target.value); }}
            className="w-full bg-[#f2f4f7] border border-[#bbcbb9] rounded-lg px-4 py-3 focus:ring-2 focus:ring-[#25D366] focus:border-[#006d2f] outline-none transition-all resize-none mb-2"
            rows="2" placeholder="Shop No. 5, MG Road, Mumbai - 400001" />
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">State</label>
              <select value={profile.storeState || ''} onChange={function(e) { handleChange('storeState', e.target.value); }}
                className="w-full bg-[#f2f4f7] border border-[#bbcbb9] rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-[#25D366] focus:border-[#006d2f] outline-none text-sm">
                <option value="">Select</option>
                {['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu and Kashmir','Ladakh','Puducherry','Chandigarh','Andaman and Nicobar Islands','Dadra and Nagar Haveli and Daman and Diu','Lakshadweep'].map(function(s) { return <option key={s} value={s}>{s}</option>; })}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">City</label>
              <Input value={profile.storeCity || ''} onChange={function(e) { handleChange('storeCity', e.target.value); }} placeholder="City" />
            </div>
            <div className="space-y-1">
              <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Pincode *</label>
              <Input value={profile.storePincode || ''} onChange={function(e) { handleChange('storePincode', e.target.value.replace(/\D/g, '').slice(0,6)); }} placeholder="6 digits" inputMode="numeric" pattern="[0-9]*" />
            </div>
          </div>
          <p className="text-xs text-[#556067] mt-1">Shown on invoice/bill. Pincode used for delivery zone matching.</p>
        </div>

        {/* Additional Store Locations */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Additional Store Locations</label>
            <span className="text-xs text-[#556067]">Optional</span>
          </div>
          {(profile.storeLocations || []).map(function(loc) {
            return (
              <div key={loc.id} className="border border-[#e0e3e6] rounded-xl p-3 mb-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-[#191c1e]">{loc.name || 'New Location'}</span>
                  <button onClick={function() { removeLocation(loc.id); }} className="text-red-400 hover:text-red-600">
                    <span className="material-symbols-outlined text-base">delete</span>
                  </button>
                </div>
                <div className="space-y-2">
                  <div className="space-y-1">
                    <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Location Name *</label>
                    <Input value={loc.name} onChange={function(e) { updateLocation(loc.id, 'name', e.target.value); }} placeholder="e.g. Rohini Branch, South Store" />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Address *</label>
                    <Input value={loc.address} onChange={function(e) { updateLocation(loc.id, 'address', e.target.value); }} placeholder="Full address" />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">State</label>
                      <select value={loc.state || ''} onChange={function(e) { updateLocation(loc.id, 'state', e.target.value); }}
                        className="w-full bg-[#f2f4f7] border border-[#bbcbb9] rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-[#25D366] focus:border-[#006d2f] outline-none text-sm">
                        <option value="">Select</option>
                        {['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu and Kashmir','Ladakh','Puducherry','Chandigarh','Andaman and Nicobar Islands','Dadra and Nagar Haveli and Daman and Diu','Lakshadweep'].map(function(s) { return <option key={s} value={s}>{s}</option>; })}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">City</label>
                      <Input value={loc.city || ''} onChange={function(e) { updateLocation(loc.id, 'city', e.target.value); }} placeholder="City" />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Pincode *</label>
                      <Input value={loc.pincode || ''} onChange={function(e) { updateLocation(loc.id, 'pincode', e.target.value.replace(/\D/g, '').slice(0,6)); }} placeholder="6 digits" inputMode="numeric" pattern="[0-9]*" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Phone</label>
                    <Input value={loc.phone || ''} onChange={function(e) { updateLocation(loc.id, 'phone', e.target.value); }} placeholder="Contact number for this location" />
                  </div>
                </div>
              </div>
            );
          })}
          <button onClick={addLocation}
            className="w-full py-2.5 border-2 border-dashed border-[#006d2f] text-[#006d2f] rounded-xl text-sm font-semibold hover:bg-[#f0faf4] transition-all flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-base">add</span>
            Add Store Location
          </button>
        </div>
      </Card></>)}
      {tab === 'about' && (<>
      <Card className="mb-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-[#e8f5e9] text-[#006d2f] flex items-center justify-center">
              <span className="material-symbols-outlined">info</span>
            </div>
            <div>
              <h2 className="font-headline-md text-headline-md text-[#191c1e] uppercase text-base">About Us</h2>
              <p className="text-xs text-[#556067]">Required. Tell customers who you are and why they can trust you.</p>
            </div>
          </div>
        </div>
        <PageLink id="about" />

        <div className="space-y-1 mb-4">
        <div className="space-y-1 mb-4">
          <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">About Us <span className="text-[#c0392b] normal-case font-normal">(Required)</span></label>
          <textarea id="field-aboutUs" value={profile.aboutUs} onChange={function(e) { handleChange('aboutUs', e.target.value); }}
            className="w-full bg-[#f2f4f7] border border-[#bbcbb9] rounded-lg px-4 py-3 focus:ring-2 focus:ring-[#25D366] focus:border-[#006d2f] outline-none transition-all resize-none"
            rows="8" />
          <AIWriteButton type="about_us" label="Write About Us" getInput={aiBase}
            onPick={function(t) { handleChange('aboutUs', t); }} />
        </div>
        </div>
        <div>
          <label className={LBL}>Pictures <span className="text-[#8e9eab] normal-case font-normal">(optional, up to 4)</span></label>
          <div className="flex flex-wrap gap-3 mt-2">
            {aboutImages.map(function(u) {
              return (
                <div key={u} className="relative w-24 h-24 rounded-lg overflow-hidden border border-[#e0e3e6]">
                  <img src={u} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={function() { removeAboutImage(u); }} aria-label="Remove picture"
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center">
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                </div>
              );
            })}
            {aboutImages.length < 4 && (
              <label className="w-24 h-24 rounded-lg border-2 border-dashed border-[#bbcbb9] text-[#006d2f] flex flex-col items-center justify-center cursor-pointer hover:bg-[#f0faf4] text-xs font-semibold">
                <span className="material-symbols-outlined">{imgBusy ? 'hourglass_top' : 'add_photo_alternate'}</span>
                {imgBusy ? 'Uploading' : 'Add'}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={addAboutImage} disabled={imgBusy} />
              </label>
            )}
          </div>
          {imgError ? <p className="text-xs text-red-600 mt-2">{imgError}</p> : <p className="text-xs text-[#556067] mt-2">Shop front, your team, your products. JPG, PNG or WebP. Best size: 1200 × 800 px, landscape. Big photos are resized for you.</p>}
        </div>
      </Card></>)}
      {tab === 'returns' && (<>
      <Card className="mb-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-[#e8f5e9] text-[#006d2f] flex items-center justify-center">
              <span className="material-symbols-outlined">assignment_return</span>
            </div>
            <div>
              <h2 className="font-headline-md text-headline-md text-[#191c1e] uppercase text-base">Returns, Exchange, Refund & Cancellation</h2>
              <p className="text-xs text-[#556067]">Optional. One page covering all four. Say only what you really offer.</p>
            </div>
          </div>
        </div>
        <PageLink id="returns" />
<div className="space-y-1">
        {/* Return Policy */}
        <div className="space-y-1">
          <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Returns, Exchange, Refund &amp; Cancellation <span className="text-[#8e9eab] normal-case font-normal">(Optional)</span></label>
          <textarea id="field-returnPolicy" value={profile.returnPolicy || ''} onChange={function(e) { handleChange('returnPolicy', e.target.value); }}
            className="w-full bg-[#f2f4f7] border border-[#bbcbb9] rounded-lg px-4 py-3 focus:ring-2 focus:ring-[#25D366] focus:border-[#006d2f] outline-none transition-all resize-none"
            rows="10" placeholder="Returns: ...&#10;Exchange: ...&#10;Refunds: ...&#10;Cancellation: ..." />
          <p className="text-xs text-[#556067]">If filled, customers get this as its own page on your store. Leave empty to hide it.</p>
          <AIWriteButton type="refund_policy" label="Write for me" getInput={aiBase}
            note="Make sure these terms are what you will really offer."
            onPick={function(t) { handleChange('returnPolicy', t); }} />
        </div>
        </div>
      </Card></>)}
      {tab === 'shipping' && (<>
      <Card className="mb-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-[#e8f5e9] text-[#006d2f] flex items-center justify-center">
              <span className="material-symbols-outlined">local_shipping</span>
            </div>
            <div>
              <h2 className="font-headline-md text-headline-md text-[#191c1e] uppercase text-base">Shipping Information</h2>
              <p className="text-xs text-[#556067]">Optional. Delivery times, charges and areas.</p>
            </div>
          </div>
        </div>
        <PageLink id="shipping" />
<div className="space-y-1">
        {/* Shipping Info */}
        <div className="space-y-1 mt-4">
          <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Shipping Information <span className="text-[#8e9eab] normal-case font-normal">(Optional)</span></label>
          <textarea id="field-shippingInfo" value={profile.shippingInfo || ''} onChange={function(e) { handleChange('shippingInfo', e.target.value); }}
            className="w-full bg-[#f2f4f7] border border-[#bbcbb9] rounded-lg px-4 py-3 focus:ring-2 focus:ring-[#25D366] focus:border-[#006d2f] outline-none transition-all resize-none"
            rows="8" placeholder="e.g. We ship within 2-3 business days. Free shipping on orders above ₹500..." />
          <p className="text-xs text-[#556067]">If filled, customers get this as its own page on your store. Leave empty to hide it.</p>
          <AIWriteButton type="shipping_info" label="Write shipping info" getInput={aiBase}
            note="Make sure the delivery times and charges are what you will really offer."
            onPick={function(t) { handleChange('shippingInfo', t); }} />
        </div>
        </div>
      </Card></>)}
      {tab === 'privacy' && (<>
      <Card className="mb-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-[#e8f5e9] text-[#006d2f] flex items-center justify-center">
              <span className="material-symbols-outlined">lock</span>
            </div>
            <div>
              <h2 className="font-headline-md text-headline-md text-[#191c1e] uppercase text-base">Privacy Policy</h2>
              <p className="text-xs text-[#556067]">Optional. Tells customers how you handle their phone, address and order details.</p>
            </div>
          </div>
        </div>
        <PageLink id="privacy" />

        <div className="space-y-1">
          <label className={LBL}>Privacy Policy <span className="text-[#8e9eab] normal-case font-normal">(Optional)</span></label>
          <textarea id="field-privacy" value={pages.privacy || ''} onChange={function(e) { setPage('privacy', e.target.value); }} className={TA} rows="12"
            placeholder="What details you collect, why, who you share them with, and how a customer can ask you to delete them." />
          <p className="text-xs text-[#556067]">If filled, customers get this as its own page. Leave empty to hide it.</p>
          <AIWriteButton type="privacy_policy" label="Write for me" getInput={aiBase}
            note="This is a starting draft. Read it and change anything that is not true for your store."
            onPick={function(t) { setPage('privacy', t); }} />
        </div>
      </Card></>)}
      {tab === 'terms' && (<>
      <Card className="mb-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-[#e8f5e9] text-[#006d2f] flex items-center justify-center">
              <span className="material-symbols-outlined">gavel</span>
            </div>
            <div>
              <h2 className="font-headline-md text-headline-md text-[#191c1e] uppercase text-base">Terms & Conditions</h2>
              <p className="text-xs text-[#556067]">Optional. The rules between you and your customers.</p>
            </div>
          </div>
        </div>
        <PageLink id="terms" />

        <div className="space-y-1">
          <label className={LBL}>Terms &amp; Conditions <span className="text-[#8e9eab] normal-case font-normal">(Optional)</span></label>
          <textarea id="field-terms" value={pages.terms || ''} onChange={function(e) { setPage('terms', e.target.value); }} className={TA} rows="12"
            placeholder="Rules for using your store, ordering, payment and delivery." />
          <p className="text-xs text-[#556067]">If filled, customers get this as its own page. Leave empty to hide it.</p>
          <AIWriteButton type="terms_conditions" label="Write for me" getInput={aiBase}
            note="This is a starting draft, not legal advice. Read it and change anything that is not true for your store."
            onPick={function(t) { setPage('terms', t); }} />
        </div>
      </Card></>)}
      {tab === 'grievance' && (<>
      <Card className="mb-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-[#e8f5e9] text-[#006d2f] flex items-center justify-center">
              <span className="material-symbols-outlined">support_agent</span>
            </div>
            <div>
              <h2 className="font-headline-md text-headline-md text-[#191c1e] uppercase text-base">Grievance Officer</h2>
              <p className="text-xs text-[#556067]">Required. Where customers go when something goes wrong.</p>
            </div>
          </div>
        </div>
        <PageLink id="grievance" />

        <div className="p-3 rounded-lg bg-[#fff8e6] border border-[#f1d48a] text-xs text-[#6b5200] mb-4">
          Required for online stores in India under the Consumer Protection (E-Commerce) Rules, 2020. You must acknowledge a complaint within 48 hours and resolve it within one month. This is guidance, not legal advice.
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="space-y-1">
            <label className={LBL}>Officer name *</label>
            <Input id="field-grievanceName" value={griev.name || ''} onChange={function(e) { setGriev('name', e.target.value); }} placeholder="Full name" />
          </div>
          <div className="space-y-1">
            <label className={LBL}>Designation</label>
            <Input value={griev.designation || ''} onChange={function(e) { setGriev('designation', e.target.value); }} placeholder="e.g. Owner, Customer Care Head" />
          </div>
          <div className="space-y-1">
            <label className={LBL}>Email *</label>
            <Input id="field-grievanceEmail" value={griev.email || ''} onChange={function(e) { setGriev('email', e.target.value); }} placeholder="grievance@yourstore.com" />
          </div>
          <div className="space-y-1">
            <label className={LBL}>Phone</label>
            <Input value={griev.phone || ''} onChange={function(e) { setGriev('phone', e.target.value); }} placeholder="+91 XXXXX XXXXX" />
          </div>
        </div>
        <div className="space-y-1 mb-4">
          <label className={LBL}>Address <span className="text-[#8e9eab] normal-case font-normal">(optional)</span></label>
          <Input value={griev.address || ''} onChange={function(e) { setGriev('address', e.target.value); }} placeholder="Where complaints can be sent by post" />
        </div>
        <div className="space-y-1">
          <label className={LBL}>Note to customers <span className="text-[#8e9eab] normal-case font-normal">(optional)</span></label>
          <textarea value={griev.note || ''} onChange={function(e) { setGriev('note', e.target.value); }} className={TA} rows="4"
            placeholder="How customers can raise a complaint and what happens next." />
          <AIWriteButton type="grievance_note" label="Write for me" getInput={aiBase}
            onPick={function(t) { setGriev('note', t); }} />
        </div>
      </Card></>)}
      {tab === 'faq' && (<>
      <Card className="mb-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-[#e8f5e9] text-[#006d2f] flex items-center justify-center">
              <span className="material-symbols-outlined">help</span>
            </div>
            <div>
              <h2 className="font-headline-md text-headline-md text-[#191c1e] uppercase text-base">FAQ</h2>
              <p className="text-xs text-[#556067]">Optional. Each question and answer you add shows on your FAQ page.</p>
            </div>
          </div>
        </div>
        <PageLink id="faq" />

        <div className="flex flex-wrap gap-2 mb-4">
          {FAQ_STARTERS.filter(function(q) { return !faqUsed(q); }).map(function(q) {
            return (
              <button key={q} type="button" onClick={function() { addFaq(q); }}
                className="text-xs px-3 py-1.5 rounded-full border border-[#bbcbb9] text-[#3c4a3d] hover:bg-[#f0faf4]">+ {q}</button>
            );
          })}
        </div>
        {faqList.map(function(f, idx) {
          return (
            <div key={f.id} className="border border-[#e0e3e6] rounded-xl p-3 mb-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#556067]">Question {idx + 1}</span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={function() { moveFaq(f.id, -1); }} disabled={idx === 0} aria-label="Move up" className="text-[#556067] disabled:opacity-30"><span className="material-symbols-outlined text-base">arrow_upward</span></button>
                  <button type="button" onClick={function() { moveFaq(f.id, 1); }} disabled={idx === faqList.length - 1} aria-label="Move down" className="text-[#556067] disabled:opacity-30"><span className="material-symbols-outlined text-base">arrow_downward</span></button>
                  <button type="button" onClick={function() { removeFaq(f.id); }} aria-label="Delete question" className="text-red-400 hover:text-red-600"><span className="material-symbols-outlined text-base">delete</span></button>
                </div>
              </div>
              <Input value={f.q} onChange={function(e) { updateFaq(f.id, 'q', e.target.value); }} placeholder="Type the question" />
              <textarea value={f.a} onChange={function(e) { updateFaq(f.id, 'a', e.target.value); }} className={TA + ' mt-2'} rows="3" placeholder="Type the answer" />
              <AIWriteButton type="faq_answer" label="Write answer" getInput={function() { return { ...aiBase(), productName: f.q }; }}
                disabled={!has(f.q)} disabledHint="Type the question first."
                onPick={function(t) { updateFaq(f.id, 'a', t); }} />
            </div>
          );
        })}
        <button type="button" onClick={function() { addFaq(''); }}
          className="w-full py-2.5 border-2 border-dashed border-[#006d2f] text-[#006d2f] rounded-xl text-sm font-semibold hover:bg-[#f0faf4] transition-all flex items-center justify-center gap-2">
          <span className="material-symbols-outlined text-base">add</span>
          Add a question
        </button>
      </Card></>)}
      {tab === 'social' && (<>      <Card className="mb-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-10 h-10 rounded-lg bg-[#e0e3e6] text-[#556067] flex items-center justify-center">
            <span className="material-symbols-outlined">share</span>
          </div>
          <h2 className="font-headline-md text-headline-md text-[#191c1e] uppercase text-base">Social Media</h2>
        </div>

        <div className="space-y-3">
          {socialLinks.map(function(social) {
            return (
              <div key={social.key} className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#556067] opacity-60">{social.icon}</span>
                <Input 
                  value={profile[social.key]} 
                  onChange={function(e) { handleChange(social.key, e.target.value); }} 
                  placeholder={social.label} 
                  className="flex-1" 
                />
              </div>
            );
          })}
        </div>
      </Card></>)}
      {tab === 'seo' && (<>      <Card className="mb-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-10 h-10 rounded-lg bg-[#e8f5e9] text-[#006d2f] flex items-center justify-center">
            <span className="material-symbols-outlined">travel_explore</span>
          </div>
          <div>
            <h2 className="font-headline-md text-headline-md text-[#191c1e] uppercase text-base">SEO & Discoverability</h2>
            <p className="text-xs text-[#556067]">Help customers find your store on Google and social media</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">
              SEO Title <span className="text-[#8e9eab] normal-case font-normal">(shown on Google — max 60 chars)</span>
            </label>
            <Input
              id="field-seoTitle"
              value={profile.seoTitle || ''}
              onChange={function(e) { handleChange('seoTitle', e.target.value.slice(0, 60)); }}
              placeholder={`${profile.storeName || 'Your Store'} - Shop Online`}
            />
            <p className="text-xs text-[#8e9eab]">{(profile.seoTitle || '').length}/60 characters</p>
            <AIWriteButton type="seo_title" label="Suggest titles" getInput={aiBase} fallback={aiFallbackTitle}
              onPick={function(t) { handleChange('seoTitle', t.slice(0, 60)); }} />
          </div>

          <div className="space-y-1">
            <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">
              Meta Description <span className="text-[#8e9eab] normal-case font-normal">(shown on Google — max 160 chars)</span>
            </label>
            <textarea
              id="field-seoDescription"
              value={profile.seoDescription || ''}
              onChange={function(e) { handleChange('seoDescription', e.target.value.slice(0, 160)); }}
              className="w-full bg-[#f2f4f7] border border-[#bbcbb9] rounded-lg px-4 py-3 focus:ring-2 focus:ring-[#25D366] focus:border-[#006d2f] outline-none transition-all resize-none text-sm"
              rows="3"
              placeholder="Describe your store in 1-2 sentences. What do you sell? Where are you located?"
            />
            <p className="text-xs text-[#8e9eab]">{(profile.seoDescription || '').length}/160 characters</p>
            <AIWriteButton type="meta_description" label="Suggest descriptions" getInput={aiBase} fallback={aiFallbackDesc}
              onPick={function(t) { handleChange('seoDescription', t.slice(0, 160)); }} />
          </div>

          <div className="space-y-1">
            <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">
              Keywords <span className="text-[#8e9eab] normal-case font-normal">(comma separated)</span>
            </label>
            <Input
              value={profile.seoKeywords || ''}
              onChange={function(e) { handleChange('seoKeywords', e.target.value); }}
              placeholder="e.g. ethnic wear, kurti, delhi fashion, handmade jewellery"
            />
            <p className="text-xs text-[#556067]">Add words your customers search for on Google</p>
            <AIWriteButton type="keywords" label="Suggest keywords" getInput={aiBase} fallback={aiFallbackKeywords}
              onPick={function(t) { handleChange('seoKeywords', t); }} />
          </div>

          <div className="space-y-2 pt-4 border-t border-[#e0e3e6]">
            <label className="block text-label-md font-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">
              Sitemap Link <span className="text-[#8e9eab] normal-case font-normal">(lists all your products for Google)</span>
            </label>
            {sitemapReady ? (
              <>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={sitemapUrl}
                    onFocus={function(e) { e.target.select(); }}
                    className="flex-1 min-w-0 bg-[#f2f4f7] border border-[#bbcbb9] rounded-lg px-4 py-3 text-sm text-[#191c1e] outline-none"
                  />
                  <button
                    type="button"
                    onClick={copySitemapUrl}
                    className="shrink-0 px-4 py-3 rounded-lg bg-[#006d2f] text-white text-sm font-semibold hover:opacity-90 transition-opacity"
                  >
                    {sitemapCopied ? 'Copied!' : 'Copy'}
                  </button>
                  <a
                    href={sitemapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 px-4 py-3 rounded-lg border border-[#bbcbb9] text-[#3c4a3d] text-sm font-semibold hover:bg-[#f2f4f7] transition-colors"
                  >
                    Open
                  </a>
                </div>
                <p className="text-xs text-[#556067]">
                  Google finds this automatically, but submitting it speeds things up and shows you any errors.
                  In Google Search Console, open <strong>Sitemaps</strong>, paste <strong>sitemap.xml</strong> and click Submit.
                </p>
              </>
            ) : (
              <p className="text-xs text-[#8e9eab] bg-[#f2f4f7] rounded-lg px-4 py-3">
                Your sitemap link will appear here once your store is published.
              </p>
            )}
          </div>
        </div>
      </Card></>)}

    </StoreBuilderLayout>
    </>
  );
};

export default Step7_ProfileConfig;
