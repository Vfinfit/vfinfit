import React, { useState } from 'react';
import { Shield, Check, ArrowRight, Building, Landmark, FileCheck } from 'lucide-react';
import BorderGlow from '../components/BorderGlow';
import LineSidebar from '../components/LineSidebar';

const sections = ['Overview', 'How It Works', 'Custodian Partners', 'Insurance Details', 'Bankruptcy Protection'];

const steps = [
  { num: '01', title: 'You Deposit Funds', desc: 'Your money enters a ring-fenced statutory trust account — completely separate from Vfinfit\'s corporate balance sheet.', icon: ArrowRight },
  { num: '02', title: 'Custodian Holds Funds', desc: 'Tier-1 bank custodian (JPMorgan Chase or Barclays PLC) holds your balance in a CASS 7 compliant client money account.', icon: Building },
  { num: '03', title: 'Government Insurance Applies', desc: 'FDIC pass-through insurance covers up to $250,000. FSCS covers up to £85,000. Per eligible depositor, not per account.', icon: Shield },
  { num: '04', title: 'Daily Reconciliation', desc: 'Automated daily reconciliation ensures statutory trust balances match all client accounts. Independent audit trail.', icon: FileCheck },
  { num: '05', title: 'Bankruptcy-Proof', desc: 'If Vfinfit fails, your funds are off-balance-sheet. An independent insolvency practitioner returns 100% of client balances.', icon: Landmark },
];

const custodians = [
  {
    name: 'JPMorgan Chase',
    type: 'USD Custodian',
    insurance: 'FDIC',
    coverage: '$250,000',
    totalAssets: '$3.9 Trillion',
    status: 'Active',
    badges: ['FDIC Member Since 1933', 'Tier-1 Capital Ratio: 15.2%', 'Global Systemically Important Bank'],
  },
  {
    name: 'Barclays PLC',
    type: 'GBP Custodian',
    insurance: 'FSCS',
    coverage: '£85,000',
    totalAssets: '£1.5 Trillion',
    status: 'Active',
    badges: ['FSCS Protected', 'FCA Authorized', 'PRA Regulated'],
  },
];

export default function DepositProtectionPage({ setActivePage, onOpenVerifier, onOpenOnboarding }) {
  const [activeStep, setActiveStep] = useState(0);
  const [activeSection, setActiveSection] = useState(0);

  return (
    <div className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-slate-900">
      <div className="flex gap-10">
        
        {/* LineSidebar */}
        <div className="hidden lg:block w-48 flex-shrink-0 sticky top-24 self-start">
          <LineSidebar
            items={sections}
            accentColor="#059669"
            textColor="#64748b"
            markerColor="#cbd5e1"
            showIndex
            showMarker
            proximityRadius={100}
            maxShift={30}
            falloff="smooth"
            itemGap={20}
            fontSize={0.9}
            smoothing={100}
            defaultActive={0}
            onItemClick={(index) => setActiveSection(index)}
          />
        </div>

        {/* Content */}
        <div className="flex-1 space-y-16">
          
          {/* Header */}
          <div className="space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-700">Trust Pillar #1</span>
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">Deposit Protection</h1>
            <p className="text-base text-slate-600 max-w-2xl leading-relaxed font-medium">
              Your funds are held in government-insured statutory trust accounts at Tier-1 banks. Zero corporate contagion. Fully bankruptcy-proof.
            </p>
          </div>

          {/* How It Works 9 — Step switcher (Light Mode) */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">How Your Money Is Protected</h2>

            {/* Step tabs with sliding indicator */}
            <div className="flex gap-1.5 bg-slate-100 p-1.5 rounded-2xl overflow-x-auto border border-slate-200">
              {steps.map((step, i) => (
                <button
                  key={i}
                  onClick={() => setActiveStep(i)}
                  className={`flex-1 min-w-0 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    i === activeStep
                      ? 'bg-white text-emerald-700 border border-emerald-300 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Step {step.num}
                </button>
              ))}
            </div>

            {/* Animated detail panel */}
            <BorderGlow
              colors={['#10b981', '#3b82f6']}
              borderRadius={24}
              glowRadius={25}
              edgeSensitivity={35}
            >
              <div className="p-8 space-y-4 animate-fadeIn" key={activeStep}>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                    {React.createElement(steps[activeStep].icon, { className: 'w-6 h-6 text-emerald-600' })}
                  </div>
                  <div>
                    <span className="text-xs font-mono text-slate-500 font-bold">STEP {steps[activeStep].num}</span>
                    <h3 className="text-xl font-bold text-slate-900">{steps[activeStep].title}</h3>
                  </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed font-medium">{steps[activeStep].desc}</p>
                <div className="flex items-center gap-2 text-xs text-emerald-700 font-bold">
                  <Check className="w-4 h-4" /> Independently audited quarterly by tier-1 auditors
                </div>
              </div>
            </BorderGlow>
          </div>

          {/* Custodian Cards (Light Mode) */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">Custodian Partners</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {custodians.map((c, i) => (
                <BorderGlow key={i} colors={i === 0 ? ['#3b82f6', '#10b981'] : ['#8b5cf6', '#3b82f6']} borderRadius={24} glowRadius={25}>
                  <div className="p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-xl font-bold text-slate-900">{c.name}</h3>
                        <span className="text-xs font-medium text-slate-500">{c.type}</span>
                      </div>
                      <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-mono font-bold rounded-lg">{c.status}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100">
                      <div>
                        <div className="text-[10px] text-slate-500 font-medium">{c.insurance}</div>
                        <div className="text-sm font-black text-slate-900">{c.coverage}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 font-medium">Total Assets</div>
                        <div className="text-sm font-black text-slate-900">{c.totalAssets}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 font-medium">Guarantee</div>
                        <div className="text-sm font-bold text-emerald-700">Government</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {c.badges.map((b, j) => (
                        <span key={j} className="text-[10px] font-semibold px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-lg text-slate-600">
                          {b}
                        </span>
                      ))}
                    </div>
                  </div>
                </BorderGlow>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
