import React, { useState, useEffect, lazy, Suspense } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import FloatingTrustActions from './components/FloatingTrustActions';
import FloatingReel from './components/FloatingReel';
import GlobalGradientBackground from './components/GlobalGradientBackground';
import BackgroundWatermark from './components/BackgroundWatermark';
import MobileBottomNav from './components/MobileBottomNav';

// Direct import for immediate LCP paint
import OverviewPage from './pages/OverviewPage';

// Lazy load secondary pages on demand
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

// Lazy load interactive modals
const VerificationModal = lazy(() => import('./components/VerificationModal'));
const TrustBotModal = lazy(() => import('./components/TrustBotModal'));
const OnboardingModal = lazy(() => import('./components/OnboardingModal'));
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
  const [activePage, setActivePage] = useState('overview');
  const [isVaultSelectorOpen, setIsVaultSelectorOpen] = useState(false);
  const [isVerifierOpen, setIsVerifierOpen] = useState(false);
  const [isTrustBotOpen, setIsTrustBotOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isStaffLoginOpen, setIsStaffLoginOpen] = useState(false);
  const [isClientLoginOpen, setIsClientLoginOpen] = useState(false);
  const [isCallbackOpen, setIsCallbackOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState('Personal Tax & Vault');

  // Guarantee only one modal is open at any time
  const closeAllModals = () => {
    setIsVaultSelectorOpen(false);
    setIsStaffLoginOpen(false);
    setIsClientLoginOpen(false);
    setIsCallbackOpen(false);
    setIsVerifierOpen(false);
    setIsTrustBotOpen(false);
    setIsOnboardingOpen(false);
  };

  // Open Vault Access Selector
  const handleOpenVault = () => {
    closeAllModals();
    setIsVaultSelectorOpen(true);
  };

  // Standalone Company OS Header Trigger
  const handleOpenCompanyOS = () => {
    try {
      const stored = localStorage.getItem('finfit_auth_session');
      const session = stored ? JSON.parse(stored) : null;
      if (session?.authenticated && ['ADMIN', 'AGENT', 'EMPLOYEE'].includes(session?.role)) {
        setActivePage('os');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    } catch (e) {}
    closeAllModals();
    setIsStaffLoginOpen(true);
  };

  // Selector Option 1: Company OS
  const handleSelectCompanyOS = () => {
    closeAllModals();
    try {
      const stored = localStorage.getItem('finfit_auth_session');
      const session = stored ? JSON.parse(stored) : null;
      if (session?.authenticated && ['ADMIN', 'AGENT', 'EMPLOYEE'].includes(session?.role)) {
        setActivePage('os');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    } catch (e) {}
    setIsStaffLoginOpen(true);
  };

  // Selector Option 2: Employee / Kiosk
  const handleSelectEmployeeKiosk = () => {
    closeAllModals();
    setIsStaffLoginOpen(true);
  };

  // Selector Option 3: Customer
  const handleSelectCustomer = () => {
    closeAllModals();
    setIsClientLoginOpen(true);
  };

  // Handle opening onboarding modal with specific pre-selected product
  const handleOpenOnboarding = (prodName) => {
    if (prodName && typeof prodName === 'string') setSelectedProduct(prodName);
    closeAllModals();
    setIsOnboardingOpen(true);
  };

  // Handle query parameter for direct login modals (?login=1, ?login=staff, ?login=client, ?os=1, ?vault=1)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const loginParam = params.get('login') || params.get('auth');
      const osParam = params.get('os') || params.get('workspace') || params.get('dashboard');
      const vaultParam = params.get('vault');
      
      if (vaultParam === '1' || vaultParam === 'true') {
        setIsVaultSelectorOpen(true);
      } else if (osParam === '1' || osParam === 'true') {
        setActivePage('os');
      } else if (loginParam === 'staff' || loginParam === 'admin' || loginParam === 'agent') {
        setIsStaffLoginOpen(true);
      } else if (loginParam === '1' || loginParam === 'client' || loginParam === 'customer') {
        setIsClientLoginOpen(true);
      }
    } catch (e) {}
  }, []);

  // Scroll to top on page switch
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePage]);

  // If activePage is 'os', render the full VFinFit Company Operating System
  if (activePage === 'os') {
    return (
      <OSProvider>
        <Suspense fallback={<PageLoader />}>
          <OSShell onExitToWebsite={() => setActivePage('overview')} />
        </Suspense>
      </OSProvider>
    );
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-900 flex flex-col justify-between selection:bg-blue-600 selection:text-white font-sans relative">
      
      {/* Site-wide Ambient Flowing Gradient Waves Canvas */}
      <GlobalGradientBackground />

      {/* Site-wide Vfinfit Security Watermark Layer */}
      <BackgroundWatermark />

      {/* Header & Global Navbar */}
      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
        onOpenVerifier={() => { closeAllModals(); setIsVerifierOpen(true); }}
        onOpenCallback={() => { closeAllModals(); setIsCallbackOpen(true); }}
        onOpenVault={handleOpenVault}
        onOpenCompanyOS={handleOpenCompanyOS}
        onOpenClientLogin={() => { closeAllModals(); setIsClientLoginOpen(true); }}
      />

      {/* Main Content Area */}
      <main className="flex-1 relative z-10">
        {activePage === 'overview' ? (
          <OverviewPage
            setActivePage={setActivePage}
            onOpenVerifier={() => { closeAllModals(); setIsVerifierOpen(true); }}
            onOpenTrustBot={() => { closeAllModals(); setIsTrustBotOpen(true); }}
            onOpenOnboarding={handleOpenOnboarding}
            onOpenCallback={() => { closeAllModals(); setIsCallbackOpen(true); }}
            onOpenVault={handleOpenVault}
            onOpenClientLogin={() => { closeAllModals(); setIsClientLoginOpen(true); }}
          />
        ) : (
          <Suspense fallback={<PageLoader />}>
            {activePage === 'deposit-protection' && (
              <DepositProtectionPage
                setActivePage={setActivePage}
                onOpenVerifier={() => setIsVerifierOpen(true)}
                onOpenOnboarding={handleOpenOnboarding}
              />
            )}

            {activePage === 'licensing' && (
              <LicensingPage
                setActivePage={setActivePage}
                onOpenVerifier={() => setIsVerifierOpen(true)}
              />
            )}

            {activePage === 'fees' && (
              <FeesPage
                setActivePage={setActivePage}
                onOpenOnboarding={handleOpenOnboarding}
              />
            )}

            {activePage === 'security' && (
              <SecurityPage
                setActivePage={setActivePage}
                onOpenVerifier={() => setIsVerifierOpen(true)}
                onOpenOnboarding={handleOpenOnboarding}
              />
            )}

            {activePage === 'risk-disclosures' && (
              <RiskDisclosuresPage
                setActivePage={setActivePage}
                onOpenOnboarding={handleOpenOnboarding}
                onOpenTrustBot={() => setIsTrustBotOpen(true)}
              />
            )}

            {activePage === 'products' && (
              <ProductsPage
                setActivePage={setActivePage}
                onOpenOnboarding={handleOpenOnboarding}
              />
            )}

            {activePage === 'trust-center' && (
              <TrustCenterPage
                setActivePage={setActivePage}
                onOpenVerifier={() => setIsVerifierOpen(true)}
                onOpenOnboarding={handleOpenOnboarding}
              />
            )}

            {activePage === 'about' && (
              <AboutPage
                setActivePage={setActivePage}
              />
            )}

            {activePage === 'contact' && (
              <ContactPage
                setActivePage={setActivePage}
              />
            )}

            {activePage === 'auth' && (
              <AuthPage
                setActivePage={setActivePage}
              />
            )}

            {activePage === 'otp' && (
              <OTPPage
                setActivePage={setActivePage}
              />
            )}

            {activePage === 'faq' && (
              <FAQPage
                setActivePage={setActivePage}
              />
            )}

            {activePage === 'download' && (
              <DownloadPage
                setActivePage={setActivePage}
              />
            )}

            {activePage === 'blog' && (
              <BlogPage
                setActivePage={setActivePage}
              />
            )}

            {activePage === '404' && (
              <NotFoundPage
                setActivePage={setActivePage}
              />
            )}
          </Suspense>
        )}
      </main>

      {/* Draggable Floating Video Reel */}
      <FloatingReel />

      {/* Floating Trust Action Circular Buttons */}
      <FloatingTrustActions
        onOpenCallback={() => setIsCallbackOpen(true)}
        onOpenTrustBot={() => setIsTrustBotOpen(true)}
        isTrustBotOpen={isTrustBotOpen}
      />

      {/* Footer */}
      <Footer
        setActivePage={setActivePage}
        onOpenVerifier={() => setIsVerifierOpen(true)}
        onOpenTrustBot={() => setIsTrustBotOpen(true)}
      />

      {/* Interactive Modals */}
      <Suspense fallback={null}>
        {/* Open Vault Access Selector Modal (Exactly 3 Portals: Company OS, Employee / Kiosk, Customer) */}
        {isVaultSelectorOpen && (
          <VaultAccessSelectorModal
            isOpen={isVaultSelectorOpen}
            onClose={() => setIsVaultSelectorOpen(false)}
            onSelectCompanyOS={handleSelectCompanyOS}
            onSelectEmployeeKiosk={handleSelectEmployeeKiosk}
            onSelectCustomer={handleSelectCustomer}
          />
        )}

        {isVerifierOpen && (
          <VerificationModal
            isOpen={isVerifierOpen}
            onClose={() => setIsVerifierOpen(false)}
          />
        )}

        {isTrustBotOpen && (
          <TrustBotModal
            isOpen={isTrustBotOpen}
            onClose={() => setIsTrustBotOpen(false)}
          />
        )}

        {isOnboardingOpen && (
          <OnboardingModal
            isOpen={isOnboardingOpen}
            onClose={() => setIsOnboardingOpen(false)}
            selectedProduct={selectedProduct}
          />
        )}

        {/* Staff / Employee Dashboard Portal Modal */}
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

        {/* Client Portal / Customer Modal */}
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

        {/* Schedule Call Back Modal */}
        {isCallbackOpen && (
          <CallbackModal
            isOpen={isCallbackOpen}
            onClose={() => setIsCallbackOpen(false)}
          />
        )}
      </Suspense>

      {/* Fixed Mobile Bottom Navigation Bar (Home, Services, Trust Agent, Documents, Vault) */}
      <MobileBottomNav
        activePage={activePage}
        setActivePage={setActivePage}
        onOpenCallback={() => { closeAllModals(); setIsCallbackOpen(true); }}
        onOpenVault={handleOpenVault}
        onOpenClientLogin={() => { closeAllModals(); setIsClientLoginOpen(true); }}
        onOpenTrustBot={() => { closeAllModals(); setIsTrustBotOpen(true); }}
      />

    </div>
  );
}
