import React, { useState, useEffect } from 'react';
import { PhoneCall, ShieldCheck, ArrowRight, ExternalLink, X } from 'lucide-react';

export default function StaggeredMenu({
  position = 'right',
  items = [],
  socialItems = [],
  displaySocials = true,
  displayItemNumbering = true,
  logoUrl = '/logo.jpg',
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

  return (
    <>
      {/* Fixed Menu Toggle Button */}
      <button
        onClick={toggleMenu}
        className="fixed z-[10000] flex flex-col items-center justify-center w-11 h-11 rounded-2xl bg-[#071747] text-white shadow-xl border-2 border-blue-500/40 cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95"
        style={{
          [position === 'right' ? 'right' : 'left']: '1rem',
          top: '0.85rem',
        }}
        aria-label={isOpen ? 'Close navigation directory' : 'Open navigation directory'}
      >
        <span
          className="block w-5 h-[2px] rounded-full transition-all duration-300 origin-center bg-white"
          style={{
            transform: isOpen ? 'rotate(45deg) translateY(4px)' : 'none',
          }}
        />
        <span
          className="block w-5 h-[2px] rounded-full transition-all duration-300 my-1 bg-blue-400"
          style={{
            opacity: isOpen ? 0 : 1,
            transform: isOpen ? 'translateX(6px)' : 'none',
          }}
        />
        <span
          className="block w-5 h-[2px] rounded-full transition-all duration-300 origin-center bg-white"
          style={{
            transform: isOpen ? 'rotate(-45deg) translateY(-4px)' : 'none',
          }}
        />
      </button>

      {/* Full-screen Modern Mobile Directory Menu with Solid Vfinfit Brand Colors */}
      <div
        className={`fixed inset-0 z-[9999] transition-all duration-300 bg-[#05112e] text-white ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        style={{
          background: 'linear-gradient(180deg, #05112e 0%, #071747 50%, #030a1e 100%)',
        }}
      >
        <div className="w-full h-full max-w-lg mx-auto flex flex-col justify-between p-5 sm:p-7 pt-16 pb-8 overflow-y-auto hide-scrollbar">
          
          {/* Top Brand Header */}
          <div className="flex items-center justify-between border-b border-blue-900/60 pb-4 mb-4 flex-shrink-0 bg-[#0a1e56]/50 p-3 rounded-2xl border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-blue-400 shadow-md flex-shrink-0 bg-white">
                <img src={logoUrl} alt="Vfinfit" className="w-full h-full object-cover" />
              </div>
              <div>
                <span className="text-base font-black text-white tracking-tight font-['Outfit'] block leading-none">
                  VFINFIT
                </span>
                <span className="text-[9px] font-bold text-sky-400 uppercase tracking-widest block mt-0.5">
                  TAX CONSULTANT & FIDUCIARY
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="w-9 h-9 rounded-xl bg-blue-900/80 hover:bg-blue-800 border border-blue-600/40 text-white flex items-center justify-center transition-colors shadow-md cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Quick CTA Action Tiles in Vfinfit Emerald & Royal Blue */}
          <div className="grid grid-cols-2 gap-3 mb-5 flex-shrink-0">
            <button
              onClick={() => {
                setIsOpen(false);
                const callItem = items.find(i => i.label?.toLowerCase().includes('call'));
                if (callItem?.onClick) callItem.onClick();
              }}
              className="p-3.5 bg-gradient-to-br from-emerald-600 to-emerald-800 hover:from-emerald-500 hover:to-emerald-700 border border-emerald-400/40 rounded-2xl flex items-center gap-3 text-left text-white shadow-xl shadow-emerald-950/40 active:scale-95 transition-all cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center flex-shrink-0">
                <PhoneCall className="w-4 h-4 text-white" />
              </div>
              <div>
                <b className="text-xs font-black text-white block leading-tight">Get Call Back</b>
                <span className="text-[9px] text-emerald-200 font-semibold">Free CA advice</span>
              </div>
            </button>

            <button
              onClick={() => {
                setIsOpen(false);
                const vaultItem = items.find(i => i.label?.toLowerCase().includes('client') || i.label?.toLowerCase().includes('vault'));
                if (vaultItem?.onClick) vaultItem.onClick();
              }}
              className="p-3.5 bg-gradient-to-br from-blue-600 to-indigo-800 hover:from-blue-500 hover:to-indigo-700 border border-blue-400/40 rounded-2xl flex items-center gap-3 text-left text-white shadow-xl shadow-blue-950/40 active:scale-95 transition-all cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="w-4 h-4 text-white" />
              </div>
              <div>
                <b className="text-xs font-black text-white block leading-tight">Client Vault</b>
                <span className="text-[9px] text-blue-200 font-semibold">7.1% p.a. custody</span>
              </div>
            </button>
          </div>

          {/* Navigation Directory Grid with High Contrast Solid Navy Tiles */}
          <div className="space-y-3 my-auto">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-black text-sky-400 uppercase tracking-wider">
                Directory & Trust Architecture
              </span>
              <span className="text-[9px] font-bold text-slate-400 uppercase">
                13 Sections
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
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
                    className="group flex items-center justify-between p-3 rounded-2xl bg-[#091a48] hover:bg-[#122e7a] border-2 border-blue-900/60 hover:border-sky-400 text-left transition-all active:scale-95 shadow-md cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {displayItemNumbering && (
                        <span className="text-[11px] font-mono font-black text-sky-400 flex-shrink-0">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                      )}
                      <span className="text-xs font-black text-white group-hover:text-sky-200 truncate">
                        {item.label}
                      </span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-blue-400 group-hover:text-white transition-transform group-hover:translate-x-1 flex-shrink-0" />
                  </button>
                ))}
            </div>
          </div>

          {/* Footer with High-Contrast Accreditation & WhatsApp */}
          <div className="pt-4 border-t border-blue-900/60 mt-4 flex-shrink-0 space-y-3 bg-[#06143c]/80 p-3.5 rounded-2xl border border-blue-950">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[10px] font-bold text-slate-300">
                DICGC Insured • MCA Registered
              </span>
              <a
                href="https://wa.me/919876543210"
                target="_blank"
                rel="noreferrer"
                className="text-emerald-400 font-black hover:text-emerald-300 inline-flex items-center gap-1.5 text-xs bg-emerald-950/80 px-2.5 py-1 rounded-lg border border-emerald-700/50"
              >
                <span>WhatsApp CA</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {displaySocials && socialItems.length > 0 && (
              <div className="flex items-center justify-center gap-6 pt-1 border-t border-blue-900/40">
                {socialItems.map((social, index) => (
                  <a
                    key={index}
                    href={social.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] text-slate-400 hover:text-white font-mono uppercase tracking-widest transition-colors font-bold"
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
