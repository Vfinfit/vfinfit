import React, { useState } from 'react';
import { ShieldCheck, Bot, Sparkles, CheckCircle } from 'lucide-react';

export default function FloatingTrustActions({ onOpenVerifier, onOpenTrustBot, isTrustBotOpen }) {
  const [hovered, setHovered] = useState(null);

  if (isTrustBotOpen) return null;

  return (
    <aside aria-label="Quick Trust Tools" className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3.5 pointer-events-auto">
      
      {/* 1. Verify Circular Button (Top Circle) */}
      <div className="relative flex items-center gap-3">
        {/* Tooltip */}
        <div
          className={`transition-all duration-200 pointer-events-none px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-xl shadow-lg border border-slate-700 whitespace-nowrap flex items-center gap-1.5 ${
            hovered === 'verify' ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2'
          }`}
        >
          <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
          <span>Verify License & Solvency</span>
        </div>

        {/* Circular Action Button */}
        <button
          onClick={onOpenVerifier}
          onMouseEnter={() => setHovered('verify')}
          onMouseLeave={() => setHovered(null)}
          aria-label="Verify License & Solvency"
          className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-white border-2 border-emerald-500/80 text-emerald-600 hover:text-emerald-700 shadow-xl shadow-emerald-600/20 hover:shadow-emerald-600/35 hover:scale-108 active:scale-95 transition-all duration-200 flex items-center justify-center group relative overflow-hidden"
        >
          {/* Subtle pulse ring */}
          <span className="absolute inset-0 rounded-full bg-emerald-400/15 animate-ping" />
          
          <div className="relative z-10 flex flex-col items-center justify-center">
            <ShieldCheck className="w-6 h-6 sm:w-7 sm:h-7 group-hover:scale-110 transition-transform duration-200" />
            <span className="text-[9px] font-black tracking-tight leading-none text-emerald-700 mt-0.5">
              VERIFY
            </span>
          </div>
        </button>
      </div>

      {/* 2. TrustBot AI Circular Button (Bottom Circle) */}
      <div className="relative flex items-center gap-3">
        {/* Tooltip */}
        <div
          className={`transition-all duration-200 pointer-events-none px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-xl shadow-lg border border-slate-700 whitespace-nowrap flex items-center gap-1.5 ${
            hovered === 'trustbot' ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span>Ask TrustBot AI</span>
        </div>

        {/* Circular Action Button */}
        <button
          onClick={onOpenTrustBot}
          onMouseEnter={() => setHovered('trustbot')}
          onMouseLeave={() => setHovered(null)}
          aria-label="Ask TrustBot AI Compliance Assistant"
          className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-white border-2 border-blue-600 shadow-xl shadow-blue-600/30 hover:shadow-blue-600/45 hover:scale-108 active:scale-95 transition-all duration-200 flex items-center justify-center group relative overflow-hidden p-1 cursor-pointer"
        >
          {/* Online active dot indicator */}
          <span className="absolute top-1.5 right-1.5 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full z-20 animate-pulse" />

          <div className="relative z-10 flex flex-col items-center justify-center w-full h-full">
            <img
              src="/logo.jpg"
              alt="Vfinfit AI Bot"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover group-hover:scale-110 transition-transform duration-200"
            />
            <span className="text-[8px] font-black tracking-tight leading-none text-blue-700 mt-0.5">
              AI BOT
            </span>
          </div>
        </button>
      </div>

    </aside>
  );
}
