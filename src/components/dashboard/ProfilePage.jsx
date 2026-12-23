import React, { useState } from 'react';
import { useAuth } from '../../Context/AuthContext';
import { useParams, useNavigate, useLocation, Navigate, Link } from 'react-router-dom';
import TopAppBar from '../Common/TopAppBar';
import BottomNav from '../Common/BottomNav';
import ProfileSection from './profile-sections/ProfileSection';
import AboutSection from './profile-sections/AboutSection';
import PrivacySection from './profile-sections/PrivacySection';
import RefundSection from './profile-sections/RefundSection';
import TermsSection from './profile-sections/TermsSection';
import PlatformSection from './profile-sections/PlatformSection';
import PricingSection from './profile-sections/PricingSection';
import InvoiceList from './Invoice/InvoiceList';
import ReferSection from './profile-sections/ReferSection';
import DataDeletionSection from './profile-sections/DataDeletionSection';
import FaqSection from './profile-sections/FaqSection';
import { trackMarketingView } from '../../utils/platformAnalytics';
import { startPageButtonTracking, stopButtonTracking } from '../../utils/buttonTracker';

const NAV_ITEMS = [
  { key: 'about',     label: 'About AapnaEstore', icon: 'info'           },
  { key: 'privacy',   label: 'Privacy Policy',    icon: 'lock'           },
  { key: 'refund',    label: 'Refund Policy',     icon: 'currency_rupee' },
  { key: 'terms',     label: 'Terms & Conditions',icon: 'description'    },
  { key: 'platform',  label: 'Platform Policy',   icon: 'policy'         },
  { key: 'pricing',   label: 'Pricing Plans',     icon: 'payments'       },
  { key: 'faq',       label: 'FAQ',               icon: 'help'           },
];

const getSectionComponent = (key) => {
  switch(key) {
    case 'profile':  return <ProfileSection />;
    case 'about':    return <AboutSection />;
    case 'privacy':  return <PrivacySection />;
    case 'refund':   return <RefundSection />;
    case 'terms':    return <TermsSection />;
    case 'platform': return <PlatformSection />;
    case 'pricing':  return <PricingSection />;
    case 'faq':      return <FaqSection />;
    case 'data-deletion': return <DataDeletionSection />;
    case 'invoices': return <InvoiceList />;

    case 'refer':    return <ReferSection />;
    default:         return <AboutSection />;
  }
};

const ContactSupportLink = () => {
  const [href, setHref] = React.useState('mailto:hello@aapnaestore.com?subject=Support Request - AapnaEstore');

  React.useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) return;
    const API = import.meta.env.VITE_API_URL || 'https://api.aapnaestore.com';
    fetch(`${API}/api/tenants/profile`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const p = d.data;
          const bodyText = [
            'Hi AapnaEstore Team,',
            '',
            'Tenant Details:',
            'Name: ' + (p.company_name || 'N/A'),
            'Phone: +91 ' + (p.phone || 'N/A'),
            'Email: ' + (p.email || 'N/A'),
            'Tenant ID: ' + (p.id || 'N/A'),
            '',
            'Issue Description:',
            '[Please describe your issue here]',
            '',
            'Thank you'
          ].join('\n');
          const encodedBody = encodeURIComponent(bodyText);
          const encodedSubject = encodeURIComponent('Support Request - AapnaEstore');
          const gmailUrl = 'https://mail.google.com/mail/?view=cm&to=hello@aapnaestore.com&su=' + encodedSubject + '&body=' + encodedBody;
          setHref(gmailUrl);
        }
      }).catch(() => {});
  }, []);

  const handleClick = () => {
    window.open(href, '_blank');
  };

  return (
    <button onClick={handleClick}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 text-left transition-all text-[#556067] hover:bg-[#f2f4f7]"
    >
      <span className="material-symbols-outlined text-base flex-shrink-0 text-[#556067]">support_agent</span>
      <span className="text-sm font-medium">Contact Support</span>
    </button>
  );
};

const ProfilePage = () => {
  const { section } = useParams();
  const { token, sessionVerified } = useAuth();
  const isLoggedIn = !!token && !!sessionVerified;
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [deleteWarnOpen, setDeleteWarnOpen] = useState(false);

  // Derive activeKey from URL — works for both /profile and /profile/:section
  const pathSection = location.pathname.split('/profile/')[1] || null;
  const rawKey = pathSection || section || (isLoggedIn ? 'profile' : 'about');
  // SEO: /profile/aboutus is THE public About URL (listed in the sitemap, canonical in
  // the crawler HTML). It must never change. /profile/about is only an old alias.
  const activeKey = rawKey === 'aboutus' ? 'about' : rawKey;

  React.useEffect(() => { if (rawKey === 'aboutus') trackMarketingView('aboutus'); }, [rawKey]);

  // About Us reached by a signed-out visitor is the public pipeline (no tenant yet); every other
  // section here (Profile, Orders, Addresses, and About Us itself once the user is signed in) is
  // the regular authenticated one.
  React.useEffect(() => {
    const isPublicAboutUs = rawKey === 'aboutus' && !isLoggedIn;
    startPageButtonTracking(isPublicAboutUs ? 'aboutus' : 'profile', !isPublicAboutUs);
    return () => stopButtonTracking();
  }, [rawKey, isLoggedIn]);

  // Real URL for each nav item, used as a real <a href> so crawlers can follow it
  const navPath = (key) => (key === 'about' ? '/profile/aboutus' : key === 'profile' ? '/profile' : '/profile/' + key);

  const handleNav = (key) => {
    navigate(navPath(key));
    setMobileMenuOpen(false);
  };

  const activeItem = NAV_ITEMS.find(i => i.key === activeKey) || NAV_ITEMS[0];

  // Old alias -> the one official About URL
  if (rawKey === 'about') {
    return <Navigate to="/profile/aboutus" replace />;
  }

  // Protected sections — redirect to login if not authenticated
  const PROTECTED_SECTIONS = ['profile', 'invoices', 'refer'];
  if (!isLoggedIn && PROTECTED_SECTIONS.includes(activeKey)) {
    return <Navigate to="/" replace />;
  }

  // Public sections — visible to all, protected sections need login
  const PUBLIC_SECTIONS = ['about', 'privacy', 'refund', 'terms', 'platform', 'pricing', 'faq'];
  const PROTECTED_SECTIONS_NAV = ['profile', 'invoices', 'refer'];

  return (
    <div className="min-h-screen bg-[#f7f9fc]">
      <TopAppBar title="Profile" />

      <div className="max-w-6xl mx-auto pt-4 pb-24 lg:pb-4 px-0 lg:px-4">
        <div className="flex min-h-[calc(100vh-120px)]">

          {/* ── LEFT NAV — desktop always visible, mobile hidden unless open ── */}
          <aside className={`
            fixed lg:static inset-0 z-40 lg:z-auto
            flex flex-col
            w-64 lg:w-[22%] min-w-[200px] max-w-[260px]
            bg-white lg:bg-white
            border-r border-[#e0e3e6]
            transition-transform duration-300
            ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            lg:rounded-xl lg:shadow-sm
            overflow-y-auto
          `}>
            {/* Mobile close button */}
            <div className="flex items-center justify-between p-4 border-b border-[#e0e3e6] lg:hidden">
              <span className="font-bold text-[#191c1e]">Menu</span>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1 rounded-lg hover:bg-[#f2f4f7]">
                <span className="material-symbols-outlined text-[#556067]">close</span>
              </button>
            </div>

            {/* Nav Items */}
            <nav className="p-2">
              {NAV_ITEMS.map(item => {
                const isActive = activeKey === item.key;
                return (
                  <Link
                    key={item.key}
                    to={navPath(item.key)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 text-left transition-all ${
                      isActive
                        ? 'bg-[#006d2f]/10 text-[#006d2f]'
                        : 'text-[#556067] hover:bg-[#f2f4f7] hover:text-[#191c1e]'
                    }`}
                  >
                    <span className={`material-symbols-outlined text-base flex-shrink-0 ${isActive ? 'text-[#006d2f]' : 'text-[#556067]'}`}>
                      {item.icon}
                    </span>
                    <span className={`text-sm ${isActive ? 'font-bold' : 'font-medium'}`}>
                      {item.label}
                    </span>
                    {isActive && (
                      <span className="ml-auto material-symbols-outlined text-sm text-[#006d2f]">chevron_right</span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Bottom — Invoices + Profile or Login */}
            <div className="p-3">
              {isLoggedIn ? (
                <>
                  <button
                    onClick={() => handleNav('invoices')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 text-left transition-all ${activeKey === 'invoices' ? 'bg-[#006d2f]/10 text-[#006d2f]' : 'text-[#556067] hover:bg-[#f2f4f7]'}`}
                  >
                    <span className={`material-symbols-outlined text-base flex-shrink-0 ${activeKey === 'invoices' ? 'text-[#006d2f]' : 'text-[#556067]'}`}>receipt_long</span>
                    <span className={`text-sm ${activeKey === 'invoices' ? 'font-bold' : 'font-medium'}`}>My Invoices</span>
                    {activeKey === 'invoices' && <span className="ml-auto material-symbols-outlined text-sm text-[#006d2f]">chevron_right</span>}
                  </button>

                  <button
                    onClick={() => handleNav('refer')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 text-left transition-all ${activeKey === 'refer' ? 'bg-[#006d2f]/10 text-[#006d2f]' : 'text-[#556067] hover:bg-[#f2f4f7]'}`}
                  >
                    <span className={`material-symbols-outlined text-base flex-shrink-0 ${activeKey === 'refer' ? 'text-[#006d2f]' : 'text-[#556067]'}`}>share</span>
                    <span className={`text-sm ${activeKey === 'refer' ? 'font-bold' : 'font-medium'}`}>Refer & Earn</span>
                    {activeKey === 'refer' && <span className="ml-auto material-symbols-outlined text-sm text-[#006d2f]">chevron_right</span>}
                  </button>
                  <button
                    onClick={() => handleNav('profile')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${activeKey === 'profile' ? 'bg-[#006d2f]/10 text-[#006d2f]' : 'text-[#556067] hover:bg-[#f2f4f7]'}`}
                  >
                    <span className={`material-symbols-outlined text-base flex-shrink-0 ${activeKey === 'profile' ? 'text-[#006d2f]' : 'text-[#556067]'}`}>person</span>
                    <span className={`text-sm ${activeKey === 'profile' ? 'font-bold' : 'font-medium'}`}>Profile</span>
                    {activeKey === 'profile' && <span className="ml-auto material-symbols-outlined text-sm text-[#006d2f]">chevron_right</span>}
                  </button>
                  <ContactSupportLink />
                </>
              ) : (
                <a href="/"
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#006d2f] text-white font-semibold text-sm hover:brightness-110 transition-all"
                >
                  <span className="material-symbols-outlined text-base">login</span>
                  Login / Sign Up
                </a>
              )}
              <div className="text-center mt-2">
                <a href="/profile/data-deletion"
                  onClick={(e) => { if (isLoggedIn) { e.preventDefault(); setDeleteWarnOpen(true); } }}
                  className="text-xs text-[#8e9eab] hover:text-[#556067] underline">Data Deletion Request</a>
              </div>
              <p className="text-xs text-[#556067] text-center mt-1">AapnaEstore v1.0.0</p>
            </div>
          </aside>

          {/* Mobile overlay backdrop */}
          {mobileMenuOpen && (
            <div
              className="fixed inset-0 z-30 bg-black/40 lg:hidden"
              onClick={() => setMobileMenuOpen(false)}
            />
          )}

          {/* ── RIGHT CONTENT ── */}
          <main className="flex-1 lg:ml-4 min-w-0">
            {/* Mobile header bar with hamburger */}
            <div className="flex items-center gap-3 p-4 bg-white border-b border-[#e0e3e6] lg:hidden">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="p-2 rounded-xl bg-[#f2f4f7] hover:bg-[#e0e3e6] transition-colors"
              >
                <span className="material-symbols-outlined text-[#556067] text-base">menu</span>
              </button>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#006d2f] text-base">{activeItem.icon}</span>
                <span className="font-semibold text-[#191c1e] text-sm">{activeItem.label}</span>
              </div>
            </div>

            {/* Content area */}
            <div className="bg-white lg:rounded-xl lg:shadow-sm min-h-full overflow-y-auto">
              {getSectionComponent(activeKey)}
            </div>
          </main>

        </div>
      </div>

      {isLoggedIn && <BottomNav />}

      {deleteWarnOpen && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true"
          onClick={(e) => { if (e.target === e.currentTarget) setDeleteWarnOpen(false); }}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-[#c0392b] mb-3">Warning: Deleting your account is permanent!</h2>
            <p className="text-sm text-[#556067] mb-3">
              If you choose to self-delete your account, all your account data and information will be permanently deleted and cannot be recovered.
              Please make sure you understand the consequences before proceeding.
            </p>
            <p className="text-sm font-semibold text-[#191c1e] mb-5">Are you sure you want to continue?</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteWarnOpen(false)}
                className="px-5 py-2 rounded-xl border border-[#d0d5dd] text-sm font-semibold text-[#191c1e] hover:bg-[#f2f4f7]">No</button>
              <button onClick={() => { setDeleteWarnOpen(false); navigate('/profile/data-deletion'); }}
                className="px-5 py-2 rounded-xl bg-[#c0392b] text-sm font-semibold text-white hover:brightness-110">Yes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
