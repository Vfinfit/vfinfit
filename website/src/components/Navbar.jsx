import React, { useState, useEffect, useRef } from 'react';
import { ChevronRight, PhoneCall } from 'lucide-react';
import StaggeredMenu from './StaggeredMenu';
import SpecularButton from './SpecularButton';

const allPages = [
  { id: 'overview', label: 'Trust Hub' },
  { id: 'licensing', label: 'Licensing' },
  { id: 'deposit-protection', label: 'Deposit Protection' },
  { id: 'fees', label: 'Fees' },
  { id: 'security', label: 'Security' },
  { id: 'risk-disclosures', label: 'Risk Disclosures' },
  { id: 'products', label: 'Products' },
  { id: 'trust-center', label: 'Trust Center' },
  { id: 'about', label: 'About' },
  { id: 'faq', label: 'FAQ' },
  { id: 'contact', label: 'Contact' },
  { id: 'blog', label: 'Blog' },
  { id: 'download', label: 'App' },
];

export default function Navbar({
  activePage,
  setActivePage,
  onOpenVerifier,
  onOpenCallback,
  onOpenVault,
  onOpenCompanyOS,
  onOpenClientLogin
}) {
  const [scrolled, setScrolled] = useState(false);
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 });
  const navRef = useRef(null);
  const itemRefs = useRef({});

  // Scrolled state
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Traveling underline indicator
  useEffect(() => {
    const el = itemRefs.current[activePage];
    const nav = navRef.current;
    if (el && nav) {
      const navRect = nav.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      setIndicatorStyle({
        left: elRect.left - navRect.left,
        width: elRect.width,
      });
    }
  }, [activePage]);

  const handleNav = (id) => {
    setActivePage(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCompanyOSClick = () => {
    if (onOpenCompanyOS) {
      onOpenCompanyOS();
    } else {
      handleNav('os');
    }
  };

  const handleOpenVaultClick = () => {
    if (onOpenVault) {
      onOpenVault();
    } else if (onOpenClientLogin) {
      onOpenClientLogin();
    }
  };

  // Items for staggered mobile menu
  const mobileMenuItems = [
    ...allPages.map(p => ({
      label: p.label,
      ariaLabel: `Go to ${p.label}`,
      link: '#',
      onClick: () => handleNav(p.id)
    })),
    {
      label: 'Company OS',
      ariaLabel: 'Open VFinFit Company Operating System',
      link: '#',
      onClick: handleCompanyOSClick
    },
    {
      label: 'Open Vault',
      ariaLabel: 'Open Vfinfit Access Vault',
      link: '#',
      onClick: handleOpenVaultClick
    },
    {
      label: 'Get a Call Back',
      ariaLabel: 'Request a Call Back',
      link: '#',
      onClick: onOpenCallback
    }
  ];

  const socialLinks = [
    { label: 'Twitter', link: '#' },
    { label: 'LinkedIn', link: '#' },
    { label: 'GitHub', link: '#' },
  ];

  // Primary nav items (shown in desktop navbar)
  const primaryNav = allPages.slice(0, 8);

  return (
    <>
      {/* Main hairline navbar — Navigation 15 style */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-white/95 backdrop-blur-xl shadow-md shadow-slate-200/50 border-b border-slate-200'
            : 'bg-white/80 backdrop-blur-md border-b border-slate-200/80'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            
            {/* Brand Logo with cropped image */}
            <button onClick={() => handleNav('overview')} aria-label="Vfinfit Homepage" className="flex items-center gap-2.5 group cursor-pointer">
              <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-blue-600/30 shadow-md group-hover:scale-105 transition-transform flex-shrink-0">
                <img
                  src="/logo.jpg"
                  alt="Vfinfit Logo"
                  width="40"
                  height="40"
                  className="w-full h-full object-cover scale-105"
                />
              </div>
              <div className="text-left">
                <span className="text-xl font-black text-slate-900 tracking-tight block leading-tight">
                  Vfinfit
                </span>
                <span className="text-[10px] font-semibold text-slate-500 tracking-wide uppercase block -mt-0.5">
                  Financial Trust
                </span>
              </div>
            </button>

            {/* Desktop nav with traveling underline */}
            <nav ref={navRef} className="hidden lg:flex items-center gap-1 relative">
              {primaryNav.map((item) => (
                <button
                  key={item.id}
                  ref={(el) => (itemRefs.current[item.id] = el)}
                  onClick={() => handleNav(item.id)}
                  className={`px-3 py-2 text-[13px] font-bold transition-colors duration-200 ${
                    activePage === item.id ? 'text-blue-600' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}

              {/* Traveling underline indicator */}
              <span
                className="absolute bottom-0 h-[2.5px] bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] shadow-sm shadow-blue-500/30"
                style={{
                  left: `${indicatorStyle.left}px`,
                  width: `${indicatorStyle.width}px`,
                }}
              />
            </nav>

            {/* Right actions: Company OS, Get a Call Back & Open Vault */}
            <div className="hidden sm:flex items-center gap-2.5">
              <button
                onClick={handleCompanyOSClick}
                className="px-3.5 py-2 text-xs font-bold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
                <span>Company OS</span>
              </button>

              <button
                onClick={onOpenCallback}
                className="px-3.5 py-2 text-xs font-bold text-slate-700 hover:text-slate-950 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                <span>Get a Call Back</span>
              </button>

              <SpecularButton
                size="sm"
                radius={12}
                baseColor="#0a194f"
                textColor="#ffffff"
                lineColor="#38bdf8"
                intensity={0.9}
                shineSize={8}
                onClick={handleOpenVaultClick}
              >
                Open Vault
                <ChevronRight className="w-3.5 h-3.5" />
              </SpecularButton>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile StaggeredMenu */}
      <div className="lg:hidden">
        <StaggeredMenu
          position="right"
          items={mobileMenuItems}
          socialItems={socialLinks}
          displaySocials={true}
          displayItemNumbering={true}
          menuButtonColor="#0f172a"
          openMenuButtonColor="#ffffff"
          changeMenuColorOnOpen={true}
          colors={['#0f172a', '#1d54f7']}
          logoUrl="/logo.jpg"
          accentColor="#10b981"
        />
      </div>
    </>
  );
}
