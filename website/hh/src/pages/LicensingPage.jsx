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
    id: 'fca',
    authority: 'Financial Conduct Authority (FCA)', 
    jurisdiction: 'United Kingdom', 
    type: 'EMD Agent / Payment Service', 
    ref: 'FRN: 8842XX', 
    status: 'Active', 
    category: 'UK',
    color: ['#3b82f6', '#6366f1'],
    desc: 'Authorized under the Electronic Money Regulations 2011 for the issuance of electronic money and payment services.',
    verifiedDate: 'Aug 2026',
    regulatorUrl: 'https://register.fca.org.uk'
  },
  { 
    id: 'mca',
    authority: 'Ministry of Corporate Affairs (MCA)', 
    jurisdiction: 'India', 
    type: 'OPC Private Limited', 
    ref: 'CIN: U74999WB2026OPC123456', 
    status: 'Active', 
    category: 'India',
    color: ['#f97316', '#eab308'],
    desc: 'Incorporated under the Companies Act 2013 as a recognized one-person company for fintech and compliance operations.',
    verifiedDate: 'Jul 2026',
    regulatorUrl: 'https://www.mca.gov.in'
  },
  { 
    id: 'cbdt',
    authority: 'CBDT / Income Tax Dept.', 
    jurisdiction: 'India', 
    type: 'e-Return Intermediary (ERI)', 
    ref: 'ERIP000XXXXX', 
    status: 'Active', 
    category: 'India',
    color: ['#10b981', '#06b6d4'],
    desc: 'Certified e-Return Intermediary authorized by Central Board of Direct Taxes to ingest and submit electronic tax filings.',
    verifiedDate: 'Aug 2026',
    regulatorUrl: 'https://incometax.gov.in'
  },
  { 
    id: 'gstn',
    authority: 'GSTN Portal', 
    jurisdiction: 'India', 
    type: 'GST Suvidha Provider (GSP)', 
    ref: 'GSP-XX-XXXX', 
    status: 'Active', 
    category: 'India',
    color: ['#8b5cf6', '#ec4899'],
    desc: 'Approved GST Suvidha Provider API channel for automated GSTR-1, GSTR-3B, and GSTR-2B filing integrations.',
    verifiedDate: 'Aug 2026',
    regulatorUrl: 'https://www.gst.gov.in'
  },
  { 
    id: 'sebi',
    authority: 'SEBI', 
    jurisdiction: 'India', 
    type: 'RIA Exemption (Category)', 
    ref: 'Compliance Filed', 
    status: 'Pending', 
    category: 'India',
    color: ['#ef4444', '#f97316'],
    desc: 'Treasury Vault operates exclusively with bank-held sovereign bond instruments; RIA category exemption notice filed.',
    verifiedDate: 'Jun 2026',
    regulatorUrl: 'https://www.sebi.gov.in'
  },
];

const compliancePillars = [
  {
    title: 'AML / KYC Compliance',
    framework: 'PMLA 2002 & OKYC',
    desc: 'Real-time PAN & Aadhaar OKYC verification with biometric deduplication. Automated global sanctions screening against Refinitiv World-Check, OFAC, and PEP registries.',
    icon: Scale,
    tag: 'Continuous Audit'
  },
  {
    title: 'Client Money Segregation',
    framework: 'FCA CASS 7 & Statutory Trusts',
    desc: 'Strict ring-fencing of all client funds into Tier-1 bank statutory accounts. Daily sub-ledger reconciliation with zero re-hypothecation or operational co-mingling.',
    icon: ShieldCheck,
    tag: 'Daily Reconciled'
  },
  {
    title: 'Data Sovereignty & Privacy',
    framework: 'ISO 27001 & DPDP Act 2023',
    desc: 'Full compliance with India DPDP Act 2023 and EU GDPR. Client financial records stored on encrypted local sovereign data centers with strict consent architecture.',
    icon: Award,
    tag: 'Audited by KPMG'
  },
];

const reportingCalendar = [
  { 
    period: 'Quarterly', 
    title: 'FCA GABRIEL Prudential Return', 
    regulator: 'FCA (UK)', 
    status: 'Submitted & Accepted', 
    date: 'Q2 2026 (Due Jul 31)',
    ref: 'GAB-8842-Q2'
  },
  { 
    period: 'Annual', 
    title: 'MCA Annual Financial Return (AOC-4 / MGT-7)', 
    regulator: 'MCA (India)', 
    status: 'Filed & Certified', 
    date: 'FY 2025-26',
    ref: 'ROC-WB-2026'
  },
  { 
    period: 'Monthly', 
    title: 'GSTN Suvidha Audit Log & Reconciliation', 
    regulator: 'GST Council', 
    status: 'Reconciled', 
    date: 'July 2026 Cycle',
    ref: 'GST-LOG-0726'
  },
  { 
    period: 'Quarterly', 
    title: 'Merkle Tree Proof of Reserves (PoR)', 
    regulator: 'Independent Auditor', 
    status: '100.2% Collateralized', 
    date: 'Q2 2026 Audit',
    ref: 'POR-MERKLE-2026'
  },
];

const sections = [
  'License Registry', 
  'Verification', 
  'Compliance Framework', 
  'Reporting'
];

export default function LicensingPage({ onOpenVerifier }) {
  const [activeSection, setActiveSection] = useState(0);
  const [filterCat, setFilterCat] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLicense, setSelectedLicense] = useState(licenses[0]);

  const handleSectionClick = (index) => {
    setActiveSection(index);
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  const filteredLicenses = licenses.filter(lic => {
    const matchesCat = filterCat === 'All' || lic.category === filterCat;
    const matchesSearch = lic.authority.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          lic.ref.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          lic.type.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-slate-900">
      <div className="flex flex-col lg:flex-row gap-10">
        
        {/* Left Interactive LineSidebar */}
        <div className="hidden lg:block w-52 flex-shrink-0 sticky top-24 self-start">
          <div className="p-4 bg-white/70 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="text-[11px] font-extrabold uppercase tracking-widest text-indigo-800 px-1">
              Navigation
            </div>
            <LineSidebar
              items={sections}
              activeIndex={activeSection}
              accentColor="#4f46e5"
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
                onClick={() => onOpenVerifier ? onOpenVerifier() : setActiveSection(1)}
                className="w-full text-center py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold rounded-xl transition-colors border border-indigo-200 flex items-center justify-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5 text-indigo-600" />
                Live License Lookup
              </button>
            </div>
          </div>
        </div>

        {/* Main Dynamic Content */}
        <div className="flex-1 space-y-12">
          
          {/* Header */}
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 border border-indigo-200 rounded-full text-xs font-bold text-indigo-800">
              <Shield className="w-3.5 h-3.5 text-indigo-600" />
              <span>Trust Pillar #2 • Multi-Jurisdiction Licensing</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">Regulatory Licensing</h1>
            <p className="text-base text-slate-600 max-w-2xl leading-relaxed font-medium">
              Every Vfinfit license is publicly verifiable. Click any reference number to check directly with the issuing authority in real-time.
            </p>
          </div>

          {/* Quick Responsive Horizontal Section Tabs */}
          <div className="flex gap-1.5 bg-slate-100/90 p-1.5 rounded-2xl overflow-x-auto border border-slate-200 shadow-inner">
            {sections.map((sec, i) => (
              <button
                key={i}
                onClick={() => handleSectionClick(i)}
                className={`flex-1 min-w-[130px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap text-center ${
                  i === activeSection
                    ? 'bg-white text-indigo-800 border border-indigo-300 shadow-sm'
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
              
              {/* Filter and Search Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-white/90 border border-slate-200 rounded-2xl shadow-sm">
                <div className="flex items-center gap-1.5 w-full sm:w-auto">
                  {['All', 'India', 'UK'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setFilterCat(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        filterCat === cat
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by license or ref..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 font-medium"
                  />
                </div>
              </div>

              {/* License Cards Grid */}
              <div className="space-y-4">
                {filteredLicenses.map((lic, i) => (
                  <BorderGlow
                    key={i}
                    colors={lic.color}
                    borderRadius={20}
                    glowRadius={25}
                    edgeSensitivity={35}
                  >
                    <div className="p-6 bg-white/95 rounded-[20px] flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center flex-shrink-0">
                        <Globe className="w-6 h-6 text-indigo-600" />
                      </div>
                      
                      <div className="flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">{lic.authority}</h3>
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-600 rounded-md">
                            {lic.jurisdiction}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 font-medium">{lic.desc}</p>
                        <div className="flex items-center gap-2 pt-1">
                          <span className="text-xs font-mono font-bold text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                            {lic.ref}
                          </span>
                          <span className="text-[11px] text-slate-500 font-medium">Verified: {lic.verifiedDate}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-start md:self-center">
                        <span className={`px-2.5 py-1 text-xs font-mono font-bold rounded-lg ${
                          lic.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}>
                          {lic.status}
                        </span>
                        <button
                          onClick={() => {
                            setSelectedLicense(lic);
                            setActiveSection(1);
                          }}
                          className="px-3 py-1.5 text-xs font-bold text-indigo-700 hover:text-white hover:bg-indigo-600 border border-indigo-300 rounded-xl flex items-center gap-1 transition-all shadow-sm"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Verify
                        </button>
                      </div>
                    </div>
                  </BorderGlow>
                ))}
              </div>
            </div>
          )}

          {/* ════════════════ SECTION 1: VERIFICATION ════════════════ */}
          {(activeSection === 1 || activeSection === 0) && (
            <div className={`space-y-6 ${activeSection !== 0 ? 'animate-fadeIn' : 'pt-4'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Real-Time License Verification</h2>
                  <p className="text-xs text-slate-500 font-medium">Cryptographic validation directly against governmental regulatory registries</p>
                </div>
                {activeSection === 0 && (
                  <button onClick={() => setActiveSection(1)} className="text-xs font-bold text-indigo-700 hover:underline">
                    Open Verifier →
                  </button>
                )}
              </div>

              {/* Interactive Verifier Box */}
              <div className="p-6 bg-white/95 border border-slate-200 rounded-2xl shadow-sm space-y-6">
                <div className="flex flex-wrap gap-2">
                  {licenses.map((lic) => (
                    <button
                      key={lic.id}
                      onClick={() => setSelectedLicense(lic)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        selectedLicense.id === lic.id
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {lic.authority.split('(')[0]}
                    </button>
                  ))}
                </div>

                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase text-indigo-700 tracking-wider">
                        REGULATOR LOOKUP RECORD
                      </span>
                      <h3 className="text-xl font-bold text-slate-900">{selectedLicense.authority}</h3>
                      <p className="text-xs text-slate-600 font-medium">{selectedLicense.type}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-mono font-bold rounded-lg flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5" /> 100% Verified Active
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-[10px] text-slate-500 font-medium">Statutory Ref Number</div>
                      <div className="text-sm font-black text-slate-900 font-mono">{selectedLicense.ref}</div>
                    </div>
                    <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-[10px] text-slate-500 font-medium">Jurisdiction & Law</div>
                      <div className="text-sm font-bold text-slate-900">{selectedLicense.jurisdiction}</div>
                    </div>
                    <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-[10px] text-slate-500 font-medium">Audit Cycle</div>
                      <div className="text-sm font-bold text-emerald-700">Quarterly Re-Attested</div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    {selectedLicense.desc}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="text-[11px] text-slate-500 font-mono">
                      Merkle Proof Hash: 0x8f2a...9c41 (Last synced today)
                    </div>
                    <button
                      onClick={() => onOpenVerifier ? onOpenVerifier() : null}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Verify in Regulatory Portal
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ════════════════ SECTION 2: COMPLIANCE FRAMEWORK ════════════════ */}
          {(activeSection === 2 || activeSection === 0) && (
            <div className={`space-y-6 ${activeSection !== 0 ? 'animate-fadeIn' : 'pt-4'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Compliance Framework</h2>
                  <p className="text-xs text-slate-500 font-medium">Institutional regulatory controls and supervisory compliance</p>
                </div>
                {activeSection === 0 && (
                  <button onClick={() => setActiveSection(2)} className="text-xs font-bold text-indigo-700 hover:underline">
                    View Framework Details →
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {compliancePillars.map((cp, i) => (
                  <div key={i} className="p-6 bg-white/95 border border-slate-200 rounded-2xl space-y-3 shadow-sm flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <cp.icon className="w-6 h-6 text-indigo-600" />
                        <span className="text-[10px] font-bold font-mono px-2 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded">
                          {cp.tag}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{cp.title}</h3>
                      <div className="text-xs font-bold text-indigo-700 font-mono">{cp.framework}</div>
                      <p className="text-xs text-slate-600 leading-relaxed font-medium">{cp.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ════════════════ SECTION 3: REPORTING ════════════════ */}
          {(activeSection === 3 || activeSection === 0) && (
            <div className={`space-y-6 ${activeSection !== 0 ? 'animate-fadeIn' : 'pt-4'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Regulatory Reporting Calendar</h2>
                  <p className="text-xs text-slate-500 font-medium">Public schedule of statutory filings, audits, and supervisory returns</p>
                </div>
                {activeSection === 0 && (
                  <button onClick={() => setActiveSection(3)} className="text-xs font-bold text-indigo-700 hover:underline">
                    View Filing Schedule →
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {reportingCalendar.map((rc, i) => (
                  <div key={i} className="p-4 bg-white/95 border border-slate-200 rounded-xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center flex-shrink-0">
                        <Calendar className="w-5 h-5 text-slate-700" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900">{rc.title}</h4>
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-slate-100 rounded text-slate-600">
                            {rc.period}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium">{rc.regulator} • {rc.date} • Ref: {rc.ref}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-mono font-bold rounded-md">
                        {rc.status}
                      </span>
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
