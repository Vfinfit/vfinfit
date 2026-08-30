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
            <button className="flex items-center gap-3 px-6 py-3.5 bg-slate-950 text-white rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all shadow-md hover:scale-105">
              <span className="text-2xl">🍎</span>
              <div className="text-left">
                <div className="text-[9px] text-slate-400 leading-none">Download on the</div>
                <div className="text-sm font-bold leading-tight">App Store</div>
              </div>
            </button>

            <button className="flex items-center gap-3 px-6 py-3.5 bg-slate-950 text-white rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all shadow-md hover:scale-105">
              <span className="text-2xl">▶</span>
              <div className="text-left">
                <div className="text-[9px] text-slate-400 leading-none">Get it on</div>
                <div className="text-sm font-bold leading-tight">Google Play</div>
              </div>
            </button>

            <button
              onClick={() => onOpenOnboarding ? onOpenOnboarding('Mobile App Access') : null}
              className="flex items-center gap-2 px-6 py-3.5 bg-white/90 hover:bg-white text-slate-900 border border-slate-300 rounded-2xl font-bold text-sm transition-all shadow-sm backdrop-blur-md"
            >
              <Zap className="w-4 h-4 text-blue-600" />
              <span>Instant Web App</span>
            </button>
          </div>

          {/* Scan-to-install chip */}
          <div className="inline-flex items-center gap-3 px-5 py-3 bg-white/95 border border-slate-200 rounded-2xl mt-4 shadow-sm backdrop-blur-md">
            <div className="w-10 h-10 bg-slate-950 rounded-xl flex items-center justify-center text-white">
              <QrCode className="w-6 h-6" />
            </div>
            <div className="text-left">
              <div className="text-xs font-bold text-slate-900">Scan to install directly</div>
              <div className="text-[10px] text-slate-500 font-medium">Point your camera at this QR code for instant APK/TestFlight</div>
            </div>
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
