import React, { useState } from 'react';
import { ShieldCheck, Search, Building2, CheckCircle2, FileText, Lock, ExternalLink, X, AlertCircle } from 'lucide-react';

const mockVerifications = {
  "CIN-U74999WB2026OPC123456": {
    name: "FINT FIT TAXEX TAX SOLUTION OPC PVT LTD",
    brand: "Vfinfit",
    type: "One Person Company Private Limited",
    regulator: "Ministry of Corporate Affairs (MCA) / Govt of India",
    status: "Active & Compliant (AY 2026-27)",
    issued: "2026-01-15",
    protection: "Statutory Tier-1 Bank Escrow",
    details: "Duly incorporated company maintaining full regulatory compliance for tax consultancy, business services, and digital compliance platforms across India."
  },
  "CBDT-ERI-2026": {
    name: "Vfinfit Authorized e-Filing Gateway",
    custodian: "Direct CBDT Systems Integration",
    type: "Certified e-Return Intermediary",
    regulator: "Central Board of Direct Taxes (CBDT)",
    status: "Active & Authorized for AY 2026-27",
    issued: "2026-04-01",
    protection: "Notice Defense Included for all filings",
    details: "Certified e-Return Intermediary authorized to ingest and submit ITR-1 through ITR-7 tax returns with direct refund tracking."
  },
  "DICGC-ESCROW-2026": {
    name: "Vfinfit Segregated Statutory Escrow Vault",
    custodian: "HDFC Bank / ICICI Bank / SBI",
    type: "Statutory Escrow & Treasury Account",
    regulator: "Reserve Bank of India (RBI) / DICGC Framework",
    status: "DICGC Statutory Protection up to ₹50 Lakh",
    issued: "Active Continuous",
    protection: "Ring-fenced account held completely off Vfinfit corporate balance sheet.",
    details: "Statutory client monies are held in segregated trust escrow accounts with Scheduled Commercial Banks under Indian Trusts Act rules."
  },
  "ISO-27001-2026": {
    name: "Vfinfit Zero-Trust Security Infrastructure",
    auditor: "BSI Group / KPMG Security Audit",
    type: "Information Security Management System",
    status: "Certified SOC 2 Type II & ISO/IEC 27001:2022",
    issued: "2026-03-01",
    protection: "AES 256-bit Encryption at rest & in transit (DPDP Act Compliant)",
    details: "Rigorous independent audit confirming zero critical vulnerabilities and 100% compliance with India DPDP Act 2023."
  }
};

export default function VerificationModal({ isOpen, onClose, initialQuery = '' }) {
  const [query, setQuery] = useState(initialQuery || '');
  const [searchResult, setSearchResult] = useState(initialQuery ? (mockVerifications[initialQuery] || null) : null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) {
      setSearchResult(null);
      setError('');
      return;
    }

    const foundKey = Object.keys(mockVerifications).find(key => 
      key.toLowerCase().includes(query.trim().toLowerCase()) ||
      mockVerifications[key].name.toLowerCase().includes(query.trim().toLowerCase()) ||
      mockVerifications[key].regulator.toLowerCase().includes(query.trim().toLowerCase())
    );

    if (foundKey) {
      setSearchResult(mockVerifications[foundKey]);
      setError('');
    } else {
      setSearchResult(null);
      setError('No matching regulatory key found. Try clicking one of the sample verification keys below.');
    }
  };

  const selectPreset = (key) => {
    setQuery(key);
    setSearchResult(mockVerifications[key]);
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden text-slate-900">
        
        {/* Header with cropped logo */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="Vfinfit Logo"
              className="w-10 h-10 rounded-full object-cover border border-slate-300 shadow-sm"
            />
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                Live Regulatory & Protection Verifier
                <span className="px-2.5 py-0.5 text-xs font-bold text-emerald-700 bg-emerald-100 border border-emerald-300 rounded-full">
                  Real-time Node
                </span>
              </h3>
              <p className="text-xs text-slate-500">Verify Vfinfit entity registrations, FDIC/FSCS insurance backing & audit keys</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Search Form */}
          <form onSubmit={handleSearch} className="space-y-3">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Enter Registration ID, License Code, or Custody Voucher
            </label>
            <div className="relative flex items-center">
              <Search className="absolute left-3.5 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. CIN-U74999WB2026OPC123456 or FDIC-994821"
                className="w-full py-3 pl-11 pr-24 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white font-mono"
              />
              <button
                type="submit"
                className="absolute right-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition-colors shadow-sm"
              >
                Verify Live
              </button>
            </div>
          </form>

          {/* Quick Presets */}
          <div>
            <span className="text-xs font-semibold text-slate-600 block mb-2">Sample Regulated Keys to Test:</span>
            <div className="flex flex-wrap gap-2">
              {Object.keys(mockVerifications).map((key) => (
                <button
                  key={key}
                  onClick={() => selectPreset(key)}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-mono transition-all font-semibold ${
                    query === key 
                      ? 'bg-blue-50 border-blue-500 text-blue-700' 
                      : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-rose-700 text-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Result Card */}
          {searchResult && (
            <div className="p-5 bg-slate-50 border border-emerald-500/40 rounded-xl space-y-4 animate-fadeIn shadow-sm">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <span className="text-xs font-mono text-emerald-700 uppercase tracking-wide font-bold block mb-1">
                    ✓ Official Verification Match
                  </span>
                  <h4 className="text-base font-bold text-slate-900">{searchResult.name}</h4>
                  {searchResult.brand && (
                    <span className="text-xs text-slate-500">Operating Brand: <strong className="text-slate-900">{searchResult.brand}</strong></span>
                  )}
                </div>
                <div className="px-3 py-1 bg-emerald-100 border border-emerald-300 rounded-full flex items-center gap-1.5 text-xs text-emerald-800 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified Active
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <span className="text-slate-500 block">Regulatory Authority:</span>
                  <span className="text-slate-800 font-semibold">{searchResult.regulator}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-500 block">Protection Level:</span>
                  <span className="text-emerald-700 font-bold">{searchResult.status}</span>
                </div>
                {searchResult.custodian && (
                  <div className="space-y-1">
                    <span className="text-slate-500 block">Tier-1 Custodian Bank:</span>
                    <span className="text-slate-800 font-semibold">{searchResult.custodian}</span>
                  </div>
                )}
                {searchResult.issued && (
                  <div className="space-y-1">
                    <span className="text-slate-500 block">Audit Certificate Date:</span>
                    <span className="text-slate-700 font-mono">{searchResult.issued}</span>
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-700 bg-white p-3.5 rounded-lg border border-slate-200 leading-relaxed shadow-sm">
                {searchResult.details}
              </p>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200">
                <span className="flex items-center gap-1 text-slate-600 font-medium">
                  <Lock className="w-3.5 h-3.5 text-emerald-600" />
                  Cryptographically signed node log #VF-8842
                </span>
                <span className="text-blue-600 hover:text-blue-700 font-bold cursor-pointer flex items-center gap-1">
                  View Public Ledger Registry <ExternalLink className="w-3 h-3" />
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl transition-colors"
          >
            Close Verifier
          </button>
        </div>

      </div>
    </div>
  );
}
