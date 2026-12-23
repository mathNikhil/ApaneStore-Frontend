import React, { Suspense, lazy } from 'react';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './Context/AuthContext';
import { StoreBuilderProvider } from './Context/StoreBuilderContext';
import LoginPage from './components/auth/LoginPage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import SiteFooter from './components/Common/SiteFooter';


import './styles/globals.css';

// Pages load on demand so the first screen only downloads what it needs
// (the whole app used to arrive as one 1.5 MB file). If a new version was
// deployed while a tab was open, the old file names no longer exist: reload
// once to pick up the new version instead of showing a broken page.
const lazyPage = (loader) => lazy(() => loader().then((m) => {
  try { sessionStorage.removeItem('chunk_reload'); } catch (e) { /* ignore */ }
  return m;
}).catch((err) => {
  try {
    if (!sessionStorage.getItem('chunk_reload')) {
      sessionStorage.setItem('chunk_reload', '1');
      window.location.reload();
      return new Promise(() => {});
    }
  } catch (e) { /* ignore */ }
  throw err;
}));
const GoogleAuthPopup = lazyPage(() => import('./pages/GoogleAuthPopup'));
const FacebookAuthPopup = lazyPage(() => import('./pages/FacebookAuthPopup'));
const VerifyOTPPage = lazyPage(() => import('./components/auth/VerifyOTPPage'));
const OnboardingPage = lazyPage(() => import('./components/auth/OnboardingPage'));
const DashboardPage = lazyPage(() => import('./components/dashboard/DashboardPage'));
const ProfilePage = lazyPage(() => import('./components/dashboard/ProfilePage'));
const GuidePage = lazyPage(() => import('./components/Common/GuidePage'));
const MarketPage = lazyPage(() => import('./components/dashboard/market/Market'));
const StoreBuilderRouter = lazyPage(() => import('./components/store-builder/StoreBuilderRouter'));
const PublishDomainSelection = lazyPage(() => import('./components/publish-flow/PublishDomainSelection'));
const PublishHostingChoice = lazyPage(() => import('./components/publish-flow/PublishHostingChoice'));
const PublishHostingSuccess = lazyPage(() => import('./components/publish-flow/PublishHostingSuccess'));
const PublishOwnHostingConfig = lazyPage(() => import('./components/publish-flow/PublishOwnHostingConfig'));
const PublishDnsRequired = lazyPage(() => import('./components/publish-flow/PublishDnsRequired'));
const PublishDnsSuccess = lazyPage(() => import('./components/publish-flow/PublishDnsSuccess'));
const PublishPayment = lazyPage(() => import('./components/publish-flow/PublishPayment'));
const PublishCongratulations = lazyPage(() => import('./components/publish-flow/PublishCongratulations'));
const PublishAlreadyLive = lazyPage(() => import('./components/publish-flow/PublishAlreadyLive'));
const PublishQuickConfirm = lazyPage(() => import('./components/publish-flow/PublishQuickConfirm'));
const QRPaymentReturn = lazyPage(() => import('./pages/QRPaymentReturn'));
const TaggedLinkRedirect = lazyPage(() => import('./pages/TaggedLinkRedirect'));
const AdminLogin = lazyPage(() => import('./pages/admin/AdminLogin'));
const AdminDashboard = lazyPage(() => import('./pages/admin/AdminDashboard'));
const AdminTenants = lazyPage(() => import('./pages/admin/AdminTenants'));
const AdminStores = lazyPage(() => import('./pages/admin/AdminStores'));
const AdminProtectedRoute = lazyPage(() => import('./components/admin/AdminProtectedRoute'));
const NotificationsSettings = lazyPage(() => import('./components/settings/NotificationsSettings'));
const EmailTemplatesPage = lazyPage(() => import('./components/settings/EmailTemplatesPage'));

const PageLoading = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#f7f9fc]">
    <span className="material-symbols-outlined animate-spin text-3xl text-[#556067]">progress_activity</span>
  </div>
);

// Handle impersonation synchronously before React renders
const params = new URLSearchParams(window.location.search);
const impToken = params.get('impersonate');
if (impToken) {
  localStorage.clear();
  localStorage.setItem('token', impToken);
  localStorage.setItem('isImpersonated', 'true');
  localStorage.setItem('loginTime', Date.now().toString());
  // Set device fingerprint so AuthContext auto-verify passes
  const fp = navigator.userAgent + screen.width + screen.height + navigator.language;
  localStorage.setItem('deviceFingerprint', fp);
  sessionStorage.setItem('sessionVerified', 'true');
  sessionStorage.setItem('sessionVerified', '1');
  // Set placeholder user so AuthContext doesn't block
  localStorage.setItem('user', JSON.stringify({ id: 0, impersonated: true }));
  window.history.replaceState({}, '', '/dashboard');
}

const ImpersonationHandler = () => null;

function App() {
  return (
    <AuthProvider>
      <Toaster position="top-center" toastOptions={{ duration: 4000, style: { borderRadius: '10px', fontWeight: '500', fontSize: '14px' }, success: { style: { background: '#006d2f', color: '#fff' } }, error: { style: { background: '#ba1a1a', color: '#fff' } } }} />
      <StoreBuilderProvider>
        <ImpersonationHandler />
        <BrowserRouter>
          <Suspense fallback={<PageLoading />}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LoginPage />} />
            <Route path="/r/:slug" element={<TaggedLinkRedirect />} />
            <Route path="/verify-otp" element={<VerifyOTPPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />
            
            {/* Tenant Routes (Protected) */}
            <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/profile/:section" element={<ProfilePage />} />
            <Route path="/guides/:slug" element={<GuidePage />} />
            <Route path="/market" element={<ProtectedRoute><MarketPage /></ProtectedRoute>} />
            
            {/* Publish Flow Routes - outside StoreBuilderRouter to avoid context conflicts */}
            <Route path="/store-builder/publish/domain" element={<ProtectedRoute><PublishDomainSelection /></ProtectedRoute>} />
            <Route path="/store-builder/publish/hosting" element={<ProtectedRoute><PublishHostingChoice /></ProtectedRoute>} />
            <Route path="/store-builder/publish/hosting-success" element={<ProtectedRoute><PublishHostingSuccess /></ProtectedRoute>} />
            <Route path="/store-builder/publish/own-hosting" element={<ProtectedRoute><PublishOwnHostingConfig /></ProtectedRoute>} />
            <Route path="/store-builder/publish/dns" element={<ProtectedRoute><PublishDnsRequired /></ProtectedRoute>} />
            <Route path="/store-builder/publish/dns-success" element={<ProtectedRoute><PublishDnsSuccess /></ProtectedRoute>} />
            <Route path="/store-builder/publish/payment" element={<ProtectedRoute><PublishPayment /></ProtectedRoute>} />
            <Route path="/store-builder/publish/success" element={<ProtectedRoute><PublishCongratulations /></ProtectedRoute>} />
            <Route path="/store-builder/publish/already-live" element={<ProtectedRoute><PublishAlreadyLive /></ProtectedRoute>} />
            <Route path="/store-builder/publish/quick-confirm" element={<ProtectedRoute><PublishQuickConfirm /></ProtectedRoute>} />

            {/* ✅ FIX: Add /* to match any nested routes */}
            <Route path="/store-builder/*" element={<ProtectedRoute><StoreBuilderRouter /></ProtectedRoute>} />
            
            <Route path="/qr-payment-return" element={<ProtectedRoute><QRPaymentReturn /></ProtectedRoute>} />
            <Route path="/auth/google-popup" element={<GoogleAuthPopup />} />
            <Route path="/auth/facebook-popup" element={<FacebookAuthPopup />} />
            {/* Super Admin Routes */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/dashboard" element={<AdminProtectedRoute><AdminDashboard /></AdminProtectedRoute>} />
            <Route path="/admin/tenants" element={<AdminProtectedRoute><AdminTenants /></AdminProtectedRoute>} />
            <Route path="/admin/stores" element={<AdminProtectedRoute><AdminStores /></AdminProtectedRoute>} />
            <Route path="/store/:storeId/settings/notifications" element={<ProtectedRoute><NotificationsSettings /></ProtectedRoute>} />
                <Route path="/store/:storeId/settings/email-templates" element={<ProtectedRoute><EmailTemplatesPage /></ProtectedRoute>} />
          </Routes>
          </Suspense>
          <SiteFooter />
        </BrowserRouter>
      </StoreBuilderProvider>
    </AuthProvider>
  );
}

export default App;
