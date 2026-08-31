import React, { useState } from 'react';
import { PhoneCall, Bot, Sparkles } from 'lucide-react';

export default function FloatingTrustActions({ onOpenCallback, onOpenTrustBot, isTrustBotOpen }) {
  const [hovered, setHovered] = useState(null);

  if (isTrustBotOpen) return null;

  return (
    <aside aria-label="Quick Trust Tools" className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3.5 pointer-events-auto">
      
      {/* 1. Get a Call Back Circular Button (Top Circle) */}
      <div className="relative flex items-center gap-3">
        {/* Tooltip */}
        <div
          className={`transition-all duration-200 pointer-events-none px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-xl shadow-lg border border-slate-700 whitespace-nowrap flex items-center gap-1.5 ${
            hovered === 'callback' ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2'
          }`}
        >
          <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
          <span>Get a Call Back</span>
        </div>

        {/* Circular Action Button */}
        <button
          onClick={onOpenCallback}
          onMouseEnter={() => setHovered('callback')}
          onMouseLeave={() => setHovered(null)}
          aria-label="Get a Call Back"
          className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 border-3 border-white text-white shadow-xl shadow-emerald-600/30 hover:shadow-emerald-600/50 hover:scale-108 active:scale-95 transition-all duration-200 flex items-center justify-center group relative overflow-hidden cursor-pointer"
        >
          {/* Subtle pulse ring */}
          <span className="absolute inset-0 rounded-full bg-emerald-400/20 animate-ping" />
          
          <div className="relative z-10 flex flex-col items-center justify-center">
            <PhoneCall className="w-5 h-5 sm:w-6 sm:h-6 group-hover:scale-110 transition-transform duration-200 text-white" />
            <span className="text-[8px] font-black tracking-tight leading-none text-emerald-100 mt-0.5 uppercase">
              CALL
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

        {/* Circular Action Button — Matching Vfinfit Navy Blue AI Gradient Button */}
        <button
          onClick={onOpenTrustBot}
          onMouseEnter={() => setHovered('trustbot')}
          onMouseLeave={() => setHovered(null)}
          aria-label="Ask TrustBot AI Compliance Assistant"
          className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#1852cf] to-[#082168] border-3 border-white shadow-xl shadow-blue-600/40 hover:shadow-blue-600/60 hover:scale-108 active:scale-95 transition-all duration-200 flex items-center justify-center group relative overflow-hidden cursor-pointer"
        >
          {/* Online active dot indicator */}
          <span className="absolute top-1 right-1 w-3 h-3 bg-emerald-400 border-2 border-white rounded-full z-20 animate-pulse" />

          {/* Glowing AI Bot Icon */}
          <Bot className="w-6 h-6 sm:w-7 sm:h-7 text-white group-hover:scale-110 transition-transform duration-200" />
        </button>
      </div>

    </aside>
  );
}
