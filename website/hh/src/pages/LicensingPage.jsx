import React from 'react';
import { FileCheck, Globe, ShieldCheck, Building2, Scale, Award, ExternalLink } from 'lucide-react';
import BorderGlow from '../components/BorderGlow';
import LineSidebar from '../components/LineSidebar';

const licenses = [
  { authority: 'Financial Conduct Authority (FCA)', jurisdiction: 'United Kingdom', type: 'EMD Agent / Payment Service', ref: 'FRN: 8842XX', status: 'Active', color: ['#3b82f6', '#6366f1'] },
  { authority: 'Ministry of Corporate Affairs (MCA)', jurisdiction: 'India', type: 'OPC Private Limited', ref: 'CIN: U74999WB2026OPC123456', status: 'Active', color: ['#f97316', '#eab308'] },
  { authority: 'CBDT / Income Tax Dept.', jurisdiction: 'India', type: 'e-Return Intermediary (ERI)', ref: 'ERIP000XXXXX', status: 'Active', color: ['#10b981', '#06b6d4'] },
  { authority: 'GSTN Portal', jurisdiction: 'India', type: 'GST Suvidha Provider (GSP)', ref: 'GSP-XX-XXXX', status: 'Active', color: ['#8b5cf6', '#ec4899'] },
  { authority: 'SEBI', jurisdiction: 'India', type: 'RIA Exemption (Category)', ref: 'Compliance Filed', status: 'Pending', color: ['#ef4444', '#f97316'] },
];

const sections = ['License Registry', 'Verification', 'Compliance Framework', 'Reporting'];

export default function LicensingPage({ onOpenVerifier }) {
  return (
    <div className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-slate-900">
      <div className="flex gap-10">
        
        {/* LineSidebar */}
        <div className="hidden lg:block w-48 flex-shrink-0 sticky top-24 self-start">
          <LineSidebar
            items={sections}
            accentColor="#4f46e5"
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
          />
        </div>

        <div className="flex-1 space-y-16">
          
          {/* Header */}
          <div className="space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">Trust Pillar #2</span>
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">Regulatory Licensing</h1>
            <p className="text-base text-slate-600 max-w-2xl leading-relaxed font-medium">
              Every Vfinfit license is publicly verifiable. Click any reference number to check directly with the issuing authority.
            </p>
          </div>

          {/* License cards (Light Mode) */}
          <div className="space-y-4">
            {licenses.map((lic, i) => (
              <BorderGlow
                key={i}
                colors={lic.color}
                borderRadius={20}
                glowRadius={25}
                edgeSensitivity={35}
              >
                <div className="p-6 flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center flex-shrink-0">
                    <Globe className="w-6 h-6 text-indigo-600" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <h3 className="text-base font-bold text-slate-900">{lic.authority}</h3>
                    <p className="text-xs text-slate-500 font-medium">{lic.jurisdiction} • {lic.type}</p>
                    <span className="text-xs font-mono font-bold text-slate-700">{lic.ref}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2.5 py-1 text-xs font-mono font-bold rounded-md ${
                      lic.status === 'Active'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {lic.status}
                    </span>
                    <button
                      onClick={onOpenVerifier}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Verify
                    </button>
                  </div>
                </div>
              </BorderGlow>
            ))}
          </div>

          {/* Compliance framework (Light Mode) */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">Compliance Framework</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
                <Scale className="w-6 h-6 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">AML / KYC</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">PAN / Aadhaar OKYC verification, PMLA 2002 compliant. Sanctions screening via Refinitiv World-Check.</p>
              </div>
              <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
                <ShieldCheck className="w-6 h-6 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">Client Money Rules</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">FCA CASS 7 statutory trust segregation. Daily reconciliation with independent oversight.</p>
              </div>
              <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
                <Award className="w-6 h-6 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900">Regulatory Reporting</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">Quarterly GABRIEL returns (FCA), annual ROC filings (MCA), monthly GST returns (GSTN).</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
