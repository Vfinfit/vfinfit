import React, { useState, useEffect } from 'react';
import { PhoneCall, ShieldCheck, ChevronRight, X } from 'lucide-react';

export default function StaggeredMenu({
  position = 'right',
  items = [],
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
        className="fixed z-[10000] flex flex-col items-center justify-center w-11 h-11 rounded-2xl bg-white/95 text-[#071747] shadow-lg border border-slate-200 backdrop-blur-md cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95"
        style={{
          [position === 'right' ? 'right' : 'left']: '1rem',
          top: '0.85rem',
        }}
        aria-label={isOpen ? 'Close directory' : 'Open directory'}
      >
        <span
          className="block w-5 h-[2px] rounded-full transition-all duration-300 origin-center bg-[#071747]"
          style={{
            transform: isOpen ? 'rotate(45deg) translateY(4px)' : 'none',
          }}
        />
        <span
          className="block w-5 h-[2px] rounded-full transition-all duration-300 my-1 bg-[#071747]"
          style={{
            opacity: isOpen ? 0 : 1,
            transform: isOpen ? 'translateX(6px)' : 'none',
          }}
        />
        <span
          className="block w-5 h-[2px] rounded-full transition-all duration-300 origin-center bg-[#071747]"
          style={{
            transform: isOpen ? 'rotate(-45deg) translateY(-4px)' : 'none',
          }}
        />
      </button>

      {/* Full-screen Clean Translucent White Mobile Directory */}
      <div
        className={`fixed inset-0 z-[9999] transition-all duration-300 bg-white/96 backdrop-blur-2xl text-slate-900 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="w-full h-full max-w-lg mx-auto flex flex-col justify-between p-5 sm:p-7 pt-16 pb-8 overflow-y-auto hide-scrollbar">
          
          {/* Top Bar: Logo on Left, Simple "Directory" in Middle, Close Button on Right */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4 flex-shrink-0">
            
            {/* Logo on Left */}
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-200 shadow-sm flex-shrink-0">
                <img src={logoUrl} alt="Vfinfit" className="w-full h-full object-cover" />
              </div>
              <span className="text-sm font-black text-[#071747] tracking-tight font-['Outfit'] hidden sm:inline-block">
                Vfinfit
              </span>
            </div>

            {/* Simple "Directory" in Middle (Navy Blue) */}
            <h2 className="text-base sm:text-lg font-black text-[#071747] font-['Outfit'] tracking-wider uppercase">
              Directory
            </h2>

            {/* Close Button on Right */}
            <button
              onClick={() => setIsOpen(false)}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#071747] flex items-center justify-center transition-colors shadow-sm cursor-pointer"
              aria-label="Close directory"
            >
              <X className="w-5 h-5 text-[#071747]" />
            </button>
          </div>

          {/* Quick CTA Action Tiles (Clean White with Navy & Emerald Accents) */}
          <div className="grid grid-cols-2 gap-3 mb-5 flex-shrink-0">
            <button
              onClick={() => {
                setIsOpen(false);
                const callItem = items.find(i => i.label?.toLowerCase().includes('call'));
                if (callItem?.onClick) callItem.onClick();
              }}
              className="p-3.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-2xl flex items-center gap-3 text-left shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <PhoneCall className="w-4 h-4" />
              </div>
              <div>
                <b className="text-xs font-black text-[#071747] block leading-tight">Get Call Back</b>
                <span className="text-[10px] text-emerald-700 font-semibold">Free CA advice</span>
              </div>
            </button>

            <button
              onClick={() => {
                setIsOpen(false);
                const vaultItem = items.find(i => i.label?.toLowerCase().includes('client') || i.label?.toLowerCase().includes('vault'));
                if (vaultItem?.onClick) vaultItem.onClick();
              }}
              className="p-3.5 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 rounded-2xl flex items-center gap-3 text-left shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-[#071747] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <b className="text-xs font-black text-[#071747] block leading-tight">Client Vault</b>
                <span className="text-[10px] text-blue-700 font-semibold">7.1% p.a. custody</span>
              </div>
            </button>
          </div>

          {/* Navigation Directory Grid (Clean Navy Blue text without numbers) */}
          <div className="space-y-2.5 my-auto">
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
                    className="group flex items-center justify-between p-3.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-blue-300 text-left transition-all active:scale-95 shadow-sm cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-bold text-[#071747] group-hover:text-blue-600 truncate">
                      {item.label}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-transform group-hover:translate-x-1 flex-shrink-0" />
                  </button>
                ))}
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
