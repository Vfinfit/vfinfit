import React, { useState } from 'react';
import { 
  Shield, Check, ArrowRight, Building, Landmark, FileCheck, 
  Lock, AlertCircle, HelpCircle, CheckCircle2, ChevronRight,
  Sparkles, Award, Scale, DollarSign, FileText
} from 'lucide-react';
import BorderGlow from '../components/BorderGlow';
import LineSidebar from '../components/LineSidebar';
import SpecularButton from '../components/SpecularButton';

const sections = [
  'Overview', 
  'How It Works', 
  'Custodian Partners', 
  'Insurance Details', 
  'Bankruptcy Protection'
];

const steps = [
  { 
    num: '01', 
    title: 'You Deposit Funds', 
    desc: 'Your money enters a ring-fenced statutory trust account — completely separate from Vfinfit\'s corporate balance sheet.', 
    icon: ArrowRight,
    detail: 'Funds are transferred via automated clearing house (ACH / NEFT / RTGS / Faster Payments) directly into segregated accounts.'
  },
  { 
    num: '02', 
    title: 'Custodian Holds Funds', 
    desc: 'Tier-1 bank custodian (JPMorgan Chase or Barclays PLC) holds your balance in a CASS 7 compliant client money account.', 
    icon: Building,
    detail: 'Vfinfit maintains zero operational access to your principal balances; only authorized custodial actions apply.'
  },
  { 
    num: '03', 
    title: 'Government Insurance Applies', 
    desc: 'FDIC pass-through insurance covers up to $250,000. FSCS covers up to £85,000. Per eligible depositor, not per account.', 
    icon: Shield,
    detail: 'Pass-through structure ensures government insurance flows directly through to the individual account holder.'
  },
  { 
    num: '04', 
    title: 'Daily Reconciliation', 
    desc: 'Automated daily reconciliation ensures statutory trust balances match all client accounts. Independent audit trail.', 
    icon: FileCheck,
    detail: 'Daily cryptographic ledger reconciliation published quarterly with third-party auditor attestation.'
  },
  { 
    num: '05', 
    title: 'Bankruptcy-Proof', 
    desc: 'If Vfinfit fails, your funds are off-balance-sheet. An independent insolvency practitioner returns 100% of client balances.', 
    icon: Landmark,
    detail: 'Ring-fenced legal structure protects client assets from general creditors, corporate litigation, or insolvency claims.'
  },
];

const custodians = [
  {
    name: 'JPMorgan Chase',
    type: 'USD Custodian & Statutory Trustee',
    insurance: 'FDIC Pass-Through',
    coverage: '$250,000',
    totalAssets: '$3.9 Trillion',
    status: 'Active & Verified',
    regId: 'FDIC Certificate #628',
    badges: ['FDIC Member Since 1933', 'Tier-1 Capital Ratio: 15.2%', 'Global Systemically Important Bank', 'CASS 7 Mirroring'],
    desc: 'Primary custodian for USD-denominated cash vaults and sovereign treasury allocations. Funds are held in dedicated trust omnibus accounts with individual sub-ledger tracking.'
  },
  {
    name: 'Barclays PLC',
    type: 'GBP & Multi-Currency Custodian',
    insurance: 'FSCS Pass-Through',
    coverage: '£85,000',
    totalAssets: '£1.5 Trillion',
    status: 'Active & Verified',
    regId: 'FCA Reg #122702',
    badges: ['FSCS Protected', 'FCA Authorized', 'PRA Regulated', 'Statutory Client Money Account'],
    desc: 'Authorized custodian for GBP and cross-border treasury settlements. Governed by UK Financial Conduct Authority client asset sourcebook rules.'
  },
];

const insuranceDetails = [
  {
    scheme: 'FDIC (Federal Deposit Insurance Corporation)',
    jurisdiction: 'United States (USD)',
    maxCoverage: '$250,000 per depositor',
    legalBasis: '12 U.S.C. § 1821(a)',
    mechanism: 'Pass-Through Deposit Insurance',
    backedBy: 'Full Faith & Credit of the United States Government',
    features: [
      'Automatic coverage upon account funding',
      'Covers principal + accrued yield up to statutory limit',
      'Joint accounts receive up to $500,000 combined coverage',
      'No deductible or registration fees charged to depositor'
    ]
  },
  {
    scheme: 'FSCS (Financial Services Compensation Scheme)',
    jurisdiction: 'United Kingdom (GBP / Multi-Currency)',
    maxCoverage: '£85,000 per eligible person',
    legalBasis: 'FSMA 2000 Section 213',
    mechanism: 'Statutory Trust Client Money Protection',
    backedBy: 'UK HM Treasury & Financial Services Act',
    features: [
      'Applies to authorized UK banking custodian partner',
      '7-day standard claim settlement target under FSCS rules',
      'Ring-fenced from corporate operating liabilities',
      'Quarterly independent regulatory attestation'
    ]
  }
];

const bankruptcyPillars = [
  {
    title: 'Legal Ring-Fencing',
    desc: 'All user deposits reside in legally segregated statutory trust accounts. Under trust law, assets held in trust cannot be seized by general corporate creditors.',
    icon: Lock
  },
  {
    title: 'Off-Balance-Sheet Accounting',
    desc: 'Your balances do not appear on Vfinfit\'s corporate balance sheet. They are tracked purely on a client fiduciary ledger with zero corporate leverage.',
    icon: Scale
  },
  {
    title: 'Insolvency Practitioner Mandate',
    desc: 'In the hypothetical event of platform insolvency, a court-appointed administrator is legally bound to return trust assets directly to depositors.',
    icon: Landmark
  },
  {
    title: 'Zero Re-Hypothecation',
    desc: 'Vfinfit does not lend, stake, or re-hypothecate your cash deposits. 100% of reserves remain in tier-1 custody or sovereign government securities.',
    icon: Shield
  }
];

export default function DepositProtectionPage({ setActivePage, onOpenVerifier, onOpenOnboarding }) {
  const [activeStep, setActiveStep] = useState(0);
  const [activeSection, setActiveSection] = useState(0);

  const handleSectionClick = (index) => {
    setActiveSection(index);
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  return (
    <div className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-slate-900">
      <div className="flex flex-col lg:flex-row gap-10">
        
        {/* Left Interactive LineSidebar */}
        <div className="hidden lg:block w-52 flex-shrink-0 sticky top-24 self-start">
          <div className="p-4 bg-white/70 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-800 px-1">
              Navigation
            </div>
            <LineSidebar
              items={sections}
              activeIndex={activeSection}
              accentColor="#059669"
              textColor="#64748b"
              markerColor="#cbd5e1"
              showIndex
              showMarker
              proximityRadius={120}
              maxShift={25}
              falloff="smooth"
              itemGap={14}
              fontSize={0.88}
              smoothing={120}
              onItemClick={handleSectionClick}
            />
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <button
                onClick={() => onOpenVerifier ? onOpenVerifier() : null}
                className="w-full text-center py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl transition-colors border border-emerald-200 flex items-center justify-center gap-1.5"
              >
                <Shield className="w-3.5 h-3.5 text-emerald-600" />
                Verify Custody
              </button>
            </div>
          </div>
        </div>

        {/* Main Dynamic Content Area */}
        <div className="flex-1 space-y-12">
          
          {/* Header */}
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 border border-emerald-200 rounded-full text-xs font-bold text-emerald-800">
              <Shield className="w-3.5 h-3.5 text-emerald-600" />
              <span>Trust Pillar #1 • Statutory Ring-Fencing</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">Deposit Protection</h1>
            <p className="text-base text-slate-600 max-w-2xl leading-relaxed font-medium">
              Your funds are held in government-insured statutory trust accounts at Tier-1 banks. Zero corporate contagion. Fully bankruptcy-proof.
            </p>
          </div>

          {/* Quick Mobile / Responsive Horizontal Section Tabs */}
          <div className="flex gap-1.5 bg-slate-100/90 p-1.5 rounded-2xl overflow-x-auto border border-slate-200 shadow-inner">
            {sections.map((sec, i) => (
              <button
                key={i}
                onClick={() => handleSectionClick(i)}
                className={`flex-1 min-w-[130px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap text-center ${
                  i === activeSection
                    ? 'bg-white text-emerald-800 border border-emerald-300 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <span className="font-mono text-[10px] opacity-60 mr-1.5">0{i + 1}</span>
                {sec}
              </button>
            ))}
          </div>

          {/* ════════════════ SECTION 0: OVERVIEW ════════════════ */}
          {(activeSection === 0) && (
            <div className="space-y-10 animate-fadeIn">
              
              {/* Trust Metrics Overview Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="p-6 bg-gradient-to-br from-emerald-50/90 to-white border border-emerald-200 rounded-2xl shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">FDIC Coverage</span>
                    <Shield className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div className="text-3xl font-black text-slate-900 font-mono">$250,000</div>
                  <p className="text-xs text-slate-600 font-medium">Per eligible depositor via JPMorgan Chase statutory trust.</p>
                </div>

                <div className="p-6 bg-gradient-to-br from-blue-50/90 to-white border border-blue-200 rounded-2xl shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-800">FSCS Protection</span>
                    <Building className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="text-3xl font-black text-slate-900 font-mono">£85,000</div>
                  <p className="text-xs text-slate-600 font-medium">Statutory client money protection via Barclays PLC.</p>
                </div>

                <div className="p-6 bg-gradient-to-br from-indigo-50/90 to-white border border-indigo-200 rounded-2xl shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-800">Segregation</span>
                    <Lock className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div className="text-3xl font-black text-slate-900 font-mono">100%</div>
                  <p className="text-xs text-slate-600 font-medium">Off-balance-sheet. Zero corporate co-mingling.</p>
                </div>
              </div>

              {/* Ring-Fencing Architecture Card */}
              <BorderGlow colors={['#10b981', '#3b82f6']} borderRadius={24} glowRadius={25}>
                <div className="p-8 space-y-6 bg-white/95 rounded-[24px]">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0">
                      <Landmark className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900">Statutory Ring-Fencing Model</h3>
                      <p className="text-xs text-slate-500 font-medium">How your funds remain safe even in worst-case insolvency scenarios</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                      <div className="text-xs font-bold text-emerald-800 font-mono">01 • YOUR WALLET</div>
                      <h4 className="text-sm font-bold text-slate-900">User Controlled</h4>
                      <p className="text-xs text-slate-600 font-medium leading-relaxed">Direct deposit into your dedicated sub-ledger with cryptographic audit trail.</p>
                    </div>
                    <div className="p-4 bg-emerald-50/80 rounded-xl border border-emerald-200 space-y-2">
                      <div className="text-xs font-bold text-emerald-800 font-mono">02 • CUSTODY TRUST</div>
                      <h4 className="text-sm font-bold text-slate-900">Tier-1 Bank Vaults</h4>
                      <p className="text-xs text-slate-600 font-medium leading-relaxed">Held in CASS 7 statutory client accounts at JPMorgan Chase & Barclays.</p>
                    </div>
                    <div className="p-4 bg-blue-50/80 rounded-xl border border-blue-200 space-y-2">
                      <div className="text-xs font-bold text-blue-800 font-mono">03 • GOVT INSURANCE</div>
                      <h4 className="text-sm font-bold text-slate-900">Sovereign Backed</h4>
                      <p className="text-xs text-slate-600 font-medium leading-relaxed">Government insurance (FDIC/FSCS) activates automatically per depositor.</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Quarterly cryptographic Merkle Root proof of reserves
                    </div>
                    <button
                      onClick={() => setActiveSection(1)}
                      className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 group"
                    >
                      Explore How It Works <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              </BorderGlow>
            </div>
          )}

          {/* ════════════════ SECTION 1: HOW IT WORKS ════════════════ */}
          {(activeSection === 1 || activeSection === 0) && (
            <div className={`space-y-6 ${activeSection !== 0 ? 'animate-fadeIn' : 'pt-4'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">How Your Money Is Protected</h2>
                  <p className="text-xs text-slate-500 font-medium">Interactive 5-step fund flow and safety verification</p>
                </div>
                {activeSection === 0 && (
                  <button onClick={() => setActiveSection(1)} className="text-xs font-bold text-emerald-700 hover:underline">
                    View Step Details →
                  </button>
                )}
              </div>

              {/* Step tabs with sliding indicator */}
              <div className="flex gap-1.5 bg-slate-100 p-1.5 rounded-2xl overflow-x-auto border border-slate-200">
                {steps.map((step, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveStep(i)}
                    className={`flex-1 min-w-0 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                      i === activeStep
                        ? 'bg-white text-emerald-800 border border-emerald-300 shadow-sm'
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
                <div className="p-8 space-y-4 animate-fadeIn bg-white/95 rounded-[24px]" key={activeStep}>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                      {React.createElement(steps[activeStep].icon, { className: 'w-6 h-6 text-emerald-600' })}
                    </div>
                    <div>
                      <span className="text-xs font-mono text-slate-500 font-bold">STEP {steps[activeStep].num} OF 05</span>
                      <h3 className="text-xl font-bold text-slate-900">{steps[activeStep].title}</h3>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed font-medium">{steps[activeStep].desc}</p>
                  <div className="p-3.5 bg-emerald-50/70 border border-emerald-200/80 rounded-xl text-xs text-emerald-900 font-medium">
                    {steps[activeStep].detail}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-emerald-800 font-bold pt-2">
                    <Check className="w-4 h-4 text-emerald-600" /> Independently audited quarterly by tier-1 auditors
                  </div>
                </div>
              </BorderGlow>
            </div>
          )}

          {/* ════════════════ SECTION 2: CUSTODIAN PARTNERS ════════════════ */}
          {(activeSection === 2 || activeSection === 0) && (
            <div className={`space-y-6 ${activeSection !== 0 ? 'animate-fadeIn' : 'pt-4'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Custodian Partners</h2>
                  <p className="text-xs text-slate-500 font-medium">Globally systemically important banks holding statutory deposits</p>
                </div>
                {activeSection === 0 && (
                  <button onClick={() => setActiveSection(2)} className="text-xs font-bold text-emerald-700 hover:underline">
                    View All Custodians →
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {custodians.map((c, i) => (
                  <BorderGlow key={i} colors={i === 0 ? ['#3b82f6', '#10b981'] : ['#8b5cf6', '#3b82f6']} borderRadius={24} glowRadius={25}>
                    <div className="p-6 space-y-4 bg-white/95 rounded-[24px]">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xl font-bold text-slate-900">{c.name}</h3>
                          <span className="text-xs font-medium text-slate-500">{c.type}</span>
                        </div>
                        <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-mono font-bold rounded-lg">{c.status}</span>
                      </div>
                      
                      <p className="text-xs text-slate-600 font-medium leading-relaxed">{c.desc}</p>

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
                          <div className="text-[10px] text-slate-500 font-medium">Reg ID</div>
                          <div className="text-xs font-mono font-bold text-emerald-800">{c.regId}</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {c.badges.map((b, j) => (
                          <span key={j} className="text-[10px] font-semibold px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-lg text-slate-700">
                            {b}
                          </span>
                        ))}
                      </div>
                    </div>
                  </BorderGlow>
                ))}
              </div>
            </div>
          )}

          {/* ════════════════ SECTION 3: INSURANCE DETAILS ════════════════ */}
          {(activeSection === 3 || activeSection === 0) && (
            <div className={`space-y-6 ${activeSection !== 0 ? 'animate-fadeIn' : 'pt-4'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Insurance & Statutory Coverage</h2>
                  <p className="text-xs text-slate-500 font-medium">Government deposit insurance frameworks and legal rights</p>
                </div>
                {activeSection === 0 && (
                  <button onClick={() => setActiveSection(3)} className="text-xs font-bold text-emerald-700 hover:underline">
                    View Full Insurance Specs →
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {insuranceDetails.map((ins, i) => (
                  <div key={i} className="p-6 bg-white/95 border border-slate-200 rounded-2xl shadow-sm space-y-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold font-mono uppercase text-emerald-800 px-2 py-0.5 bg-emerald-50 border border-emerald-200 rounded-md">
                        {ins.jurisdiction}
                      </span>
                      <h3 className="text-lg font-bold text-slate-900 pt-1">{ins.scheme}</h3>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-xs text-slate-500 font-medium">Maximum Pass-Through Limit</div>
                      <div className="text-2xl font-black text-slate-900 font-mono text-emerald-700">{ins.maxCoverage}</div>
                      <div className="text-[11px] text-slate-500 font-mono">Statutory Authority: {ins.legalBasis}</div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-bold text-slate-800">Coverage Mechanics:</div>
                      <ul className="space-y-1.5">
                        {ins.features.map((feat, fIdx) => (
                          <li key={fIdx} className="flex items-start gap-2 text-xs text-slate-600 font-medium">
                            <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                      <strong>Backed by:</strong> {ins.backedBy}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ════════════════ SECTION 4: BANKRUPTCY PROTECTION ════════════════ */}
          {(activeSection === 4 || activeSection === 0) && (
            <div className={`space-y-6 ${activeSection !== 0 ? 'animate-fadeIn' : 'pt-4'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Bankruptcy Protection & Legal Isolation</h2>
                  <p className="text-xs text-slate-500 font-medium">Four layers ensuring your money is never treated as corporate assets</p>
                </div>
                {activeSection === 0 && (
                  <button onClick={() => setActiveSection(4)} className="text-xs font-bold text-emerald-700 hover:underline">
                    View Bankruptcy Protocol →
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {bankruptcyPillars.map((p, i) => (
                  <div key={i} className="p-6 bg-white/95 border border-slate-200 rounded-2xl shadow-sm space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                      <p.icon className="w-5 h-5 text-emerald-700" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{p.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed font-medium">{p.desc}</p>
                  </div>
                ))}
              </div>

              {/* Protocol Flow Banner */}
              <div className="p-6 bg-gradient-to-r from-emerald-900 to-slate-900 text-white rounded-2xl shadow-lg space-y-3">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                  <Shield className="w-4 h-4" /> Client Repatriation Guarantee
                </div>
                <h3 className="text-lg font-bold">100% Insolvency Repatriation Protocol</h3>
                <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                  In the event of insolvency, statutory trust assets bypass standard corporate bankruptcy proceedings and are returned directly to account holders under judicial insolvency practitioner oversight.
                </p>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
