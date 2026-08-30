import React, { useState, useEffect } from 'react';
import { Shield, Lock, FileCheck, Banknote, AlertTriangle, ChevronRight, TrendingUp, Users, Sparkles, Award, Star, ArrowRight, Clock, CheckCircle2, Megaphone, Bell, Check, Search, FileText, Building2, PhoneCall, Bot } from 'lucide-react';
import AccordionGallery from '../components/AccordionGallery';
import CardSwap, { Card } from '../components/CardSwap';
import SpecularButton from '../components/SpecularButton';
import BorderGlow from '../components/BorderGlow';
import PricingSection5 from '../components/PricingSection5';
import ServicesTimeline from '../components/ServicesTimeline';
import VfinfitPhones from '../components/VfinfitPhones';
import FloatingReel from '../components/FloatingReel';

const trustPillars = [
  {
    image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6e?w=900&h=1200&fit=crop',
    label: 'Deposit Protection',
    link: '#',
  },
  {
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&h=1200&fit=crop',
    label: 'Regulatory Licensing',
    link: '#',
  },
  {
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=900&h=1200&fit=crop',
    label: 'Fee Transparency',
    link: '#',
  },
  {
    image: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=900&h=1200&fit=crop',
    label: 'Enterprise Security',
    link: '#',
  },
  {
    image: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=900&h=1200&fit=crop',
    label: 'Risk Disclosures',
    link: '#',
  },
];

const features = [
  {
    icon: Shield,
    title: 'Statutory Deposit Vaults',
    desc: 'Multi-custodian bank architecture ensuring your funds are segregated, bankruptcy-remote, and insured up to ₹50 Lakh / $250,000.',
    color: 'emerald',
    badge: '100% Insolvency Immune',
  },
  {
    icon: FileCheck,
    title: 'Live Verifiable Licensing',
    desc: 'Direct API integrations with regulatory registers. Verify fiduciary status, active licenses, and compliance standing in real time.',
    color: 'blue',
    badge: 'Live Regulator Sync',
  },
  {
    icon: Banknote,
    title: 'Zero Hidden Spread Fees',
    desc: 'Fixed-tier pricing with zero undisclosed markups, zero FX loading, and full fee transparency before every transaction.',
    color: 'amber',
    badge: '100% Fee Audited',
  },
  {
    icon: AlertTriangle,
    title: 'Real-Time Risk Disclosure',
    desc: 'Automated portfolio risk scoring, counterparty exposure breakdown, and instant alerts on regulatory changes.',
    color: 'purple',
    badge: 'Automated Risk Feed',
  },
];

const govtUpdates = [
  { tag: 'CBDT Tax Alert', text: 'AY 2026-27 E-Filing Active: New Tax Regime Section 87A rebate applicable up to ₹7,00,000 taxable income with notice defense included.' },
  { tag: 'GSTN Mandate', text: 'Automated GSTR-2B Input Tax Credit (ITC) reconciliation enforced for all active GSTINs to prevent mismatch notices.' },
  { tag: 'MCA Compliance', text: 'Section 43B(h) MSME 45-day payment tracking rule active for FY 2025-26 annual financial statement filings.' },
  { tag: 'Statutory Custody', text: 'Pass-through FDIC ($250k) & FSCS (£85k) insurance verified across JPMorgan Chase and Barclays statutory accounts.' },
  { tag: 'TDS Refund Drive', text: 'Automated 26AS/AIS excess TDS detection claiming refunds with average turnaround under 14 days.' },
  { tag: 'Proof of Reserves', text: 'Quarterly cryptographic Merkle Root verified 100.2% collateralized by independent auditor.' },
];

const testimonials = [
  { name: 'Dr. Rajesh Mehta', role: 'Chief Medical Officer', text: 'Vfinfit completely eliminated the anxiety around my statutory tax filings. The direct live verification of custody gave me unmatched peace of mind.', rating: 5 },
  { name: 'Sameer Varma', role: 'SaaS Founder & CEO', text: 'Moving our company treasury to Vfinfit’s bankruptcy-remote vaults earned us 5.2% APY with guaranteed FDIC backing. Flawless transparency.', rating: 5 },
  { name: 'Ananya K.', role: 'Freelance Consultant', text: 'FinBot AI caught three deduction opportunities my previous CA missed. The SOC 2 audit report gave me confidence with my client data.', rating: 5 },
];

const marqueeItems = ['FDIC Insured', 'Zero Hidden Fees', 'SOC 2 Type II', 'ISO 27001', 'CASS 7 Trust', 'Real-Time Verification', '5.2% APY Vault', 'FCA Authorized', 'Proof of Reserves'];

export default function OverviewPage({ setActivePage, onOpenVerifier, onOpenTrustBot, onOpenOnboarding, onOpenCallback, onOpenClientLogin }) {
  const [activeFeature, setActiveFeature] = useState(0);

  // Auto-cycle features
  useEffect(() => {
    const t = setInterval(() => {
      setActiveFeature(prev => (prev + 1) % features.length);
    }, 6000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="space-y-0 text-slate-900 bg-transparent">

      {/* ─── Hero Section (Split 2-Column: 3D Phones & Floating Reel on Left, Trust Hub on Right) ─── */}
      <section className="relative min-h-[85vh] flex items-center justify-center overflow-hidden pt-6 pb-12 bg-transparent">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Column: 3D Floating Mobile Phone Showcase */}
            <div className="lg:col-span-6 flex justify-center items-center order-2 lg:order-1 relative overflow-visible">
              <VfinfitPhones />
            </div>

            {/* Right Column: Hero Content & Value Proposition */}
            <div className="lg:col-span-6 text-left space-y-6 order-1 lg:order-2">
              
              {/* Top trust badge with cropped logo */}
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 bg-white/90 border border-slate-200/80 shadow-sm rounded-full text-xs font-bold text-slate-700 backdrop-blur-md">
                <img src="/logo.jpg" alt="Vfinfit" className="w-5 h-5 rounded-full object-cover border border-slate-300" />
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                FDIC/FSCS Insured • SOC 2 Audited • Zero Hidden Fees
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.1]">
                Trust-
                <span className="font-notoSerif font-bold italic" style={{ fontFamily: '"Noto Serif", Georgia, serif' }}>Engineered</span>
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600">
                  Financial <span className="font-notoSerif font-bold italic" style={{ fontFamily: '"Noto Serif", Georgia, serif' }}>Platform</span>
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-medium">
                Vfinfit builds financial trust through verifiable infrastructure — deposit protection, regulatory licensing, fee transparency, and proactive risk disclosure. Every claim, independently auditable.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <SpecularButton
                  size="lg"
                  radius={16}
                  baseColor="#0f172a"
                  textColor="#ffffff"
                  lineColor="#38bdf8"
                  intensity={1}
                  shineSize={10}
                  shineFade={40}
                  thickness={1}
                  speed={0.35}
                  onClick={() => onOpenClientLogin ? onOpenClientLogin() : (onOpenOnboarding ? onOpenOnboarding() : setActivePage('products'))}
                >
                  Open Insured Vault
                  <ChevronRight className="w-4 h-4" />
                </SpecularButton>

                <button
                  onClick={() => onOpenCallback ? onOpenCallback() : null}
                  className="px-5 py-3.5 text-base font-bold text-slate-800 hover:text-slate-950 bg-white/95 hover:bg-white border border-slate-300 hover:border-emerald-500 rounded-[16px] transition-all shadow-sm backdrop-blur-sm flex items-center gap-2 cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4 text-emerald-600" />
                  Get a Call Back
                </button>

                <button
                  onClick={() => setActivePage('trust-center')}
                  className="px-5 py-3.5 text-base font-bold text-slate-700 hover:text-slate-950 bg-white/80 hover:bg-white border border-slate-300 rounded-[16px] transition-all shadow-sm backdrop-blur-sm cursor-pointer"
                >
                  Verify Our Claims
                </button>
              </div>

              {/* Trust metrics */}
              <div className="flex flex-wrap items-center gap-6 pt-4 text-xs text-slate-600 font-semibold border-t border-slate-200/60">
                <div className="flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-emerald-600" /> $250K FDIC Coverage
                </div>
                <div className="flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-blue-600" /> SOC 2 Type II Audited
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-indigo-600" /> 185K+ Accounts Secured
                </div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* ─── MOVING BAR: LATEST GOVERNMENT & REGULATORY UPDATES ─── */}
      <section className="bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 text-white border-y border-slate-800 shadow-md relative overflow-hidden py-3">
        <div className="flex items-center">
          {/* Static Title Tag on Left */}
          <div className="flex-shrink-0 z-20 bg-blue-600 text-white px-4 py-1.5 rounded-r-xl font-bold text-xs flex items-center gap-2 shadow-md ml-0 sm:ml-4">
            <Megaphone className="w-3.5 h-3.5 animate-bounce" />
            <span className="uppercase tracking-wider">GOVT & TAX UPDATES</span>
          </div>

          {/* Continuous Running Marquee */}
          <div className="overflow-hidden flex-1 relative">
            <div className="flex gap-8 animate-marquee whitespace-nowrap items-center">
              {[...govtUpdates, ...govtUpdates].map((upd, i) => (
                <div key={i} className="inline-flex items-center gap-2.5 text-xs text-slate-200">
                  <span className="px-2 py-0.5 rounded-md bg-white/15 text-emerald-300 font-bold border border-white/10">
                    {upd.tag}
                  </span>
                  <span className="font-medium text-slate-100">{upd.text}</span>
                  <span className="text-blue-400 font-bold mx-2">•</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── AccordionGallery — Trust Pillars ─── */}
      <section className="py-20 bg-transparent border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600">Five Pillars of Trust</span>
            <h2 className="text-3xl font-black text-slate-900">What Makes Vfinfit Different</h2>
            <p className="text-sm text-slate-500 max-w-lg mx-auto">Hover over each pillar to explore our foundational trust architecture</p>
          </div>
          <div className="h-[500px]">
            <AccordionGallery
              items={trustPillars}
              defaultIndex={2}
              expandRatio={0.52}
              trigger="hover"
            />
          </div>
        </div>
      </section>

      {/* ─── ACETERNITY TIMELINE: COMPREHENSIVE SERVICES LIST (MIDDLE SECTION) ─── */}
      <section className="py-10 bg-transparent border-b border-slate-200/60">
        <ServicesTimeline
          onOpenOnboarding={onOpenOnboarding}
          setActivePage={setActivePage}
        />
      </section>

      {/* ─── PRICING SECTION 5 (MONTHLY/YEARLY TIERED PLANS) ─── */}
      <section className="py-12 bg-transparent border-b border-slate-200/60">
        <PricingSection5
          onOpenOnboarding={onOpenOnboarding}
          setActivePage={setActivePage}
        />
      </section>

      {/* ─── Features 13 — Interactive accordion feature list ─── */}
      <section className="py-20 bg-transparent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            
            {/* Left: accordion list */}
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-widest text-blue-600">Trust Architecture</span>
              <h2 className="text-3xl font-black text-slate-900 mb-6">Built on Verifiable Infrastructure</h2>

              <div className="space-y-2.5">
                {features.map((f, i) => {
                  const isActive = i === activeFeature;
                  return (
                    <button
                      key={i}
                      onClick={() => setActiveFeature(i)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all duration-300 ${
                        isActive
                          ? 'bg-white/95 border-blue-500/50 shadow-md ring-1 ring-blue-500/20 backdrop-blur-md'
                          : 'bg-white/70 border-slate-200/80 hover:bg-white hover:border-slate-300 backdrop-blur-sm'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-xl ${isActive ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'} transition-colors`}>
                          <f.icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className={`text-sm font-bold ${isActive ? 'text-slate-900' : 'text-slate-700'} transition-colors`}>
                              {f.title}
                            </h3>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'} transition-colors`}>
                              {f.tag}
                            </span>
                          </div>
                          {isActive && (
                            <p className="text-xs text-slate-600 mt-2 leading-relaxed animate-fadeIn font-medium">
                              {f.desc}
                            </p>
                          )}
                        </div>
                        <ChevronRight className={`w-4 h-4 transition-all ${isActive ? 'text-blue-600 rotate-90' : 'text-slate-400'}`} />
                      </div>

                      {/* Progress bar */}
                      {isActive && (
                        <div className="mt-3 h-1 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full animate-featureProgress" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: animated preview panel with BorderGlow */}
            <div className="flex items-center justify-center">
              <BorderGlow
                edgeSensitivity={30}
                glowColor="59 130 246"
                backgroundColor="#ffffff"
                borderRadius={28}
                glowRadius={40}
                glowIntensity={0.9}
                coneSpread={25}
                animated={false}
                colors={['#3b82f6', '#10b981', '#6366f1']}
                className="w-full"
              >
                <div className="p-8 min-h-[340px] flex flex-col justify-center bg-white/95 backdrop-blur-md rounded-[28px]">
                  <div className="space-y-4 animate-fadeIn" key={activeFeature}>
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-blue-50 border border-blue-200">
                      {React.createElement(features[activeFeature].icon, {
                        className: 'w-7 h-7 text-blue-600'
                      })}
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900">{features[activeFeature].title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed font-medium">{features[activeFeature].desc}</p>
                    <button
                      onClick={() => {
                        const pages = ['deposit-protection', 'licensing', 'fees', 'security', 'risk-disclosures'];
                        setActivePage(pages[activeFeature]);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors mt-2"
                    >
                      Explore details <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </BorderGlow>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Social Proof 15 — Testimonials with CardSwap (Light Mode) ─── */}
      <section className="py-20 bg-transparent border-y border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <span className="text-xs font-bold uppercase tracking-widest text-amber-600">Social Proof</span>
              <h2 className="text-3xl md:text-4xl font-black text-slate-900">185,000+ Accounts<br />Trust Vfinfit</h2>
              <p className="text-sm text-slate-600 leading-relaxed font-medium">
                Real users verify our claims daily through the Regulatory Verifier, Proof of Reserves, and fee transparency calculator.
              </p>
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 text-amber-500 fill-amber-500" />
                ))}
                <span className="text-sm text-slate-900 font-bold ml-2">4.9</span>
                <span className="text-xs text-slate-500 ml-1 font-medium">from 12,400+ reviews</span>
              </div>
            </div>

            <div className="h-[360px]">
              <CardSwap cardDistance={50} verticalDistance={60} delay={5000} pauseOnHover={false}>
                {testimonials.map((t, i) => (
                  <Card key={i}>
                    <div className="space-y-3">
                      <div className="flex items-center gap-1">
                        {[...Array(t.rating)].map((_, j) => (
                          <Star key={j} className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        ))}
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed italic font-medium">"{t.text}"</p>
                      <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                          {t.name.charAt(0)}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">{t.name}</div>
                          <div className="text-[10px] text-slate-500 font-medium">{t.role}</div>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </CardSwap>
            </div>
          </div>
        </div>
      </section>

      {/* ─── CTA 14 — Light Split CTA with marquee ─── */}
      <section className="py-16 bg-transparent border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Animated marquee */}
          <div className="overflow-hidden mb-10">
            <div className="flex gap-4 animate-marquee whitespace-nowrap">
              {[...marqueeItems, ...marqueeItems].map((item, i) => (
                <span key={i} className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/90 border border-slate-200 rounded-full text-xs font-semibold text-slate-700 shadow-sm backdrop-blur-sm">
                  <Sparkles className="w-3 h-3 text-blue-600" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-6">
              <h2 className="text-3xl md:text-4xl font-black text-slate-900 leading-tight">
                Ready to experience <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-emerald-600">
                  trust you can verify?
                </span>
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-md font-medium">
                Open your FDIC-insured vault in under 5 minutes. Every claim on this page is independently auditable through our Trust Center.
              </p>
              <div className="flex items-center gap-3">
                <SpecularButton
                  size="lg"
                  radius={14}
                  baseColor="#059669"
                  textColor="#ffffff"
                  lineColor="#34d399"
                  intensity={1}
                  onClick={() => onOpenOnboarding ? onOpenOnboarding() : setActivePage('auth')}
                >
                  Open Insured Vault
                  <ArrowRight className="w-4 h-4" />
                </SpecularButton>
                <button
                  onClick={() => setActivePage('fees')}
                  className="text-sm text-slate-700 hover:text-slate-950 font-bold underline underline-offset-4 transition-colors"
                >
                  See fee schedule →
                </button>
              </div>
            </div>

            {/* Preview card with cropped logo */}
            <div>
              <BorderGlow colors={['#10b981', '#3b82f6', '#8b5cf6']} borderRadius={24} glowRadius={30}>
                <div className="p-6 space-y-4 bg-white/95 backdrop-blur-md rounded-[24px]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img src="/logo.jpg" alt="Vfinfit" className="w-6 h-6 rounded-full object-cover border border-slate-300" />
                      <span className="text-xs font-bold text-slate-600 font-cursive">VAULT PREVIEW</span>
                    </div>
                    <span className="text-[10px] px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold font-cursive">LIVE</span>
                  </div>
                  <div className="text-3xl font-black text-slate-900 font-cursive">₹4,82,350.00</div>
                  <div className="flex items-center gap-2 text-xs">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-700 font-bold font-cursive">+5.2% APY</span>
                    <span className="text-slate-500 font-medium">• Sovereign bond-backed</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100">
                    <div>
                      <div className="text-[10px] text-slate-500 font-medium">Insurance</div>
                      <div className="text-xs text-emerald-700 font-bold font-cursive">FDIC ✓</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 font-medium">Hidden Fees</div>
                      <div className="text-xs text-emerald-700 font-bold font-cursive">₹0.00 ✓</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 font-medium">Custody</div>
                      <div className="text-xs text-blue-700 font-bold font-cursive">JPMorgan</div>
                    </div>
                  </div>
                </div>
              </BorderGlow>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
