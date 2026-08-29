import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Shield, TrendingDown, Scale, FileWarning, AlertCircle, Info } from 'lucide-react';

const riskCategories = [
  {
    title: 'Market & Investment Risks',
    icon: TrendingDown,
    items: [
      { q: 'Can I lose money on the Treasury Vault?', a: 'The Treasury Vault targets 5.2% APY backed by sovereign bonds (Indian G-Secs, US Treasuries). While these are among the safest instruments globally, yields are NOT guaranteed and may fluctuate. Capital is not at risk for sovereign-bond allocations, but fund NAV may vary.' },
      { q: 'Are past returns indicative of future performance?', a: 'No. Past performance does not guarantee future results. This is a regulatory requirement and a factual statement. The 5.2% APY is a historical/projected rate based on current sovereign bond yields and may change.' },
      { q: 'What if interest rates change?', a: 'If central banks (RBI, Fed, BoE) adjust rates, the Treasury Vault APY will adjust accordingly. We communicate rate changes 30 days in advance via email and dashboard notification.' },
    ],
  },
  {
    title: 'Operational & Platform Risks',
    icon: AlertCircle,
    items: [
      { q: 'What if Vfinfit experiences a data breach?', a: 'Despite SOC 2 Type II and ISO 27001 certifications, zero-risk is impossible in cybersecurity. In a breach scenario, our incident response plan activates within 15 minutes. Affected users are notified within 72 hours (GDPR/DPDP requirement). Financial data is encrypted at rest (AES-256) — stolen data would be computationally infeasible to decrypt.' },
      { q: 'What if the platform has extended downtime?', a: 'Our SLA targets 99.9% uptime. In extended outage scenarios, tax filing deadlines are escalated to manual processing by our compliance team. Vault funds remain safely held at custodian banks regardless of platform status.' },
      { q: 'Can Vfinfit change fees after I commit?', a: 'No. Our Price Lock Promise guarantees the quoted fee is locked at commitment. However, government statutory fees (which we pass through at cost) may change if the government updates them.' },
    ],
  },
  {
    title: 'Regulatory & Legal Risks',
    icon: Scale,
    items: [
      { q: 'What if regulations change in India?', a: 'Regulatory change is an inherent risk. If new regulations restrict Vfinfit\'s services, we will (a) communicate changes immediately, (b) assist in transitioning your data/filings to alternative providers, and (c) return all prepaid fees for unfulfilled services.' },
      { q: 'Is Vfinfit registered with SEBI?', a: 'Vfinfit does not provide investment advisory services under SEBI\'s definition. The Treasury Vault routes to bank-held sovereign bond instruments — not securities. We have filed for appropriate SEBI category exemption. If SEBI classification changes, we will update our registration accordingly.' },
      { q: 'What about tax law changes?', a: 'Tax law changes regularly. Vfinfit\'s compliance team monitors Union Budget announcements, CBDT circulars, and GST Council decisions in real-time. Returns are always filed under the law applicable at filing date.' },
    ],
  },
  {
    title: 'Suitability & Eligibility',
    icon: FileWarning,
    items: [
      { q: 'Is the Treasury Vault suitable for everyone?', a: 'No. The Treasury Vault is designed for conservative savers seeking capital preservation with modest yield. It is NOT suitable for: (a) individuals who cannot afford to have funds locked for the committed term, (b) those seeking high-growth equity-like returns, or (c) those who require immediate liquidity without notice.' },
      { q: 'Are Vfinfit services available outside India?', a: 'Currently, tax filing services are available only for Indian residents. The Treasury Vault and deposit protection features are available for Indian, UK, and US residents with appropriate KYC documentation. Service availability may change based on regulatory approvals.' },
      { q: 'What is the minimum investment for the Treasury Vault?', a: '₹10,000 (or equivalent in USD/GBP). There is no maximum limit, though FDIC/FSCS insurance caps apply per depositor.' },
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
      <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Info className="w-4 h-4 text-slate-500" />
          Full Regulatory Disclosure
        </h3>
        <p className="text-xs text-slate-500 leading-relaxed font-medium">
          Vfinfit (FINT FIT TAXEX TAX SOLUTION OPC PVT LTD) provides digital financial compliance, tax optimization, GST filing, and asset custody routing services. Vfinfit is NOT a bank, NBFC, or securities broker. Banking services are provided through FDIC-insured / FSCS-protected Tier-1 custodian banks. Pass-through deposit insurance up to $250,000 (FDIC) / £85,000 (FSCS) per eligible depositor. Treasury Vault yield rates are non-guaranteed unless backed by sovereign bonds; rates reflect prevailing government bond yields and may fluctuate. This page constitutes a general risk disclosure and does not replace personalized financial advice.
        </p>
      </div>
    </div>
  );
}
