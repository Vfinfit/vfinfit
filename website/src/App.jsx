import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import VerificationModal from './components/VerificationModal';
import TrustBotModal from './components/TrustBotModal';
import OnboardingModal from './components/OnboardingModal';
import StaffLoginModal from './components/StaffLoginModal';
import ClientPortalModal from './components/ClientPortalModal';
import CallbackModal from './components/CallbackModal';
import MobileBottomNav from './components/MobileBottomNav';
import FloatingTrustActions from './components/FloatingTrustActions';
import FloatingReel from './components/FloatingReel';
import GlobalGradientBackground from './components/GlobalGradientBackground';
import BackgroundWatermark from './components/BackgroundWatermark';

// Pages
import OverviewPage from './pages/OverviewPage';
import DepositProtectionPage from './pages/DepositProtectionPage';
import LicensingPage from './pages/LicensingPage';
import FeesPage from './pages/FeesPage';
import SecurityPage from './pages/SecurityPage';
import RiskDisclosuresPage from './pages/RiskDisclosuresPage';
import ProductsPage from './pages/ProductsPage';
import TrustCenterPage from './pages/TrustCenterPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import AuthPage from './pages/AuthPage';
import OTPPage from './pages/OTPPage';
import FAQPage from './pages/FAQPage';
import DownloadPage from './pages/DownloadPage';
import BlogPage from './pages/BlogPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  const [activePage, setActivePage] = useState('overview');
  const [isVerifierOpen, setIsVerifierOpen] = useState(false);
  const [isTrustBotOpen, setIsTrustBotOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isStaffLoginOpen, setIsStaffLoginOpen] = useState(false);
  const [isClientLoginOpen, setIsClientLoginOpen] = useState(false);
  const [isCallbackOpen, setIsCallbackOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState('Personal Tax & Vault');

  // Handle opening onboarding modal with specific pre-selected product
  const handleOpenOnboarding = (prodName) => {
    if (prodName && typeof prodName === 'string') setSelectedProduct(prodName);
    setIsOnboardingOpen(true);
  };

  // Handle mobile device redirection & direct login query params (?login=1, ?mode=desktop)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('mode') === 'desktop' || params.get('desktop') === '1' || sessionStorage.getItem('vfinfit_force_desktop') === '1') {
        if (params.get('mode') === 'desktop' || params.get('desktop') === '1') {
          sessionStorage.setItem('vfinfit_force_desktop', '1');
        }
      } else {
        const ua = navigator.userAgent || '';
        const isMobilePhone = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|mobile/i.test(ua);
        const isTouchSmallScreen = window.innerWidth <= 768 && (('ontouchstart' in window) || navigator.maxTouchPoints > 0);
        if (isMobilePhone || isTouchSmallScreen) {
          window.location.replace('/mobile.html' + window.location.search);
          return;
        }
      }

      const loginParam = params.get('login') || params.get('auth');
      if (loginParam === 'staff' || loginParam === 'admin' || loginParam === 'agent') {
        setIsStaffLoginOpen(true);
      } else if (loginParam === '1' || loginParam === 'client' || loginParam === 'customer' || loginParam === 'vault') {
        setIsClientLoginOpen(true);
      }
    } catch (e) {}
  }, []);

  // Scroll to top on page switch
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePage]);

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
        onOpenVerifier={() => setIsVerifierOpen(true)}
        onOpenCallback={() => setIsCallbackOpen(true)}
        onOpenClientLogin={() => setIsClientLoginOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 relative z-10">
        {activePage === 'overview' && (
          <OverviewPage
            setActivePage={setActivePage}
            onOpenVerifier={() => setIsVerifierOpen(true)}
            onOpenTrustBot={() => setIsTrustBotOpen(true)}
            onOpenOnboarding={handleOpenOnboarding}
            onOpenCallback={() => setIsCallbackOpen(true)}
            onOpenClientLogin={() => setIsClientLoginOpen(true)}
          />
        )}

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
      <VerificationModal
        isOpen={isVerifierOpen}
        onClose={() => setIsVerifierOpen(false)}
      />

      <TrustBotModal
        isOpen={isTrustBotOpen}
        onClose={() => setIsTrustBotOpen(false)}
      />

      <OnboardingModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
        selectedProduct={selectedProduct}
      />

      {/* Staff / Employee Dashboard Portal Modal */}
      <StaffLoginModal
        isOpen={isStaffLoginOpen}
        onClose={() => setIsStaffLoginOpen(false)}
        onSwitchToClient={() => {
          setIsStaffLoginOpen(false);
          setIsClientLoginOpen(true);
        }}
      />

      {/* Client Portal / Open Vault Modal */}
      <ClientPortalModal
        isOpen={isClientLoginOpen}
        onClose={() => setIsClientLoginOpen(false)}
        onSwitchToStaff={() => {
          setIsClientLoginOpen(false);
          setIsStaffLoginOpen(true);
        }}
      />

      {/* Request a Call Back Modal */}
      <CallbackModal
        isOpen={isCallbackOpen}
        onClose={() => setIsCallbackOpen(false)}
      />

      {/* Fixed Mobile Bottom Navigation Bar (Home, Services, Trust Agent, Documents, Profile) */}
      <MobileBottomNav
        activePage={activePage}
        setActivePage={setActivePage}
        onOpenCallback={() => setIsCallbackOpen(true)}
        onOpenClientLogin={() => setIsClientLoginOpen(true)}
        onOpenTrustBot={() => setIsTrustBotOpen(true)}
      />

    </div>
  );
}
