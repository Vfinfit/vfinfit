import React from 'react';
import { Home, LayoutGrid, FileText, User } from 'lucide-react';

export default function MobileBottomNav({
  activePage,
  setActivePage,
  onOpenCallback,
  onOpenVault,
  onOpenClientLogin,
  onOpenTrustBot
}) {
  const isHome = activePage === 'overview' || !activePage;
  const isServices = activePage === 'products' || activePage === 'fees';
  const isDocs = activePage === 'download' || activePage === 'licensing';
  const isProfile = activePage === 'auth' || activePage === 'otp';

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-2 py-1.5 flex items-center justify-around safe-bottom">
      
      {/* Home */}
      <button
        onClick={() => {
          setActivePage('overview');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className={`flex-1 flex flex-col items-center justify-center py-1 gap-1 transition-all cursor-pointer ${
          isHome ? 'text-[#1852cf] font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <Home className={`w-5 h-5 ${isHome ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
        <span className="text-[10px] font-medium tracking-tight">Home</span>
      </button>

      {/* Services */}
      <button
        onClick={() => {
          setActivePage('products');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className={`flex-1 flex flex-col items-center justify-center py-1 gap-1 transition-all cursor-pointer ${
          isServices ? 'text-[#1852cf] font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <LayoutGrid className={`w-5 h-5 ${isServices ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
        <span className="text-[10px] font-medium tracking-tight">Services</span>
      </button>

      {/* Center Trust Agent Button with Cropped Vfinfit Logo */}
      <div className="flex-1 flex justify-center -translate-y-3">
        <button
          onClick={onOpenTrustBot || onOpenCallback}
          title="Trust Agent AI Assistant"
          aria-label="Trust Agent AI Assistant"
          className="w-13 h-13 rounded-full bg-white flex items-center justify-center shadow-xl shadow-blue-600/35 border-[3px] border-white active:scale-95 transition-all cursor-pointer relative overflow-hidden group"
        >
          {/* Active online pulse dot */}
          <span className="absolute top-0.5 right-0.5 w-3 h-3 bg-emerald-400 border-2 border-white rounded-full z-20 animate-pulse" />

          {/* Cropped Vfinfit logo filling the button */}
          <img
            src="/logo.jpg"
            alt="Trust Agent"
            className="w-full h-full object-cover rounded-full group-hover:scale-110 transition-transform duration-200"
          />
        </button>
      </div>

      {/* Documents */}
      <button
        onClick={() => {
          setActivePage('download');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className={`flex-1 flex flex-col items-center justify-center py-1 gap-1 transition-all cursor-pointer ${
          isDocs ? 'text-[#1852cf] font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <FileText className={`w-5 h-5 ${isDocs ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
        <span className="text-[10px] font-medium tracking-tight">Documents</span>
      </button>

      {/* Vault / Profile */}
      <button
        onClick={onOpenVault || onOpenClientLogin}
        className={`flex-1 flex flex-col items-center justify-center py-1 gap-1 transition-all cursor-pointer ${
          isProfile ? 'text-[#1852cf] font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <User className={`w-5 h-5 ${isProfile ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
        <span className="text-[10px] font-medium tracking-tight">Vault</span>
      </button>

    </nav>
  );
}
