import React, { useState, useEffect } from 'react';
import { PhoneCall, ShieldCheck, ArrowRight, ExternalLink, X, Menu } from 'lucide-react';

export default function StaggeredMenu({
  position = 'right',
  items = [],
  socialItems = [],
  displaySocials = true,
  displayItemNumbering = true,
  menuButtonColor = '#0f172a',
  openMenuButtonColor = '#ffffff',
  changeMenuColorOnOpen = true,
  logoUrl = '/logo.jpg',
  accentColor = '#10b981',
  onMenuOpen,
  onMenuClose,
}) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next && onMenuOpen) onMenuOpen();
    if (!next && onMenuClose) onMenuClose();
  };

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const btnColor = isOpen && changeMenuColorOnOpen ? openMenuButtonColor : menuButtonColor;

  return (
    <>
      {/* Fixed Menu Toggle Button */}
      <button
        onClick={toggleMenu}
        className="fixed z-[10000] flex flex-col items-center justify-center w-11 h-11 rounded-2xl bg-white/90 shadow-lg border border-slate-200/80 backdrop-blur-md cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95"
        style={{
          [position === 'right' ? 'right' : 'left']: '1rem',
          top: '0.85rem',
        }}
        aria-label={isOpen ? 'Close navigation directory' : 'Open navigation directory'}
      >
        <span
          className="block w-5 h-[2px] rounded-full transition-all duration-300 origin-center"
          style={{
            backgroundColor: isOpen ? '#0f172a' : btnColor,
            transform: isOpen ? 'rotate(45deg) translateY(4px)' : 'none',
          }}
        />
        <span
          className="block w-5 h-[2px] rounded-full transition-all duration-300 my-1"
          style={{
            backgroundColor: isOpen ? '#0f172a' : btnColor,
            opacity: isOpen ? 0 : 1,
            transform: isOpen ? 'translateX(6px)' : 'none',
          }}
        />
        <span
          className="block w-5 h-[2px] rounded-full transition-all duration-300 origin-center"
          style={{
            backgroundColor: isOpen ? '#0f172a' : btnColor,
            transform: isOpen ? 'rotate(-45deg) translateY(-4px)' : 'none',
          }}
        />
      </button>

      {/* Full-screen Modern Mobile Directory Menu */}
      <div
        className={`fixed inset-0 z-[9999] transition-all duration-500 bg-[#050e28]/98 backdrop-blur-3xl text-white ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="w-full h-full max-w-lg mx-auto flex flex-col justify-between p-5 sm:p-8 pt-18 pb-8 overflow-y-auto hide-scrollbar">
          
          {/* Top Brand Header */}
          <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4 flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full overflow-hidden border border-blue-400/40 shadow-sm flex-shrink-0">
                <img src={logoUrl} alt="Vfinfit" className="w-full h-full object-cover" />
              </div>
              <div>
                <span className="text-sm font-black text-white tracking-tight font-['Outfit'] block leading-none">
                  VFINFIT DIRECTORY
                </span>
                <span className="text-[8px] font-bold text-blue-300 uppercase tracking-widest">
                  TAX CONSULTANT & VAULT
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick CTA Action Tiles */}
          <div className="grid grid-cols-2 gap-2.5 mb-5 flex-shrink-0">
            <button
              onClick={() => {
                setIsOpen(false);
                const callItem = items.find(i => i.label?.toLowerCase().includes('call'));
                if (callItem?.onClick) callItem.onClick();
              }}
              className="p-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 rounded-2xl flex items-center gap-2.5 text-left text-white shadow-lg active:scale-95 transition-all"
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                <PhoneCall className="w-4 h-4 text-white" />
              </div>
              <div>
                <b className="text-xs font-black block leading-tight">Get Call Back</b>
                <span className="text-[9px] text-emerald-100">Free CA advice</span>
              </div>
            </button>

            <button
              onClick={() => {
                setIsOpen(false);
                const vaultItem = items.find(i => i.label?.toLowerCase().includes('client') || i.label?.toLowerCase().includes('vault'));
                if (vaultItem?.onClick) vaultItem.onClick();
              }}
              className="p-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-2xl flex items-center gap-2.5 text-left text-white shadow-lg active:scale-95 transition-all"
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="w-4 h-4 text-white" />
              </div>
              <div>
                <b className="text-xs font-black block leading-tight">Client Vault</b>
                <span className="text-[9px] text-blue-100">7.1% p.a. custody</span>
              </div>
            </button>
          </div>

          {/* Navigation Directory Grid (2-Column clean layout on mobile) */}
          <div className="space-y-4 my-auto">
            <div className="text-[10px] font-bold text-blue-300/80 uppercase tracking-wider px-1">
              Statutory Trust & Pages
            </div>

            <div className="grid grid-cols-2 gap-2">
              {items
                .filter(item => !item.label?.toLowerCase().includes('call') && !item.label?.toLowerCase().includes('client portal'))
                .map((item, index) => (
                  <button
                    key={index}
                    onClick={(e) => {
                      e.preventDefault();
                      setIsOpen(false);
                      if (item.onClick) item.onClick();
                    }}
                    className="group flex items-center justify-between p-2.5 rounded-xl bg-white/5 hover:bg-white/12 border border-white/5 hover:border-blue-400/30 text-left transition-all active:scale-95"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {displayItemNumbering && (
                        <span className="text-[10px] font-mono font-bold text-blue-400/70 flex-shrink-0">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                      )}
                      <span className="text-xs font-bold text-slate-100 group-hover:text-white truncate">
                        {item.label}
                      </span>
                    </div>
                    <ArrowRight className="w-3 h-3 text-white/30 group-hover:text-white transition-transform group-hover:translate-x-0.5 flex-shrink-0" />
                  </button>
                ))}
            </div>
          </div>

          {/* Social Links & Accreditation Footer */}
          <div className="pt-4 border-t border-white/10 mt-4 flex-shrink-0 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="text-[10px]">DICGC Protected • MCA Registered</span>
              <a
                href="https://wa.me/919876543210"
                target="_blank"
                rel="noreferrer"
                className="text-emerald-400 font-bold hover:underline inline-flex items-center gap-1 text-[11px]"
              >
                <span>WhatsApp CA</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>

            {displaySocials && socialItems.length > 0 && (
              <div className="flex items-center justify-center gap-5 pt-1">
                {socialItems.map((social, index) => (
                  <a
                    key={index}
                    href={social.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] text-white/50 hover:text-white font-mono uppercase tracking-widest transition-colors"
                  >
                    {social.label}
                  </a>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </>
  );
}
