import React, { useState, useEffect, lazy, Suspense } from 'react';

// New Active Website Page (CEO approved overhaul)
import StitchNewWebsite from './pages/StitchNewWebsite';
import PublicAssistant from './components/PublicAssistant';
import SocialDock from './components/SocialDock';

// System modals & backend tools
const StaffLoginModal = lazy(() => import('./components/StaffLoginModal'));
const CallbackModal = lazy(() => import('./components/CallbackModal'));
const VaultAccessSelectorModal = lazy(() => import('./components/VaultAccessSelectorModal'));

const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin"></div>
  </div>
);

export default function App() {
  const [activePage, setActivePage] = useState('website');
  const [requestedView, setRequestedView] = useState(null);
  const [isStaffLoginOpen, setIsStaffLoginOpen] = useState(false);
  const [isCallbackOpen, setIsCallbackOpen] = useState(false);
  const [isVaultSelectorOpen, setIsVaultSelectorOpen] = useState(false);

  const closeAllModals = () => {
    setIsStaffLoginOpen(false);
    setIsCallbackOpen(false);
    setIsVaultSelectorOpen(false);
  };

  const openClientLoginView = () => {
    closeAllModals();
    setRequestedView('client-login');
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
        openClientLoginView();
      }
    } catch (e) {}
  }, []);

  // Directly route portal paths to dashboard.html. Backend identity decides workspace authority.
  const path = window.location.pathname;
  if (path === '/client' || path.startsWith('/client/')) {
    window.location.replace('/dashboard.html' + window.location.search);
    return <PageLoader />;
  }
  if (path === '/kiosk' || path.startsWith('/kiosk/')) {
    window.location.replace('/portal.html' + window.location.search);
    return <PageLoader />;
  }
  if (path === '/admin' || path.startsWith('/admin/')) {
    window.location.replace('/portal.html' + window.location.search);
    return <PageLoader />;
  }
  if (path === '/employee' || path.startsWith('/employee/')) {
    window.location.replace('/portal.html' + window.location.search);
    return <PageLoader />;
  }
  if (['/reset-password', '/dashboard'].some(p => path === p || path.startsWith(p + '/'))) {
    window.location.replace('/dashboard.html' + window.location.search);
    return <PageLoader />;
  }

  // Render VFinFit Unified Company Operating System / Dashboard when activePage === 'os'
  if (activePage === 'os') {
    window.location.replace('/dashboard.html');
    return <PageLoader />;
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 selection:bg-blue-600 selection:text-white font-sans relative">
      <PublicAssistant />
      <SocialDock />
      
      {/* Primary Active Website Component */}
      <StitchNewWebsite
        targetView={requestedView}
        onOpenClientLogin={openClientLoginView}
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
            onSwitchToClient={openClientLoginView}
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
            onSelectAccess={(type) => {
              setIsVaultSelectorOpen(false);
              if (type === 'client') openClientLoginView();
              else setIsStaffLoginOpen(true);
            }}
          />
        )}
      </Suspense>
    </div>
  );
}
