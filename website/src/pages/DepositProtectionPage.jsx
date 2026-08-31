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
  'Banking Custodians', 
  'Insurance Details', 
  'Bankruptcy Protection'
];

const steps = [
  { 
    num: '01', 
    title: 'You Deposit Funds (INR ₹)', 
    desc: 'Your money enters a ring-fenced statutory trust account — completely separate from Vfinfit\'s corporate balance sheet.', 
    icon: ArrowRight,
    detail: 'Funds are transferred via automated clearing systems (UPI / IMPS / NEFT / RTGS) directly into segregated escrow accounts.'
  },
  { 
    num: '02', 
    title: 'Scheduled Commercial Bank Holds Funds', 
    desc: 'Tier-1 Scheduled Commercial Banks (HDFC Bank, ICICI Bank, SBI) hold your balance in a dedicated client escrow account.', 
    icon: Building,
    detail: 'Vfinfit maintains zero operational access to your principal balances; only authorized custodial actions apply.'
  },
  { 
    num: '03', 
    title: 'DICGC Statutory Safeguards Apply', 
    desc: 'DICGC (Reserve Bank of India subsidiary) deposit protection and statutory trust ring-fencing safeguard your balance.', 
    icon: Shield,
    detail: 'Legal framework ensures statutory protection flows directly through to the individual account holder.'
  },
  { 
    num: '04', 
    title: 'Daily Reconciliation', 
    desc: 'Automated daily reconciliation ensures statutory trust balances match all client accounts with an independent audit trail.', 
    icon: FileCheck,
    detail: 'Daily cryptographic ledger reconciliation published quarterly with third-party auditor attestation.'
  },
  { 
    num: '05', 
    title: 'Bankruptcy-Proof Structure', 
    desc: 'If Vfinfit fails, your funds are off-balance-sheet. An independent fiduciary returns 100% of client balances.', 
    icon: Landmark,
    detail: 'Ring-fenced legal structure protects client assets from general creditors, corporate litigation, or insolvency claims under the Indian Trusts Act.'
  },
];

const custodians = [
  {
    name: 'HDFC Bank',
    type: 'Primary Escrow & Statutory Trustee',
    insurance: 'DICGC Protected',
    coverage: 'Statutory Limits',
    totalAssets: '₹25+ Lakh Crore',
    status: 'Active & Verified',
    regId: 'RBI Scheduled Bank',
    badges: ['Tier-1 Capital Ratio: 19.8%', 'India’s Largest Private Bank', 'RBI Regulated', 'Segregated Escrow'],
    desc: 'Primary custodian for INR-denominated cash vaults and statutory escrow management. Funds are held in dedicated trust omnibus accounts with individual sub-ledger tracking.'
  },
  {
    name: 'ICICI Bank',
    type: 'Treasury & Digital Settlement Partner',
    insurance: 'DICGC Protected',
    coverage: 'Statutory Limits',
    totalAssets: '₹18+ Lakh Crore',
    status: 'Active & Verified',
    regId: 'RBI Scheduled Bank',
    badges: ['DICGC Insured', 'RBI Authorized', 'Instant IMPS/UPI Settlement', 'Statutory Escrow Account'],
    desc: 'Authorized custodian for digital tax payments and automated advance tax disbursements under RBI guidelines.'
  },
  {
    name: 'State Bank of India (SBI)',
    type: 'Govt. Tax & Treasury Allocation',
    insurance: 'Sovereign Backed & DICGC Protected',
    coverage: 'Statutory Limits',
    totalAssets: '₹55+ Lakh Crore',
    status: 'Active & Verified',
    regId: 'Public Sector Giant',
    badges: ['India’s Largest Bank', 'CBDT Direct Tax Partner', '100% Sovereign Trust', 'RBI Regulated'],
    desc: 'Statutory banking partner for direct CBDT tax settlements and RBI treasury bill backed reserve custody.'
  }
];

const insuranceDetails = [
  {
    scheme: 'DICGC (Deposit Insurance and Credit Guarantee Corporation)',
    jurisdiction: 'India (Domestic INR ₹)',
    maxCoverage: '₹5,00,000 per depositor',
    legalBasis: 'DICGC Act, 1961 & RBI Regulations',
    mechanism: 'Statutory Deposit Insurance Scheme',
    backedBy: 'Reserve Bank of India (RBI) & Govt. of India',
    features: [
      'Automatic statutory coverage upon account funding in Scheduled Banks',
      'Covers principal + accrued yield up to statutory limit',
      'Ring-fenced from any company operational liability',
      'Zero deductible or registration fees charged to the taxpayer'
    ]
  },
  {
    scheme: 'Indian Trusts Act Statutory Protection',
    jurisdiction: 'India (Statutory Fiduciary Protection)',
    maxCoverage: '100% of Segregated Balance',
    legalBasis: 'Indian Trusts Act, 1882 (Section 11/15)',
    mechanism: 'Bankruptcy-Remote Escrow Asset Protection',
    backedBy: 'Judicial Trust Enforceability & Supreme Court Precedents',
    features: [
      'Assets held in trust do NOT belong to Vfinfit’s corporate balance sheet',
      'Corporate creditors possess zero legal claim on customer funds',
      'Strict daily multi-party reconciliation',
      'Quarterly independent auditor reserve verification'
    ]
  }
];

const bankruptcyPillars = [
  {
    title: 'Legal Ring-Fencing',
    desc: 'All user deposits reside in legally segregated statutory trust accounts in Indian banks. Under Indian trust law, assets held in trust cannot be seized by corporate creditors.',
    icon: Lock
  },
  {
    title: 'Off-Balance-Sheet Accounting',
    desc: 'Your balances do not appear on Vfinfit\'s corporate balance sheet. They are tracked purely on a client fiduciary ledger with zero corporate leverage.',
    icon: Scale
  },
  {
    title: 'Insolvency Practitioner Mandate',
    desc: 'In any hypothetical event of platform insolvency, a court-appointed administrator is legally bound to return trust assets directly to depositors.',
    icon: Landmark
  },
  {
    title: 'Zero Re-Hypothecation',
    desc: 'Vfinfit does not lend, gamble, or re-hypothecate your cash deposits. 100% of reserves remain in tier-1 bank custody or sovereign RBI securities.',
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
                className="w-full text-center py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl transition-colors border border-emerald-200 flex items-center justify-center gap-1.5 cursor-pointer"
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
              <span>Trust Pillar #1 • Statutory Ring-Fencing (India)</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">Deposit Protection</h1>
            <p className="text-base text-slate-600 max-w-2xl leading-relaxed font-medium">
              Your funds are held in statutory escrow accounts at India’s premier Scheduled Commercial Banks. Zero corporate contagion. Fully bankruptcy-remote.
            </p>
          </div>

          {/* Quick Mobile / Responsive Horizontal Section Tabs */}
          <div className="flex gap-1.5 bg-slate-100/90 p-1.5 rounded-2xl overflow-x-auto border border-slate-200 shadow-inner">
            {sections.map((sec, i) => (
              <button
                key={i}
                onClick={() => handleSectionClick(i)}
                className={`flex-1 min-w-[130px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap text-center cursor-pointer ${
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
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">DICGC Protection</span>
                    <Shield className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div className="text-3xl font-black text-slate-900 font-mono">₹5,00,000</div>
                  <p className="text-xs text-slate-600 font-medium">Statutory insurance per depositor under RBI framework.</p>
                </div>

                <div className="p-6 bg-gradient-to-br from-blue-50/90 to-white border border-blue-200 rounded-2xl shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-800">Bank Custodians</span>
                    <Building className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="text-3xl font-black text-slate-900 font-mono">₹55L+ Cr</div>
                  <p className="text-xs text-slate-600 font-medium">Combined tier-1 assets at HDFC Bank, ICICI Bank & SBI.</p>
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
                      <h3 className="text-xl font-bold text-slate-900">Indian Statutory Ring-Fencing Model</h3>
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
                      <p className="text-xs text-slate-600 font-medium leading-relaxed">Held in statutory client accounts at HDFC Bank, ICICI Bank & SBI.</p>
                    </div>
                    <div className="p-4 bg-blue-50/80 rounded-xl border border-blue-200 space-y-2">
                      <div className="text-xs font-bold text-blue-800 font-mono">03 • STATUTORY BACKING</div>
                      <h4 className="text-sm font-bold text-slate-900">RBI Framework</h4>
                      <p className="text-xs text-slate-600 font-medium leading-relaxed">Statutory DICGC protection applies automatically per individual depositor.</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Quarterly cryptographic Merkle Root proof of reserves
                    </div>
                    <button
                      onClick={() => setActiveSection(1)}
                      className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 group cursor-pointer"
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
                  <h2 className="text-2xl font-bold text-slate-900">How Your Money Is Protected in India</h2>
                  <p className="text-xs text-slate-500 font-medium">Interactive 5-step fund flow and safety verification</p>
                </div>
                {activeSection === 0 && (
                  <button onClick={() => setActiveSection(1)} className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer">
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
                    className={`flex-1 min-w-0 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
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
                    <Check className="w-4 h-4 text-emerald-600" /> Independently audited quarterly by certified Indian chartered accountants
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
                  <h2 className="text-2xl font-bold text-slate-900">Banking Custodians (India)</h2>
                  <p className="text-xs text-slate-500 font-medium">Scheduled Commercial Banks holding statutory customer deposits</p>
                </div>
                {activeSection === 0 && (
                  <button onClick={() => setActiveSection(2)} className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer">
                    View All Custodians →
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {custodians.map((c, i) => (
                  <BorderGlow key={i} colors={i === 0 ? ['#3b82f6', '#10b981'] : i === 1 ? ['#8b5cf6', '#3b82f6'] : ['#10b981', '#f59e0b']} borderRadius={24} glowRadius={25}>
                    <div className="p-6 space-y-4 bg-white/95 rounded-[24px]">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xl font-bold text-slate-900">{c.name}</h3>
                          <span className="text-xs font-medium text-slate-500">{c.type}</span>
                        </div>
                        <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-mono font-bold rounded-lg">{c.status}</span>
                      </div>
                      
                      <p className="text-xs text-slate-600 font-medium leading-relaxed">{c.desc}</p>

                      <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100">
                        <div>
                          <div className="text-[10px] text-slate-500 font-medium">{c.insurance}</div>
                          <div className="text-xs font-black text-slate-900">{c.coverage}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 font-medium">Total Assets</div>
                          <div className="text-xs font-black text-slate-900">{c.totalAssets}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 font-medium">Reg Status</div>
                          <div className="text-[11px] font-mono font-bold text-emerald-800">{c.regId}</div>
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
                  <h2 className="text-2xl font-bold text-slate-900">Statutory Protection & DICGC Framework</h2>
                  <p className="text-xs text-slate-500 font-medium">Indian statutory deposit protection frameworks and legal rights</p>
                </div>
                {activeSection === 0 && (
                  <button onClick={() => setActiveSection(3)} className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer">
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
                      <div className="text-xs text-slate-500 font-medium">Statutory Protection Mechanism</div>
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
                  <button onClick={() => setActiveSection(4)} className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer">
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
                  Under the Indian Trusts Act and IBC statutory framework, segregated escrow assets bypass corporate insolvency proceedings and are returned directly to depositors.
                </p>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
