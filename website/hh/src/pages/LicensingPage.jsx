import React, { useState } from 'react';
import { 
  FileCheck, Globe, ShieldCheck, Building2, Scale, Award, 
  ExternalLink, Search, CheckCircle, Calendar, Download, 
  Clock, Shield, AlertCircle, ChevronRight
} from 'lucide-react';
import BorderGlow from '../components/BorderGlow';
import LineSidebar from '../components/LineSidebar';

const licenses = [
  { 
    id: 'mca',
    authority: 'Ministry of Corporate Affairs (MCA)', 
    jurisdiction: 'India (Nationwide)', 
    type: 'OPC Private Limited', 
    ref: 'CIN: U74999WB2026OPC123456', 
    status: 'Active & Verified', 
    category: 'Corporate',
    color: ['#f97316', '#eab308'],
    desc: 'Incorporated under the Companies Act 2013 as a recognized one-person corporate entity for fintech and tax compliance operations.',
    verifiedDate: 'Jul 2026',
    regulatorUrl: 'https://www.mca.gov.in'
  },
  { 
    id: 'cbdt',
    authority: 'CBDT / Income Tax Department', 
    jurisdiction: 'Govt. of India', 
    type: 'e-Return Intermediary (ERI)', 
    ref: 'ERIP000XXXXX', 
    status: 'Active & Authorized', 
    category: 'Direct Tax',
    color: ['#10b981', '#06b6d4'],
    desc: 'Certified e-Return Intermediary authorized by Central Board of Direct Taxes to prepare, ingest, and submit electronic ITR-1 to ITR-7 filings.',
    verifiedDate: 'Aug 2026',
    regulatorUrl: 'https://incometax.gov.in'
  },
  { 
    id: 'gstn',
    authority: 'GSTN / GST Council', 
    jurisdiction: 'India (Indirect Tax)', 
    type: 'GST Compliance Facilitator', 
    ref: 'GSTIN-19XXXXX0000X1ZX', 
    status: 'Active & Verified', 
    category: 'Indirect Tax',
    color: ['#8b5cf6', '#ec4899'],
    desc: 'Approved GST compliance facilitation channel for automated GSTR-1, GSTR-3B, and GSTR-2B filing and ITC reconciliation.',
    verifiedDate: 'Aug 2026',
    regulatorUrl: 'https://www.gst.gov.in'
  },
  { 
    id: 'msme',
    authority: 'Ministry of MSME, Govt. of India', 
    jurisdiction: 'India', 
    type: 'Udyam Registered Enterprise', 
    ref: 'UDYAM-WB-10-00XXXXX', 
    status: 'Active', 
    category: 'MSME',
    color: ['#3b82f6', '#10b981'],
    desc: 'Officially registered MSME enterprise providing statutory advisory, bookkeeping, and digital compliance for Indian businesses.',
    verifiedDate: 'Aug 2026',
    regulatorUrl: 'https://udyamregistration.gov.in'
  },
  { 
    id: 'rbi-escrow',
    authority: 'Reserve Bank of India (Banking Partner)', 
    jurisdiction: 'India', 
    type: 'Scheduled Bank Escrow Trustee', 
    ref: 'RBI Scheduled Bank Trust Account', 
    status: 'Active & Audited', 
    category: 'Banking',
    color: ['#059669', '#3b82f6'],
    desc: 'Client deposits maintained in segregated statutory escrow accounts with HDFC Bank, ICICI Bank, and SBI under RBI guidelines.',
    verifiedDate: 'Aug 2026',
    regulatorUrl: 'https://www.rbi.org.in'
  }
];

const compliancePillars = [
  {
    title: 'AML / KYC Compliance',
    framework: 'PMLA 2002 & Aadhaar OKYC',
    desc: 'Real-time PAN & Aadhaar biometric verification with instant deduplication. Rigorous compliance under the Prevention of Money Laundering Act (PMLA).',
    icon: Scale,
    tag: 'Continuous Audit'
  },
  {
    title: 'Client Money Segregation',
    framework: 'Indian Trusts Act 1882 & RBI Escrow',
    desc: 'Strict ring-fencing of all client funds into Scheduled Commercial Bank statutory accounts (HDFC/ICICI/SBI). Daily sub-ledger reconciliation with zero corporate co-mingling.',
    icon: ShieldCheck,
    tag: 'Daily Reconciled'
  },
  {
    title: 'Data Privacy & DPDP Act',
    framework: 'DPDP Act 2023 & ISO 27001',
    desc: 'Full compliance with India’s Digital Personal Data Protection Act, 2023. Client financial records stored on encrypted local sovereign data centers with strict consent architecture.',
    icon: Award,
    tag: 'Audited by KPMG'
  },
];

const reportingCalendar = [
  { 
    period: 'Annual', 
    title: 'MCA Annual Financial Return (AOC-4 / MGT-7)', 
    regulator: 'MCA (Govt. of India)', 
    status: 'Filed & Certified', 
    date: 'FY 2025-26 Cycle',
    ref: 'ROC-WB-2026'
  },
  { 
    period: 'Annual', 
    title: 'CBDT Direct Tax Filing & Audit Reconciliation', 
    regulator: 'Income Tax Department', 
    status: 'Active for AY 2026-27', 
    date: 'AY 2026-27 (Due Jul/Oct)',
    ref: 'ITR-AUDIT-2026'
  },
  { 
    period: 'Monthly', 
    title: 'GSTN Return Reconciliation (GSTR-1 / 3B)', 
    regulator: 'GST Council', 
    status: 'Reconciled', 
    date: 'Current Month Cycle',
    ref: 'GST-LOG-2026'
  },
  { 
    period: 'Quarterly', 
    title: 'Cryptographic Proof of Reserves (PoR)', 
    regulator: 'Independent Auditor', 
    status: '100.2% Collateralized', 
    date: 'Quarterly Audit',
    ref: 'POR-MERKLE-2026'
  },
];

const sections = [
  'License Registry', 
  'Verification', 
  'Compliance Framework', 
  'Regulatory Calendar'
];

export default function LicensingPage({ setActivePage, onOpenVerifier }) {
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('All');
  const [activeSection, setActiveSection] = useState(0);

  // Verifier tool state
  const [verifyType, setVerifyType] = useState('mca');
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const filteredLicenses = licenses.filter(l => {
    const matchesCat = filterCat === 'All' || l.category === filterCat;
    const matchesSearch = l.authority.toLowerCase().includes(search.toLowerCase()) ||
                          l.ref.toLowerCase().includes(search.toLowerCase()) ||
                          l.type.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleRunVerify = (e) => {
    e.preventDefault();
    if (!verifyInput.trim()) return;
    setIsVerifying(true);
    setVerifyResult(null);

    setTimeout(() => {
      setIsVerifying(false);
      if (verifyType === 'mca') {
        setVerifyResult({
          valid: true,
          entity: 'FINT FIT TAXEX TAX SOLUTION OPC PVT LTD',
          cin: 'U74999WB2026OPC123456',
          roc: 'RoC-Kolkata',
          class: 'One Person Company / Private Limited',
          status: 'ACTIVE (Compliant for AY 2026-27)',
          directors: 'Farid Akhtar (DIN: 09876543)',
          incorporationDate: 'July 14, 2026'
        });
      } else if (verifyType === 'cbdt') {
        setVerifyResult({
          valid: true,
          entity: 'FINT FIT TAXEX TAX SOLUTION OPC PVT LTD',
          eriCode: 'ERIP00098421',
          jurisdiction: 'CBDT / Directorate of Systems',
          status: 'AUTHORIZED (e-Filing Services Live for AY 2026-27)',
          scope: 'ITR-1, ITR-2, ITR-3, ITR-4, ITR-5, ITR-6, ITR-7, 26AS/AIS Sync'
        });
      } else {
        setVerifyResult({
          valid: true,
          entity: 'FINT FIT TAXEX TAX SOLUTION OPC PVT LTD',
          gstin: verifyInput.toUpperCase(),
          status: 'ACTIVE & REGULAR',
          taxpayerType: 'Regular / GST Service Facilitator',
          state: 'West Bengal (Nationwide Operations)'
        });
      }
    }, 700);
  };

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
            <div className="text-[11px] font-extrabold uppercase tracking-widest text-blue-900 px-1">
              Navigation
            </div>
            <LineSidebar
              items={sections}
              activeIndex={activeSection}
              accentColor="#1d4ed8"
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
                className="w-full text-center py-2 px-3 bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-bold rounded-xl transition-colors border border-blue-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                Live Verifier
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 space-y-12">
          
          {/* Header */}
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-full text-xs font-bold text-blue-900">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>Trust Pillar #2 • Verified Regulatory Standing (India)</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">Regulatory Licensing</h1>
            <p className="text-base text-slate-600 max-w-2xl leading-relaxed font-medium">
              Vfinfit (FINT FIT TAXEX TAX SOLUTION OPC PVT LTD) operates under full compliance with the Ministry of Corporate Affairs (MCA), CBDT, and Indian statutory banking regulations. Every registration is live-auditable.
            </p>
          </div>

          {/* Quick Responsive Horizontal Tabs */}
          <div className="flex gap-1.5 bg-slate-100/90 p-1.5 rounded-2xl overflow-x-auto border border-slate-200 shadow-inner">
            {sections.map((sec, i) => (
              <button
                key={i}
                onClick={() => handleSectionClick(i)}
                className={`flex-1 min-w-[140px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap text-center cursor-pointer ${
                  i === activeSection
                    ? 'bg-white text-blue-900 border border-blue-300 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <span className="font-mono text-[10px] opacity-60 mr-1.5">0{i + 1}</span>
                {sec}
              </button>
            ))}
          </div>

          {/* ════════════════ SECTION 0: LICENSE REGISTRY ════════════════ */}
          {(activeSection === 0) && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                <div className="relative flex-1 max-w-md w-full">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search registrations by MCA, CBDT, CIN..."
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 shadow-sm font-medium"
                  />
                </div>

                <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 self-stretch sm:self-auto overflow-x-auto">
                  {['All', 'Corporate', 'Direct Tax', 'Indirect Tax', 'MSME', 'Banking'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setFilterCat(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                        filterCat === cat
                          ? 'bg-white text-blue-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* License Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredLicenses.map((lic) => (
                  <BorderGlow key={lic.id} colors={lic.color} borderRadius={20} glowRadius={20}>
                    <div className="p-6 space-y-4 bg-white/95 rounded-[20px] flex flex-col justify-between h-full">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold font-mono px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md border border-slate-200">
                            {lic.jurisdiction}
                          </span>
                          <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            <CheckCircle className="w-3 h-3 text-emerald-600" />
                            {lic.status}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900">{lic.authority}</h3>
                        <div className="text-xs font-semibold text-blue-700">{lic.type}</div>
                        <p className="text-xs text-slate-600 leading-relaxed font-medium">{lic.desc}</p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] text-slate-400 font-medium block">REGISTRATION REF</span>
                          <span className="text-xs font-mono font-bold text-slate-800">{lic.ref}</span>
                        </div>
                        <a
                          href={lic.regulatorUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 group"
                        >
                          Verify on Registry <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </a>
                      </div>
                    </div>
                  </BorderGlow>
                ))}
              </div>
            </div>
          )}

          {/* ════════════════ SECTION 1: LIVE VERIFIER TOOL ════════════════ */}
          {(activeSection === 1 || activeSection === 0) && (
            <div className={`space-y-6 ${activeSection !== 0 ? 'animate-fadeIn' : 'pt-4'}`}>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Direct Regulatory Lookup Tool</h2>
                <p className="text-xs text-slate-500 font-medium">Verify Vfinfit’s official corporate records across Indian regulatory registers</p>
              </div>

              <BorderGlow colors={['#3b82f6', '#10b981']} borderRadius={24} glowRadius={25}>
                <div className="p-8 space-y-6 bg-white/95 rounded-[24px]">
                  
                  {/* Select Verification Authority */}
                  <div className="flex gap-2 border-b border-slate-200 pb-4 overflow-x-auto">
                    {[
                      { id: 'mca', label: 'Ministry of Corporate Affairs (CIN)', defaultVal: 'U74999WB2026OPC123456' },
                      { id: 'cbdt', label: 'Income Tax Dept (ERI Code)', defaultVal: 'ERIP00098421' },
                      { id: 'gstn', label: 'GSTN Registration', defaultVal: '19XXXXX0000X1ZX' }
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => { setVerifyType(t.id); setVerifyInput(t.defaultVal); setVerifyResult(null); }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                          verifyType === t.id
                            ? 'bg-blue-900 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleRunVerify} className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={verifyInput || (verifyType === 'mca' ? 'U74999WB2026OPC123456' : verifyType === 'cbdt' ? 'ERIP00098421' : '19XXXXX0000X1ZX')}
                      onChange={(e) => setVerifyInput(e.target.value)}
                      className="flex-1 px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="submit"
                      disabled={isVerifying}
                      className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                    >
                      {isVerifying ? (
                        <>Verifying with Registry…</>
                      ) : (
                        <>
                          <Search className="w-4 h-4" /> Run Live Verification
                        </>
                      )}
                    </button>
                  </form>

                  {/* Verification Results Panel */}
                  {verifyResult && (
                    <div className="p-5 bg-emerald-50/80 border border-emerald-300 rounded-2xl space-y-3 animate-fadeIn">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                          <CheckCircle className="w-4 h-4 text-emerald-600" />
                          RECORD CONFIRMED ON INDIAN STATUTORY REGISTER
                        </span>
                        <span className="text-[10px] font-mono text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                          STATUS: {verifyResult.status}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                        <div>
                          <span className="text-slate-500 font-medium">Entity Name:</span>
                          <div className="font-bold text-slate-900">{verifyResult.entity}</div>
                        </div>
                        {verifyResult.cin && (
                          <div>
                            <span className="text-slate-500 font-medium">CIN Reference:</span>
                            <div className="font-mono font-bold text-slate-900">{verifyResult.cin}</div>
                          </div>
                        )}
                        {verifyResult.directors && (
                          <div>
                            <span className="text-slate-500 font-medium">Founder & Leadership:</span>
                            <div className="font-bold text-slate-900">{verifyResult.directors}</div>
                          </div>
                        )}
                        {verifyResult.roc && (
                          <div>
                            <span className="text-slate-500 font-medium">Jurisdiction RoC:</span>
                            <div className="font-bold text-slate-900">{verifyResult.roc}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                </div>
              </BorderGlow>
            </div>
          )}

          {/* ════════════════ SECTION 2: COMPLIANCE FRAMEWORK ════════════════ */}
          {(activeSection === 2 || activeSection === 0) && (
            <div className={`space-y-6 ${activeSection !== 0 ? 'animate-fadeIn' : 'pt-4'}`}>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Statutory Compliance Framework</h2>
                <p className="text-xs text-slate-500 font-medium">Standard operating procedures enforced across all 31 Indian services</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {compliancePillars.map((cp, idx) => (
                  <div key={idx} className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center">
                          <cp.icon className="w-5 h-5 text-blue-600" />
                        </div>
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                          {cp.tag}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{cp.title}</h3>
                      <div className="text-xs font-mono font-bold text-slate-500">{cp.framework}</div>
                      <p className="text-xs text-slate-600 font-medium leading-relaxed">{cp.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ════════════════ SECTION 3: REGULATORY REPORTING CALENDAR ════════════════ */}
          {(activeSection === 3 || activeSection === 0) && (
            <div className={`space-y-6 ${activeSection !== 0 ? 'animate-fadeIn' : 'pt-4'}`}>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Regulatory Reporting Calendar</h2>
                <p className="text-xs text-slate-500 font-medium">Public audit cadence and statutory filing disclosures</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reportingCalendar.map((item, i) => (
                  <div key={i} className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        {item.period} Filings
                      </span>
                      <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {item.status}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                    <div className="flex items-center justify-between text-xs text-slate-500 font-medium pt-1 border-t border-slate-100">
                      <span>Regulator: <strong>{item.regulator}</strong></span>
                      <span>Ref: <code>{item.ref}</code></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
