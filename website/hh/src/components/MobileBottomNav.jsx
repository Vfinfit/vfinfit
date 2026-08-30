import React from 'react';
import { Home, LayoutGrid, Plus, FileText, User } from 'lucide-react';

export default function MobileBottomNav({ activePage, setActivePage, onOpenCallback, onOpenClientLogin }) {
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

      {/* Center Plus Floating Action Button */}
      <div className="flex-1 flex justify-center -translate-y-3">
        <button
          onClick={onOpenCallback}
          title="Request a Call Back"
          className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#1852cf] to-[#082168] text-white flex items-center justify-center shadow-lg shadow-blue-600/35 border-[3px] border-white active:scale-95 transition-all cursor-pointer"
        >
          <Plus className="w-6 h-6 stroke-[3]" />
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

      {/* Profile */}
      <button
        onClick={onOpenClientLogin}
        className={`flex-1 flex flex-col items-center justify-center py-1 gap-1 transition-all cursor-pointer ${
          isProfile ? 'text-[#1852cf] font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <User className={`w-5 h-5 ${isProfile ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
        <span className="text-[10px] font-medium tracking-tight">Profile</span>
      </button>

    </nav>
  );
}
