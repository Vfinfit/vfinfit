import React from 'react';
import SpecularButton from '../components/SpecularButton';

export default function NotFoundPage({ setActivePage }) {
  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 relative overflow-hidden text-slate-900 bg-[#f8fafc]">
      
      {/* 404 3 — Blurred large numerals (Light Mode) */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
        <span
          className="text-[20rem] md:text-[30rem] font-black text-slate-200/50"
          style={{ filter: 'blur(10px)' }}
        >
          404
        </span>
      </div>

      {/* Compact CTA content */}
      <div className="relative z-10 text-center space-y-6 max-w-md bg-white border border-slate-200 p-8 rounded-3xl shadow-xl">
        <div className="flex justify-center">
          <img src="/logo.jpg" alt="Vfinfit" className="w-12 h-12 rounded-full object-cover border border-slate-300 shadow-sm" />
        </div>
        <div className="text-6xl font-black text-slate-900">404</div>
        <h1 className="text-2xl font-black text-slate-900">Page not found</h1>
        <p className="text-sm text-slate-600 leading-relaxed font-medium">
          This page doesn't exist or has been moved. Don't worry — your deposits are still FDIC/FSCS insured and fully protected.
        </p>

        <div className="flex items-center justify-center gap-3 pt-2">
          <SpecularButton
            size="md"
            radius={14}
            baseColor="#1d54f7"
            textColor="#ffffff"
            lineColor="#3b78ff"
            intensity={1}
            onClick={() => setActivePage('overview')}
          >
            Back to Trust Hub
          </SpecularButton>

          <button
            onClick={() => setActivePage('contact')}
            className="px-5 py-2.5 text-sm font-bold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl transition-all shadow-sm"
          >
            Contact Support
          </button>
        </div>
      </div>
    </div>
  );
}
