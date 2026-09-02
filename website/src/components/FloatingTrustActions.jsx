import React, { useState } from 'react';
import { PhoneCall, Bot, Sparkles } from 'lucide-react';

export default function FloatingTrustActions({ onOpenCallback, onOpenTrustBot, isTrustBotOpen }) {
  const [hovered, setHovered] = useState(null);

  if (isTrustBotOpen) return null;

  return (
    <aside aria-label="Quick Trust Tools" className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 flex flex-col items-end gap-3.5 pointer-events-auto">
      
      {/* 1. Direct WhatsApp Conversation Button (Top Floating Circle) */}
      <div className="relative flex items-center gap-3">
        {/* Tooltip */}
        <div
          className={`transition-all duration-200 pointer-events-none px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-xl shadow-lg border border-slate-700 whitespace-nowrap flex items-center gap-1.5 ${
            hovered === 'whatsapp' ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-[#25D366] animate-pulse" />
          <span>Chat on WhatsApp</span>
        </div>

        {/* Circular Action Button — WhatsApp Direct Chat */}
        <a
          href="https://wa.me/919155790632?text=Hello%20Vfinfit%20Team%2C%20I%20would%20like%20to%20connect%20regarding%20tax%20and%20compliance%20services."
          target="_blank"
          rel="noopener noreferrer"
          onMouseEnter={() => setHovered('whatsapp')}
          onMouseLeave={() => setHovered(null)}
          aria-label="Direct WhatsApp Chat with Vfinfit"
          className="w-13 h-13 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#25D366] to-[#128C7E] border-3 border-white text-white shadow-2xl shadow-emerald-600/40 hover:shadow-emerald-600/60 hover:scale-108 active:scale-95 transition-all duration-200 flex items-center justify-center group relative cursor-pointer"
        >
          {/* Subtle pulse ring */}
          <span className="absolute inset-0 rounded-full bg-[#25D366]/30 animate-ping" />
          
          {/* Official WhatsApp Vector Logo */}
          <svg
            className="w-6 h-6 sm:w-8 sm:h-8 fill-white relative z-10 group-hover:scale-110 transition-transform duration-200"
            viewBox="0 0 24 24"
          >
            <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm0 18.04c-1.49 0-2.95-.4-4.22-1.15l-.3-.18-3.13.82.83-3.05-.2-.31a8.03 8.03 0 0 1-1.23-4.27c0-4.44 3.61-8.05 8.05-8.05 2.15 0 4.17.84 5.69 2.36 1.52 1.52 2.36 3.54 2.36 5.69 0 4.44-3.61 8.04-8.05 8.04zm4.41-6.03c-.24-.12-1.43-.71-1.65-.79-.22-.08-.38-.12-.55.12-.16.24-.63.79-.77.95-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.95-1.21-.72-.64-1.21-1.44-1.35-1.68-.14-.24-.01-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.55-1.32-.75-1.81-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.42.06-.64.3-.22.24-.85.83-.85 2.02 0 1.19.87 2.34.99 2.5.12.16 1.71 2.61 4.14 3.66.58.25 1.03.4 1.38.51.58.18 1.11.16 1.53.1.47-.07 1.43-.59 1.63-1.15.2-.57.2-1.05.14-1.15-.06-.1-.22-.16-.46-.28z"/>
          </svg>
        </a>
      </div>

      {/* 2. TrustBot AI Circular Button (Bottom Circle - Desktop Only, Hidden on Mobile) */}
      <div className="relative hidden md:flex items-center gap-3">
        {/* Tooltip */}
        <div
          className={`transition-all duration-200 pointer-events-none px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-xl shadow-lg border border-slate-700 whitespace-nowrap flex items-center gap-1.5 ${
            hovered === 'trustbot' ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span>Ask TrustBot AI</span>
        </div>

        {/* Circular Action Button — Featuring Cropped Vfinfit Emblem */}
        <button
          onClick={onOpenTrustBot}
          onMouseEnter={() => setHovered('trustbot')}
          onMouseLeave={() => setHovered(null)}
          aria-label="Ask TrustBot AI Compliance Assistant"
          className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white border-3 border-white shadow-2xl shadow-blue-600/40 hover:shadow-blue-600/60 hover:scale-108 active:scale-95 transition-all duration-200 flex items-center justify-center group relative overflow-hidden cursor-pointer"
        >
          {/* Online active dot indicator */}
          <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-emerald-400 border-2 border-white rounded-full z-20 animate-pulse" />

          {/* Cropped Vfinfit Emblem */}
          <img
            src="/logo.jpg"
            alt="TrustBot AI / Vfinfit"
            className="w-full h-full object-cover rounded-full group-hover:scale-110 transition-transform duration-200"
          />
        </button>
      </div>

    </aside>
  );
}
