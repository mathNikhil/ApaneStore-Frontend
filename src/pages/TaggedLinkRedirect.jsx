import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import API_BASE_URL from '../config/api';

// aapnaestore.com/r/:slug — the short link you hand an influencer or put in an ad.
// Resolves the slug on the backend, then forwards to the real page with
// utm_source/medium/campaign attached, so the existing marketing-pages analytics
// picks it up automatically (campaign = slug) — no separate click tracker needed.
const TaggedLinkRedirect = () => {
  const { slug } = useParams();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/public/platform-analytics/tagged-links/${encodeURIComponent(slug)}/resolve`);
        const json = await res.json().catch(() => null);
        if (cancelled) return;
        if (json?.success) {
          const { path, utm } = json.data;
          const qs = new URLSearchParams({ utm_source: utm.s, utm_medium: utm.m, utm_campaign: utm.c }).toString();
          window.location.replace(`${path}${path.includes('?') ? '&' : '?'}${qs}`);
        } else {
          window.location.replace('/'); // unknown/expired link — just send them home rather than show an error
        }
      } catch (e) {
        if (!cancelled) window.location.replace('/');
      }
    })();
    return () => { cancelled = true; };
  }, [slug]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f7f9fc]">
      <span className="material-symbols-outlined animate-spin text-3xl text-[#556067]">progress_activity</span>
    </div>
  );
};

export default TaggedLinkRedirect;
