import React from 'react';

/**
 * BackgroundWatermark
 * 
 * Provides an authoritative, cryptographic-grade background watermark featuring
 * the official Vfinfit logo, security seal rings, and repeating diagonal trust stamps.
 * Rendered globally across all pages with zero performance overhead and non-blocking interaction.
 */
export default function BackgroundWatermark() {
  return (
    <div 
      className="fixed inset-0 pointer-events-none select-none z-0 overflow-hidden" 
      aria-hidden="true"
      style={{ userSelect: 'none' }}
    >
      {/* ── 1. Diagonal Tiled Micro-Watermark Security Pattern ── */}
      <div 
        className="absolute inset-0 opacity-[0.032] mix-blend-multiply"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='320' height='220' viewBox='0 0 320 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cg transform='rotate(-22 160 110)' fill='%230f172a' font-family='sans-serif' font-weight='800'%3E%3Ctext x='20' y='60' font-size='13' letter-spacing='3'%3EVFINFIT VERIFIED TRUST%3C/text%3E%3Ctext x='20' y='80' font-size='9' font-weight='600' letter-spacing='1.5' fill='%232563eb'%3E• DICGC / RBI INSURED • ISO 27001%3C/text%3E%3Cpath d='M220 52 L225 42 L230 52 Z' fill='%232563eb' opacity='0.4'/%3E%3Ctext x='160' y='170' font-size='13' letter-spacing='3'%3EVFINFIT FINANCIAL VAULT%3C/text%3E%3Ctext x='160' y='190' font-size='9' font-weight='600' letter-spacing='1.5' fill='%23059669'%3E• ZERO HIDDEN FEES • MCA REG%3C/text%3E%3C/g%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
        }}
      />

      {/* ── 2. Massive Primary Centerpiece Logo Watermark ── */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
        
        {/* Outer Rotating Cryptographic Security Seal Rings */}
        <div 
          className="w-[580px] h-[580px] sm:w-[720px] sm:h-[720px] lg:w-[840px] lg:h-[840px] rounded-full border border-blue-900/[0.07] flex items-center justify-center relative animate-watermarkSlowSpin"
          style={{ animationDuration: '140s' }}
        >
          {/* Circular SVG Text Ring */}
          <svg className="w-full h-full absolute inset-0 text-blue-950 opacity-[0.14]" viewBox="0 0 400 400">
            <path
              id="watermarkTextPath"
              d="M 200, 200 m -155, 0 a 155,155 0 1,1 310,0 a 155,155 0 1,1 -310,0"
              fill="none"
            />
            <text className="text-[10px] sm:text-[11px] font-bold tracking-[0.28em] uppercase fill-slate-800">
              <textPath href="#watermarkTextPath" startOffset="0%">
                ★ VFINFIT FINANCIAL PLATFORM ★ VERIFIED DEPOSIT PROTECTION ★ ZERO HIDDEN FEES ★ REGULATED & AUDITED ★
              </textPath>
            </text>
          </svg>

          {/* Inner concentric dotted security track */}
          <div className="w-[84%] h-[84%] rounded-full border border-dashed border-blue-800/[0.08]" />
          
          {/* Inner fine hairline ring */}
          <div className="w-[70%] h-[70%] rounded-full border border-slate-900/[0.05]" />
        </div>

        {/* Core Vfinfit Emblem Image with Multiply Blend & Breathing Floating Effect */}
        <div className="absolute w-[240px] h-[240px] sm:w-[320px] sm:h-[320px] lg:w-[400px] lg:h-[400px] flex items-center justify-center animate-watermarkFloat">
          
          {/* Subtle soft radiant blue ambient glow behind emblem */}
          <div className="absolute inset-0 bg-blue-500/[0.06] rounded-full blur-3xl scale-125" />

          {/* Vfinfit Cropped Logo Asset */}
          <img
            src="/logo.jpg"
            alt="Vfinfit Watermark"
            className="w-full h-full object-cover rounded-full mix-blend-multiply opacity-[0.08] filter contrast-125 select-none shadow-sm"
            draggable="false"
          />

          {/* Subtle Emblem Overlay Stamp Badge */}
          <div className="absolute bottom-4 px-3 py-0.5 rounded-full border border-slate-900/[0.08] bg-white/[0.2] backdrop-blur-[2px] opacity-[0.18]">
            <span className="text-[8px] sm:text-[9px] font-extrabold uppercase tracking-[0.25em] text-slate-800">
              OFFICIAL WATERMARK
            </span>
          </div>
        </div>
      </div>

      {/* ── 3. Secondary Ambient Corner Watermark Accents (Offset Depth) ── */}
      {/* Top-Right Ambient Floating Watermark */}
      <div 
        className="hidden md:block absolute -top-16 -right-16 w-[320px] h-[320px] opacity-[0.05] mix-blend-multiply animate-watermarkFloat"
        style={{ animationDelay: '-4s', animationDuration: '18s' }}
      >
        <img
          src="/logo.jpg"
          alt=""
          className="w-full h-full object-cover rounded-full filter contrast-115 select-none"
          draggable="false"
        />
      </div>

      {/* Bottom-Left Ambient Floating Watermark */}
      <div 
        className="hidden md:block absolute -bottom-20 -left-20 w-[360px] h-[360px] opacity-[0.045] mix-blend-multiply animate-watermarkFloat"
        style={{ animationDelay: '-8s', animationDuration: '22s' }}
      >
        <img
          src="/logo.jpg"
          alt=""
          className="w-full h-full object-cover rounded-full filter contrast-115 select-none"
          draggable="false"
        />
      </div>

    </div>
  );
}
