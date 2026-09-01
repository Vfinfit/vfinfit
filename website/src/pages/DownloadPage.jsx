import React, { useState } from 'react';
import { Download, Smartphone, QrCode, Shield, Star, CheckCircle2, ShieldCheck, Zap, FileText, Bot, ArrowRight, Lock, Bell } from 'lucide-react';
import SpecularButton from '../components/SpecularButton';
import VfinfitPhones from '../components/VfinfitPhones';

const mobileFeatures = [
  {
    icon: Zap,
    title: "Instant 60s Tax & ITR Filing",
    desc: "AI-assisted e-filing directly integrated with CBDT APIs with automated notice defense included."
  },
  {
    icon: ShieldCheck,
    title: "Pass-Through Insured Vaults",
    desc: "Deposit protection up to ₹50 Lakh under DICGC framework with quarterly Merkle root cryptographic audits."
  },
  {
    icon: Bot,
    title: "FinBot AI Tax Consultant",
    desc: "24/7 real-time deduction scanner finding tax credits and optimizing TDS returns automatically."
  },
  {
    icon: Lock,
    title: "Zero-Knowledge Document Vault",
    desc: "AES-256 encrypted storage for Form 16, 26AS, GST ledgers, and PAN/Aadhaar biometric authentication."
  }
];

const mobileScreens = [
  { id: 'home', label: 'Home Vault', tag: 'Live 7.1% p.a.' },
  { id: 'services', label: 'Services & ITR', tag: 'AY 2026-27' },
  { id: 'consult', label: 'FinBot AI', tag: 'Online' },
  { id: 'vault', label: 'Documents', tag: 'AES-256' },
  { id: 'security', label: 'DICGC Custody', tag: 'Audited' },
];

export default function DownloadPage({ onOpenOnboarding }) {
  const [activeScreen, setActiveScreen] = useState('home');

  return (
    <div className="py-16 pb-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-slate-900 bg-transparent">
      
      {/* ─── Hero Section ─── */}
      <div className="text-center space-y-8 relative">
        <div className="relative z-10 space-y-6 max-w-3xl mx-auto">
          
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/90 border border-slate-200 rounded-full text-xs text-blue-700 font-bold shadow-sm backdrop-blur-md">
            <Smartphone className="w-4 h-4" /> Official Vfinfit Mobile Platform
          </div>

          <h1 className="text-4xl sm:text-6xl font-black text-slate-900 tracking-tight leading-tight">
            Your insured vault, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600">
              right in your pocket
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-xl mx-auto leading-relaxed font-medium">
            File taxes, manage GST returns, monitor your 7.1% p.a. treasury yield, and verify statutory deposit protection — all from the Vfinfit mobile app with biometric security.
          </p>

          {/* Store badges */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            {/* Apple App Store Button - Official Apple Inc. Logo */}
            <a
              href="https://apps.apple.com"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3.5 px-6 py-3 bg-black text-white rounded-2xl border border-slate-800 font-bold hover:bg-slate-900 transition-all shadow-xl hover:scale-105 active:scale-95 h-14 sm:h-16 min-w-[210px] justify-center"
            >
              {/* Official Apple Company Vector Logo */}
              <svg className="w-7 h-7 sm:w-8 sm:h-8 fill-current text-white flex-shrink-0" viewBox="0 0 384 512">
                <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
              </svg>
              <div className="text-left leading-tight">
                <div className="text-[10px] text-slate-300 uppercase tracking-widest font-sans font-medium">Download on the</div>
                <div className="text-base sm:text-lg font-bold tracking-tight text-white font-sans">App Store</div>
              </div>
            </a>

            {/* Google Play Store Badge */}
            <a
              href="/vfinfit-release.apk"
              download
              className="flex items-center gap-3.5 px-6 py-3 bg-black text-white rounded-2xl border border-slate-800 font-bold hover:bg-slate-900 transition-all shadow-xl hover:scale-105 active:scale-95 h-14 sm:h-16 min-w-[210px] justify-center"
            >
              <svg className="w-8 h-8 flex-shrink-0" viewBox="0 0 24 24" fill="none">
                <path d="M3.6 1.8L13.8 12L3.6 22.2C3.2 21.8 3 21.2 3 20.4V3.6C3 2.8 3.2 2.2 3.6 1.8Z" fill="#00E676"/>
                <path d="M17.2 8.6L13.8 12L3.6 1.8C4.1 1.4 4.8 1.4 5.5 1.8L17.2 8.6Z" fill="#00B0FF"/>
                <path d="M17.2 15.4L5.5 22.2C4.8 22.6 4.1 22.6 3.6 22.2L13.8 12L17.2 15.4Z" fill="#FF3D00"/>
                <path d="M21.5 11.1L17.2 8.6L13.8 12L17.2 15.4L21.5 12.9C22.2 12.5 22.2 11.5 21.5 11.1Z" fill="#FFC400"/>
              </svg>
              <div className="text-left">
                <div className="text-[10px] text-slate-300 uppercase tracking-widest font-mono leading-none">GET IT ON</div>
                <div className="text-base sm:text-lg font-black leading-tight tracking-tight font-['Outfit']">Google Play</div>
              </div>
            </a>
          </div>

        </div>

        {/* ─── 3D Floating Mobile Phone Showcase ─── */}
        <div className="py-6 overflow-visible">
          <VfinfitPhones />
        </div>

        {/* ─── Interactive Mobile App Tabs & Feature Cards ─── */}
        <div className="pt-12 max-w-5xl mx-auto space-y-12">
          
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600">Mobile Architecture</span>
            <h2 className="text-3xl font-black text-slate-900">What's Inside the Vfinfit Mobile App</h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">Engineered with bank-grade security and instant biometric access</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            {mobileFeatures.map((f, i) => (
              <div key={i} className="p-6 rounded-3xl bg-white/90 border border-slate-200/80 shadow-md backdrop-blur-md space-y-3 hover:shadow-lg transition-shadow">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 leading-tight">{f.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">{f.desc}</p>
              </div>
            ))}
          </div>

          {/* Trust Guarantee banner */}
          <div className="p-8 rounded-3xl bg-gradient-to-r from-slate-950 via-blue-950 to-indigo-950 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
            <div className="text-left space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400">
                <ShieldCheck className="w-4 h-4" /> 100% Security & Privacy Guarantee
              </div>
              <h3 className="text-xl font-bold">Ready to take control of your financial trust?</h3>
              <p className="text-xs text-slate-300">Available globally on iOS 16+ and Android 11+. Zero hidden fees guaranteed.</p>
            </div>

            <button
              onClick={() => onOpenOnboarding ? onOpenOnboarding('Mobile Quick Access') : null}
              className="px-6 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-2xl font-bold text-sm transition-all shadow-md flex-shrink-0"
            >
              Get Mobile Access
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
