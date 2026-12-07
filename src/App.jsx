import React from 'react';
import { Toaster } from 'react-hot-toast';
import GoogleAuthPopup from './pages/GoogleAuthPopup';
import FacebookAuthPopup from './pages/FacebookAuthPopup';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './Context/AuthContext';
import { StoreBuilderProvider } from './Context/StoreBuilderContext';
import LoginPage from './components/auth/LoginPage';
import VerifyOTPPage from './components/auth/VerifyOTPPage';
import OnboardingPage from './components/auth/OnboardingPage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import DashboardPage from './components/dashboard/DashboardPage';
import ProfilePage from './components/dashboard/ProfilePage';
import GuidePage from './components/Common/GuidePage';
import MarketPage from './components/dashboard/market/Market';
import StoreBuilderRouter from './components/store-builder/StoreBuilderRouter';
import PublishDomainSelection from './components/publish-flow/PublishDomainSelection';
import PublishHostingChoice from './components/publish-flow/PublishHostingChoice';
import PublishHostingSuccess from './components/publish-flow/PublishHostingSuccess';
import PublishOwnHostingConfig from './components/publish-flow/PublishOwnHostingConfig';
import PublishDnsRequired from './components/publish-flow/PublishDnsRequired';
import PublishDnsSuccess from './components/publish-flow/PublishDnsSuccess';
import PublishPayment from './components/publish-flow/PublishPayment';
import PublishCongratulations from './components/publish-flow/PublishCongratulations';
import PublishAlreadyLive from './components/publish-flow/PublishAlreadyLive';
import PublishQuickConfirm from './components/publish-flow/PublishQuickConfirm';
import QRPaymentReturn from './pages/QRPaymentReturn';
import SiteFooter from './components/Common/SiteFooter';

// Super Admin Imports
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminTenants from './pages/admin/AdminTenants';
import AdminStores from './pages/admin/AdminStores';
import AdminProtectedRoute from './components/admin/AdminProtectedRoute';
import NotificationsSettings from './components/settings/NotificationsSettings';
import EmailTemplatesPage from './components/settings/EmailTemplatesPage';

import './styles/globals.css';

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
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LoginPage />} />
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
          <SiteFooter />
        </BrowserRouter>
      </StoreBuilderProvider>
    </AuthProvider>
  );
}

export default App;
