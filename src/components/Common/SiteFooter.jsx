import React from 'react';
import { useLocation } from 'react-router-dom';

// Pages where a footer would get in the way: popups, admin, store builder / publish flow, auth steps.
// To hide the footer on another page, add its path start to this list.
const HIDDEN_PREFIXES = [
  '/auth/',
  '/admin',
  '/store-builder',
  '/store/',
  '/qr-payment-return',
  '/verify-otp',
  '/onboarding',
];

const SiteFooter = () => {
  const { pathname } = useLocation();
  if (HIDDEN_PREFIXES.some((p) => pathname.startsWith(p))) return null;

  return (
    <footer>
    {/* ── Footer ── */}
    <div className="w-full px-4 sm:px-8 py-7 border-t border-[#c8e8d2] text-left">
      <p className="text-xs text-[#556b5c]">© 2026 AapnaEstore</p>
      <nav className="mt-3 flex flex-wrap gap-x-5 gap-y-3 text-sm"><a href="/profile/aboutus" className="text-[#006d2f] underline">About</a><a href="/guides/how-to-take-your-offline-shop-online" className="text-[#006d2f] underline">Guide: Take your shop online</a><a href="/profile/faq" className="text-[#006d2f] underline">FAQ</a><a href="/profile/pricing" className="text-[#006d2f] underline">Pricing</a><a href="/profile/refund" className="text-[#006d2f] underline">Refund Policy</a><a href="/profile/terms" className="text-[#006d2f] underline">Terms</a><a href="/profile/privacy" className="text-[#006d2f] underline">Privacy</a></nav>
    </div>
    {/* spacer so the fixed bottom tab bar never covers the links */}
    <div aria-hidden="true" style={{ height: 'calc(140px + env(safe-area-inset-bottom))' }} />
    </footer>
  );
};

export default SiteFooter;
