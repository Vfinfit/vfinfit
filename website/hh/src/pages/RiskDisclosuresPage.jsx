import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Shield, TrendingDown, Scale, FileWarning, AlertCircle, Info } from 'lucide-react';

const riskCategories = [
  {
    title: 'Market & Statutory Risks',
    icon: TrendingDown,
    items: [
      { q: 'Can I lose money on the Statutory Treasury Vault?', a: 'The Statutory Vault targets up to 7.1% p.a. backed by RBI sovereign securities (Indian G-Secs, T-Bills). While these are backed by the sovereign credit of India, yields may fluctuate based on RBI repo rate cycles. Capital is held in segregated Scheduled Bank accounts under DICGC framework.' },
      { q: 'Are past returns indicative of future performance?', a: 'No. Past performance does not guarantee future results. This is a regulatory requirement and a factual statement. Vault yields are projected based on prevailing RBI sovereign instrument rates and may adjust with policy updates.' },
      { q: 'What if interest rates change in India?', a: 'If the Reserve Bank of India (RBI) adjusts the repo rate, Treasury Vault rates adjust accordingly. We communicate rate updates 30 days in advance via SMS, email, and dashboard notification.' },
    ],
  },
  {
    title: 'Operational & Platform Risks',
    icon: AlertCircle,
    items: [
      { q: 'What if Vfinfit experiences a data incident?', a: 'Despite SOC 2 Type II and ISO 27001 certifications, zero-risk is impossible in cybersecurity. In any incident scenario, our response plan activates within 15 minutes under DPDP Act 2023 protocols. Financial data is encrypted at rest (AES-256) and in transit via TLS 1.3.' },
      { q: 'What if the platform has extended downtime?', a: 'Our SLA targets 99.9% uptime. In extended outage scenarios, tax filing deadlines are escalated to manual processing by our compliance team. Vault funds remain safely held at Indian Scheduled Commercial Banks regardless of platform status.' },
      { q: 'Can Vfinfit change fees after I commit?', a: 'No. Our Price Lock Promise guarantees the quoted fee in INR (₹) is locked at commitment. However, government statutory fees (which we pass through at cost) may change if the government updates them.' },
    ],
  },
  {
    title: 'Regulatory & Legal Framework',
    icon: Scale,
    items: [
      { q: 'What if regulations change in India?', a: 'Regulatory change is an inherent risk. If new regulations restrict Vfinfit\'s services, we will (a) communicate changes immediately, (b) assist in transitioning your data/filings, and (c) return all prepaid fees for unfulfilled services.' },
      { q: 'Is Vfinfit registered with SEBI?', a: 'Vfinfit does not provide investment advisory services under SEBI\'s definition. The Treasury Vault routes to bank-held sovereign G-Sec instruments — not speculative securities. We comply with all statutory entity exemptions.' },
      { q: 'What about tax law changes in India?', a: 'Tax law changes regularly with Union Budget and CBDT notifications. Vfinfit\'s compliance team monitors CBDT circulars and GST Council decisions in real-time. Returns are always filed under the law applicable at filing date.' },
    ],
  },
  {
    title: 'Suitability & Eligibility',
    icon: FileWarning,
    items: [
      { q: 'Is the Statutory Vault suitable for everyone?', a: 'No. The Statutory Vault is designed for conservative savers seeking capital preservation with modest yield. It is NOT suitable for: (a) individuals seeking speculative equity returns, or (b) those requiring instant intraday trading liquidity.' },
      { q: 'Where do Vfinfit services operate?', a: 'Vfinfit operates strictly and exclusively within India across all states and union territories. All tax filings and statutory vault services are for Indian residents and MSME entities with valid PAN and Aadhaar.' },
      { q: 'What is the minimum amount for the Statutory Vault?', a: '₹10,000. Statutory DICGC deposit insurance safeguards apply per depositor in Scheduled Commercial Banks.' },
    ],
  },
];

function RiskItem({ item }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-slate-200 bg-white rounded-xl overflow-hidden shadow-sm">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-slate-50 transition-colors"
      >
        <span className="text-sm font-bold text-slate-900 pr-4">{item.q}</span>
        {open ? <ChevronUp className="w-4 h-4 text-slate-500 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-500 flex-shrink-0" />}
      </button>
      {open && (
        <div className="px-4 pb-4 text-sm text-slate-600 leading-relaxed animate-fadeIn border-t border-slate-100 pt-3 font-medium bg-slate-50/50">
          {item.a}
        </div>
      )}
    </div>
  );
}

export default function RiskDisclosuresPage({ setActivePage, onOpenTrustBot }) {
  return (
    <div className="py-10 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 text-slate-900">
      
      {/* Header */}
      <div className="space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-rose-700">Trust Pillar #5</span>
        <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">Risk Disclosures</h1>
        <p className="text-base text-slate-600 max-w-2xl leading-relaxed font-medium">
          We disclose risks proactively — before conversion, not after. These are the real risks of using Vfinfit's services.
        </p>
      </div>

      {/* Warning banner */}
      <div className="p-5 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 shadow-sm">
        <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-amber-900 leading-relaxed font-medium">
          <strong className="font-bold">Capital at Risk Notice:</strong> The value of your investments may go down as well as up. You may not get back the amount you invested. Past performance is not a reliable indicator of future results. Please read all risk disclosures carefully before committing funds.
        </div>
      </div>

      {/* FAQ 5 style — Two-column risk accordions (Light Mode) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {riskCategories.map((cat, i) => (
          <div key={i} className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-rose-700 pb-2 border-b border-slate-200 flex items-center gap-2">
              <cat.icon className="w-4 h-4 text-rose-600" />
              {cat.title}
            </h3>
            <div className="space-y-2.5">
              {cat.items.map((item, j) => (
                <RiskItem key={j} item={item} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Regulatory fine print */}
        <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Statutory Regulatory Disclosure</h3>
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            Vfinfit (FINT FIT TAXEX TAX SOLUTION OPC PVT LTD) provides digital tax compliance, ITR filing, GST automation, and statutory treasury escrow routing services across India. Banking services are provided through Scheduled Commercial Banks (HDFC Bank, ICICI Bank, SBI) with DICGC statutory deposit protection up to statutory limits. This page constitutes a general risk disclosure and does not replace personalized tax/legal advice.
          </p>
        </div>
    </div>
  );
}
