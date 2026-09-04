import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Agentation } from 'agentation';

// New Active Website Page (CEO approved overhaul)
import StitchNewWebsite from './pages/StitchNewWebsite';

// Preserved old website pages (disconnected from default route but retained on disk)
import OverviewPage from './pages/OverviewPage';
const DepositProtectionPage = lazy(() => import('./pages/DepositProtectionPage'));
const LicensingPage = lazy(() => import('./pages/LicensingPage'));
const FeesPage = lazy(() => import('./pages/FeesPage'));
const SecurityPage = lazy(() => import('./pages/SecurityPage'));
const RiskDisclosuresPage = lazy(() => import('./pages/RiskDisclosuresPage'));
const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const TrustCenterPage = lazy(() => import('./pages/TrustCenterPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const OTPPage = lazy(() => import('./pages/OTPPage'));
const FAQPage = lazy(() => import('./pages/FAQPage'));
const DownloadPage = lazy(() => import('./pages/DownloadPage'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

// System modals & backend tools
const StaffLoginModal = lazy(() => import('./components/StaffLoginModal'));
const ClientPortalModal = lazy(() => import('./components/ClientPortalModal'));
const CallbackModal = lazy(() => import('./components/CallbackModal'));
const VaultAccessSelectorModal = lazy(() => import('./components/VaultAccessSelectorModal'));

// VFinFit Unified Company Operating System
const OSShell = lazy(() => import('./os/components/layout/OSShell'));
import { OSProvider } from './os/context/OSContext';

const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin"></div>
  </div>
);

export default function App() {
  const [activePage, setActivePage] = useState('website');
  const [isStaffLoginOpen, setIsStaffLoginOpen] = useState(false);
  const [isClientLoginOpen, setIsClientLoginOpen] = useState(false);
  const [isCallbackOpen, setIsCallbackOpen] = useState(false);
  const [isVaultSelectorOpen, setIsVaultSelectorOpen] = useState(false);

  const closeAllModals = () => {
    setIsStaffLoginOpen(false);
    setIsClientLoginOpen(false);
    setIsCallbackOpen(false);
    setIsVaultSelectorOpen(false);
  };

  // Handle URL query parameters (?os=1, ?dashboard=1, ?login=staff, ?login=client)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const loginParam = params.get('login') || params.get('auth');
      const osParam = params.get('os') || params.get('workspace') || params.get('dashboard');

      if (osParam === '1' || osParam === 'true') {
        setActivePage('os');
      } else if (loginParam === 'staff' || loginParam === 'admin' || loginParam === 'agent') {
        setIsStaffLoginOpen(true);
      } else if (loginParam === '1' || loginParam === 'client' || loginParam === 'customer') {
        setIsClientLoginOpen(true);
      }
    } catch (e) {}
  }, []);

  // Render VFinFit Unified Company Operating System / Dashboard when activePage === 'os'
  if (activePage === 'os') {
    return (
      <OSProvider>
        <Suspense fallback={<PageLoader />}>
          <OSShell onExitToWebsite={() => setActivePage('website')} />
        </Suspense>
      </OSProvider>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 selection:bg-blue-600 selection:text-white font-sans relative">
      
      {/* Primary Active Website Component (CEO Approved Design from stitch_vfinfit_website_visual_overhaul) */}
      <StitchNewWebsite
        onOpenClientLogin={() => { closeAllModals(); setIsClientLoginOpen(true); }}
        onOpenStaffLogin={() => { closeAllModals(); setIsStaffLoginOpen(true); }}
        onOpenCallback={() => { closeAllModals(); setIsCallbackOpen(true); }}
        onOpenOS={() => setActivePage('os')}
      />

      {/* System Modals Connected to Backend */}
      <Suspense fallback={null}>
        {isStaffLoginOpen && (
          <StaffLoginModal
            isOpen={isStaffLoginOpen}
            onClose={() => setIsStaffLoginOpen(false)}
            onSwitchToClient={() => {
              setIsStaffLoginOpen(false);
              setIsClientLoginOpen(true);
            }}
          />
        )}

        {isClientLoginOpen && (
          <ClientPortalModal
            isOpen={isClientLoginOpen}
            onClose={() => setIsClientLoginOpen(false)}
            onSwitchToStaff={() => {
              setIsClientLoginOpen(false);
              setIsStaffLoginOpen(true);
            }}
          />
        )}

        {isCallbackOpen && (
          <CallbackModal
            isOpen={isCallbackOpen}
            onClose={() => setIsCallbackOpen(false)}
          />
        )}

        {isVaultSelectorOpen && (
          <VaultAccessSelectorModal
            isOpen={isVaultSelectorOpen}
            onClose={() => setIsVaultSelectorOpen(false)}
            onSelectCompanyOS={() => setActivePage('os')}
            onSelectEmployeeKiosk={() => setIsStaffLoginOpen(true)}
            onSelectCustomer={() => setIsClientLoginOpen(true)}
          />
        )}
      </Suspense>

      {/* Agentation Visual Feedback & Element Annotation Tool */}
      <Agentation />
    </div>
  );
}
