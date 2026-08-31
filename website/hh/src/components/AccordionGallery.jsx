import React, { useState } from 'react';
import { ShieldCheck, Scale, Eye, Lock, AlertTriangle, CheckCircle2, ChevronRight, ArrowRight, Building, Award, Shield } from 'lucide-react';

export default function AccordionGallery({
  defaultIndex = 0,
  expandRatio = 0.65,
  trigger = 'click',
  className = '',
  setActivePage,
}) {
  const [activeIndex, setActiveIndex] = useState(defaultIndex);

  const pillars = [
    {
      id: 'deposit-protection',
      number: '01',
      label: 'Deposit Protection',
      tagline: 'Your Deposits. Fully Protected.',
      icon: ShieldCheck,
      color: 'blue',
      pageId: 'deposit-protection',
    },
    {
      id: 'licensing',
      number: '02',
      label: 'Regulatory Licensing',
      tagline: '5+ Countries Covered',
      icon: Scale,
      color: 'emerald',
      pageId: 'licensing',
    },
    {
      id: 'fees',
      number: '03',
      label: 'Fee Transparency',
      tagline: 'Zero Hidden Fees',
      icon: Eye,
      color: 'amber',
      pageId: 'fees',
    },
    {
      id: 'security',
      number: '04',
      label: 'Enterprise Security',
      tagline: 'SOC 2 & ISO 27001',
      icon: Lock,
      color: 'indigo',
      pageId: 'security',
    },
    {
      id: 'risk-disclosures',
      number: '05',
      label: 'Risk Disclosures',
      tagline: 'Informed Decisions',
      icon: AlertTriangle,
      color: 'rose',
      pageId: 'risk-disclosures',
    },
  ];

  const totalItems = pillars.length;
  const collapsedRatio = (1 - expandRatio) / (totalItems - 1);

  return (
    <div className={`flex w-full h-full gap-3 ${className}`}>
      {pillars.map((pillar, index) => {
        const isActive = index === activeIndex;
        const widthPercent = isActive
          ? expandRatio * 100
          : collapsedRatio * 100;
        const Icon = pillar.icon;

        return (
          <div
            key={pillar.id}
            onClick={() => setActiveIndex(index)}
            onMouseEnter={trigger === 'hover' ? () => setActiveIndex(index) : undefined}
            className={`relative overflow-hidden rounded-3xl transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] border select-none cursor-pointer flex flex-col justify-between ${
              isActive
                ? 'bg-slate-900 border-blue-500/40 shadow-2xl shadow-blue-950/40 text-white'
                : 'bg-gradient-to-b from-slate-900/90 to-slate-950/95 border-slate-800 hover:border-slate-700 text-slate-300 hover:scale-[1.01]'
            }`}
            style={{
              width: `${widthPercent}%`,
              minWidth: 0,
            }}
          >
            {/* ================= EXPANDED VIEW ================= */}
            {isActive ? (
              <div className="p-6 md:p-8 flex flex-col justify-between h-full space-y-4 animate-fadeIn overflow-y-auto hide-scrollbar">
                
                {/* Top Header Strip */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black text-sm shadow-md">
                      V
                    </div>
                    <div>
                      <span className="text-xs font-black text-white tracking-tight uppercase block leading-none">VFINFIT</span>
                      <span className="text-[8px] font-bold text-blue-400 tracking-widest uppercase">TAX CONSULTANT</span>
                    </div>
                  </div>

                  <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-blue-950/80 border border-blue-800/60 rounded-full text-[10px] text-blue-300 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                    <span>{pillar.tagline}</span>
                  </div>
                </div>

                {/* Pillar Specific Content */}
                {pillar.id === 'deposit-protection' && (
                  <div className="space-y-4 my-auto">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                        Deposit Protection. <br />
                        <span className="text-blue-400">Your Money is Safe. Always.</span>
                      </h2>
                      <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
                        At VFINFIT, client funds are protected through world-class pass-through insurance and statutory trust architecture. Your deposits are 100% secure, segregated and never used for operational activities.
                      </p>
                    </div>

                    {/* How your money is protected 4-step */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">1</span>
                        <div>
                          <b className="text-[10px] text-white block">You Deposit</b>
                          <span className="text-[8px] text-slate-400">Into smart vault</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">2</span>
                        <div>
                          <b className="text-[10px] text-white block">Pass-Through</b>
                          <span className="text-[8px] text-slate-400">FDIC/FSCS insured</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">3</span>
                        <div>
                          <b className="text-[10px] text-white block">Held in Trust</b>
                          <span className="text-[8px] text-slate-400">Regulated banks</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">4</span>
                        <div>
                          <b className="text-[10px] text-white block">You're Protected</b>
                          <span className="text-[8px] text-slate-400">100% Segregated</span>
                        </div>
                      </div>
                    </div>

                    {/* Custody Partners & FDIC cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3 bg-blue-950/40 border border-blue-800/40 rounded-xl space-y-1">
                        <span className="text-[9px] font-bold text-blue-400 uppercase">FDIC Insurance (USA)</span>
                        <b className="text-base font-extrabold text-white block">$250,000</b>
                        <span className="text-[9px] text-slate-400">Per depositor coverage</span>
                      </div>
                      <div className="p-3 bg-blue-950/40 border border-blue-800/40 rounded-xl space-y-1">
                        <span className="text-[9px] font-bold text-blue-400 uppercase">FSCS Protection (UK)</span>
                        <b className="text-base font-extrabold text-white block">£85,000</b>
                        <span className="text-[9px] text-slate-400">Per depositor coverage</span>
                      </div>
                      <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
                        <span className="text-[9px] font-bold text-slate-400 uppercase">Tier-1 Custody</span>
                        <b className="text-xs font-bold text-white block">JPMorgan & Barclays</b>
                        <span className="text-[9px] text-emerald-400 font-semibold">100% Segregated</span>
                      </div>
                    </div>
                  </div>
                )}

                {pillar.id === 'licensing' && (
                  <div className="space-y-4 my-auto">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                        Licensed. Regulated. <br />
                        <span className="text-emerald-400">Always Verifiable.</span>
                      </h2>
                      <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
                        Operating under strict statutory oversight across India, the United Kingdom, and international authorities.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl">
                        <b className="text-[11px] font-bold text-white block">FCA (UK)</b>
                        <span className="text-[9px] text-slate-400 font-mono">FRN: 987654</span>
                        <span className="text-[8px] px-1.5 py-0.2 bg-emerald-500/20 text-emerald-400 font-bold rounded mt-1 inline-block">Active</span>
                      </div>
                      <div className="p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl">
                        <b className="text-[11px] font-bold text-white block">MCA (India)</b>
                        <span className="text-[9px] text-slate-400 font-mono">LLP: AAK-1234</span>
                        <span className="text-[8px] px-1.5 py-0.2 bg-emerald-500/20 text-emerald-400 font-bold rounded mt-1 inline-block">Active</span>
                      </div>
                      <div className="p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl">
                        <b className="text-[11px] font-bold text-white block">CBDT (India)</b>
                        <span className="text-[9px] text-slate-400 font-mono">PAN: AALVY1234F</span>
                        <span className="text-[8px] px-1.5 py-0.2 bg-emerald-500/20 text-emerald-400 font-bold rounded mt-1 inline-block">Registered</span>
                      </div>
                      <div className="p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl">
                        <b className="text-[11px] font-bold text-white block">GSTN (India)</b>
                        <span className="text-[9px] text-slate-400 font-mono">27AAAALVY1234F1Z5</span>
                        <span className="text-[8px] px-1.5 py-0.2 bg-emerald-500/20 text-emerald-400 font-bold rounded mt-1 inline-block">Active</span>
                      </div>
                    </div>
                  </div>
                )}

                {pillar.id === 'fees' && (
                  <div className="space-y-4 my-auto">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                        Zero Hidden Fees. <br />
                        <span className="text-amber-400">100% Transparent.</span>
                      </h2>
                      <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
                        Calculate exact fees in real time. We follow the principle that clients pay only what is legally and professionally disclosed.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-2xl grid grid-cols-4 gap-2 text-center text-xs">
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block">Statutory</span>
                        <b className="text-white font-bold">₹200</b>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block">Professional</span>
                        <b className="text-white font-bold">₹499</b>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block">GST 18%</span>
                        <b className="text-white font-bold">₹125</b>
                      </div>
                      <div className="bg-amber-500/20 rounded-xl p-1 border border-amber-500/40">
                        <span className="text-[9px] text-amber-300 font-bold uppercase block">Total</span>
                        <b className="text-amber-300 font-black">₹824</b>
                      </div>
                    </div>
                  </div>
                )}

                {pillar.id === 'security' && (
                  <div className="space-y-4 my-auto">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                        Security You Can Prove. <br />
                        <span className="text-indigo-400">Trust You Can Verify.</span>
                      </h2>
                      <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
                        SOC 2 Type II Certified, ISO 27001 Compliant, and AES-256 GCM encryption at rest and in transit.
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
                        <b className="text-xs font-bold text-white block">SOC 2 Type II</b>
                        <span className="text-[9px] text-emerald-400 font-semibold">Audited 2026</span>
                      </div>
                      <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
                        <b className="text-xs font-bold text-white block">ISO 27001</b>
                        <span className="text-[9px] text-emerald-400 font-semibold">Certified</span>
                      </div>
                      <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
                        <b className="text-xs font-bold text-white block">FIPS 140-2</b>
                        <span className="text-[9px] text-emerald-400 font-semibold">Level 3 HSM</span>
                      </div>
                    </div>
                  </div>
                )}

                {pillar.id === 'risk-disclosures' && (
                  <div className="space-y-4 my-auto">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                        Important Risk Disclosures. <br />
                        <span className="text-rose-400">Informed Decisions.</span>
                      </h2>
                      <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
                        We prioritize statutory compliance and investor education. Capital at risk policies and tax amendment rules are fully disclosed.
                      </p>
                    </div>

                    <div className="p-3 bg-rose-950/30 border border-rose-800/40 rounded-2xl text-xs space-y-1 text-slate-300">
                      <p>• Transparent suitability evaluation before advisory authorization.</p>
                      <p>• Tax laws and deduction clauses subject to statutory amendment.</p>
                    </div>
                  </div>
                )}

                {/* Bottom Footer Explore Bar */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-800 flex-shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-white font-['Outfit']">{pillar.label}</span>
                  </div>
                  
                  <button
                    onClick={() => setActivePage ? setActivePage(pillar.pageId) : null}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-md transition-all hover:scale-105"
                  >
                    <span>Explore {pillar.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

              </div>
            ) : (
              /* ================= COLLAPSED VIEW ================= */
              <div className="p-4 flex flex-col items-center justify-between h-full text-center">
                {/* Index Number */}
                <span className="text-xs font-mono font-bold text-slate-500">
                  {pillar.number}
                </span>

                {/* Vertical Center Icon */}
                <div className="w-10 h-10 rounded-2xl bg-slate-800/60 border border-slate-700 flex items-center justify-center text-slate-300 group-hover:text-blue-400 group-hover:scale-110 transition-all">
                  <Icon className="w-5 h-5" />
                </div>

                {/* Vertical Label Text */}
                <div className="py-4">
                  <span className="text-xs font-extrabold text-slate-300 tracking-wide writing-vertical rotate-180 block group-hover:text-white transition-colors">
                    {pillar.label}
                  </span>
                </div>

                {/* Bottom Dot */}
                <div className="w-1.5 h-1.5 rounded-full bg-slate-600 group-hover:bg-blue-400 transition-colors" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
