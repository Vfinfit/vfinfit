import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

const faqCategories = [
  {
    title: 'Deposit Protection & Safety',
    items: [
      { q: 'How is my deposit protected under statutory safeguards in India?', a: 'Your funds are held in ring-fenced statutory trust accounts at premier Indian Scheduled Commercial Banks (HDFC Bank, ICICI Bank, SBI). DICGC statutory deposit insurance applies per eligible individual depositor up to statutory limits under the RBI regulatory framework.' },
      { q: 'What happens to my money if Vfinfit goes bankrupt?', a: 'Zero corporate contagion. Client funds are legally off-balance-sheet under the Indian Trusts Act (1882). An independent insolvency fiduciary would return 100% of client balances directly to your personal bank account.' },
      { q: 'Are my deposits actually protected or is this just marketing?', a: 'Fully protected via statutory escrow ring-fencing and DICGC framework. You can verify our active corporate credentials and bank escrow status using our live Regulatory Verifier tool.' },
    ],
  },
  {
    title: 'Fees & Pricing',
    items: [
      { q: 'Are there any hidden fees on my account?', a: 'Zero. Vfinfit operates under a signed Zero Hidden Fees Guarantee. Every fee (professional, statutory government, GST) is shown upfront in Indian Rupees (₹) before you commit. No maintenance surcharges, no transaction markups, no exit penalties.' },
      { q: 'How does the fee calculator work?', a: 'Select your service type (ITR, GST, Treasury Vault), adjust the amount slider, and see the exact breakdown including government GST. The Vfinfit platform markup line will always read ₹0.00.' },
      { q: 'Why are your fees lower than traditional CA firms?', a: 'Technology-driven efficiency. FinBot AI automates reconciliation and error-checking that manual CAs spend hours on. We pass those savings to you as flat-rate pricing.' },
    ],
  },
  {
    title: 'Security & Compliance',
    items: [
      { q: 'What security certifications does Vfinfit hold?', a: 'SOC 2 Type II (independently audited by KPMG), ISO/IEC 27001:2022 (Information Security Management), and India DPDP Act 2023 compliant. Zero critical vulnerabilities in latest penetration test.' },
      { q: 'How is my personal tax data encrypted?', a: 'AES-256 GCM encryption at rest and in transit via TLS 1.3. Documents stored in private cloud buckets with time-limited signed URLs. Cryptographic keys managed in FIPS 140-2 Level 3 Hardware Security Modules (HSMs).' },
      { q: 'Is my PAN / Aadhaar data safe?', a: 'Yes. Stored using zero-knowledge architecture — only authorized staff handling your specific case can access raw documents via short-lived signed URLs. No persistent access.' },
    ],
  },
  {
    title: 'Tax Filing & Services',
    items: [
      { q: 'What ITR forms does Vfinfit support?', a: 'All individual and business ITR forms: ITR-1 (Sahaj), ITR-2, ITR-3, ITR-4 (Sugam), and corporate returns. Each is prepared by certified tax practitioners and reviewed by CA oversight.' },
      { q: 'What if I receive a tax notice after filing?', a: 'Notice defense is included at no extra cost. If the Income Tax Department issues an inquiry on a return we filed, our compliance team drafts the response and handles representation.' },
      { q: 'Can Vfinfit handle both personal and business filings?', a: 'Yes — our service model covers Individual Taxpayers (ITR, TDS refunds, PAN services) and MSME/Business Owners (GST returns, ROC compliance, incorporation, bookkeeping) under one account.' },
    ],
  },
];

function FAQItem({ item }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-slate-200 bg-white rounded-xl overflow-hidden shadow-sm">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-slate-50 transition-colors"
      >
        <span className="text-sm font-bold text-slate-900 pr-4">{item.q}</span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-slate-500 flex-shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-500 flex-shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-4 pb-4 text-sm text-slate-600 leading-relaxed animate-fadeIn bg-slate-50/50 pt-2 border-t border-slate-100 font-medium">
          {item.a}
        </div>
      )}
    </div>
  );
}

export default function FAQPage({ setActivePage }) {
  return (
    <div className="py-16 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 text-slate-900">
      
      {/* Header */}
      <div className="text-center space-y-3">
        <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">Frequently Asked Questions</h1>
        <p className="text-sm text-slate-600 max-w-lg mx-auto font-medium">
          Find answers about deposit protection, fees, security, and compliance. Can't find what you need? <button onClick={() => setActivePage('contact')} className="text-blue-600 hover:text-blue-700 font-bold">Contact our compliance team</button>.
        </p>
      </div>

      {/* FAQ 5 — Two-column layout (Light Mode) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {faqCategories.map((cat, i) => (
          <div key={i} className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-700 pb-2 border-b border-slate-200">
              {cat.title}
            </h3>
            <div className="space-y-2.5">
              {cat.items.map((item, j) => (
                <FAQItem key={j} item={item} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
