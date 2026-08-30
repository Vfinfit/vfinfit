import React, { useState } from 'react';
import { FileText, Building2, TrendingUp, Briefcase, Users, Bot, Star, ArrowRight, Check, Shield } from 'lucide-react';
import CardSwap, { Card } from '../components/CardSwap';
import BorderGlow from '../components/BorderGlow';
import SpecularButton from '../components/SpecularButton';

const tabs = ['Individual', 'MSME / Business', 'Treasury & Yield'];

const products = {
  'Individual': [
    { title: 'ITR Filing (All Forms)', price: 'From ₹1,499', desc: 'Expert-prepared returns for ITR-1 through ITR-4. FinBot AI error-checking + CA oversight. Notice defense included.', features: ['All ITR forms supported', 'AI + human review', 'Notice defense included', 'PAN/Aadhaar OKYC verified'] },
    { title: 'TDS Refund Claims', price: 'From ₹999', desc: 'Identify and claim excess TDS deducted by employers, banks, and contractors.', features: ['Automated TDS analysis', 'Refund tracking', 'Direct bank credit'] },
    { title: 'PAN Services', price: 'From ₹499', desc: 'New PAN application, correction, re-issue, and linking services.', features: ['Online processing', 'Doorstep delivery', 'Aadhaar linking'] },
  ],
  'MSME / Business': [
    { title: 'GST Return Filing', price: 'From ₹2,999', desc: 'GSTR-1, GSTR-3B, annual returns. Automated reconciliation with purchase/sales registers.', features: ['All GST return types', 'Auto-reconciliation', 'ITC optimization', 'E-invoice integration'] },
    { title: 'ROC / MCA Compliance', price: 'From ₹4,999', desc: 'Annual returns, event-based filings, director KYC, charge registration.', features: ['Form filing', 'Director updates', 'DIN renewal', 'Compliance calendar'] },
    { title: 'Company Incorporation', price: 'From ₹9,999', desc: 'OPC, Private Limited, LLP incorporation with complete document preparation.', features: ['Name reservation', 'MOA/AOA drafting', 'PAN/TAN/GST', 'Bank account opening'] },
  ],
  'Treasury & Yield': [
    { title: 'High-Yield Statutory Vault (7.1% p.a.)', price: 'From ₹10,000', desc: 'RBI-regulated sovereign instrument savings. DICGC statutory protection and ring-fenced escrow custody at HDFC Bank & ICICI Bank.', features: ['Sovereign T-bill backed', 'DICGC statutory protection', 'Zero custody fees', 'Monthly interest credit'] },
    { title: 'Proof of Reserves', price: 'Free', desc: 'Cryptographic attestation of fund custody. Verify that all client funds are fully backed in Indian banks at any time.', features: ['Monthly attestation', 'Custody key verification', 'Independent auditor', 'Public hash'] },
    { title: 'Corporate Treasury', price: 'Custom', desc: 'Institutional-grade cash management with multi-custodian Indian bank allocation and custom yield targeting.', features: ['Multi-custodian', 'Custom allocation', 'Dedicated CA', 'Enhanced reporting'] },
  ],
};

const clientStories = [
  { name: 'Arjun P.', role: 'Freelancer, Bangalore', text: 'Saved ₹42,000 in TDS refunds I didn\'t know I could claim. FinBot caught deductions my CA missed.', rating: 5 },
  { name: 'Neha & Co.', role: 'MSME, Pune', text: 'GST reconciliation used to take 3 days. Vfinfit does it automatically. Plus zero platform fees — exactly as promised.', rating: 5 },
  { name: 'Vikram S.', role: 'Tech Lead, Hyderabad', text: 'The 7.1% p.a. statutory vault yield is real — verified via Proof of Reserves. Strict Indian bank escrow custody gives me complete confidence.', rating: 5 },
];

export default function ProductsPage({ setActivePage, onOpenOnboarding }) {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <div className="py-10 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 text-slate-900">
      
      {/* Header */}
      <div className="space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-blue-600">Services & Products</span>
        <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">What We Offer</h1>
        <p className="text-base text-slate-600 max-w-2xl leading-relaxed font-medium">
          Tax filing, GST compliance, business registration, and insured treasury — all under one platform with zero hidden fees.
        </p>
      </div>

      {/* Showcase 5 — Tabbed showcase (Light Mode) */}
      <div className="space-y-6">
        {/* Tabs */}
        <div className="flex gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
          {tabs.map((tab, i) => (
            <button
              key={i}
              onClick={() => setActiveTab(i)}
              className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
                i === activeTab
                  ? 'bg-white text-blue-700 shadow-sm border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Product cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fadeIn" key={activeTab}>
          {products[tabs[activeTab]].map((p, i) => (
            <BorderGlow
              key={i}
              colors={['#3b82f6', '#10b981', '#8b5cf6']}
              borderRadius={24}
              glowRadius={25}
              edgeSensitivity={35}
            >
              <div className="p-7 space-y-4 h-full flex flex-col">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{p.title}</h3>
                  <span className="text-xs font-mono font-bold text-blue-600">{p.price}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed font-medium flex-1">{p.desc}</p>
                <div className="space-y-2 pt-3 border-t border-slate-100">
                  {p.features.map((f, j) => (
                    <div key={j} className="flex items-center gap-2 text-xs text-slate-700 font-medium">
                      <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                      {f}
                    </div>
                  ))}
                </div>
                <SpecularButton
                  size="sm"
                  radius={12}
                  baseColor="#1d54f7"
                  textColor="#ffffff"
                  lineColor="#3b78ff"
                  intensity={0.8}
                  className="w-full mt-3"
                  onClick={() => onOpenOnboarding ? onOpenOnboarding(p.title) : setActivePage('auth')}
                >
                  Get Started <ArrowRight className="w-3.5 h-3.5" />
                </SpecularButton>
              </div>
            </BorderGlow>
          ))}
        </div>
      </div>

      {/* Social proof with CardSwap (Light Mode) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center pt-8 border-t border-slate-200">
        <div className="space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-600">Client Stories</span>
          <h2 className="text-3xl font-black text-slate-900">Real Results, Verified Users</h2>
          <p className="text-sm text-slate-600 font-medium leading-relaxed">Every testimonial is from a verified Vfinfit account holder. KYC-verified identities, real outcomes.</p>
        </div>
        <div className="h-[300px]">
          <CardSwap cardDistance={50} verticalDistance={60} delay={4500} pauseOnHover={false}>
            {clientStories.map((s, i) => (
              <Card key={i}>
                <div className="space-y-3">
                  <div className="flex items-center gap-1">
                    {[...Array(s.rating)].map((_, j) => (
                      <Star key={j} className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 italic font-medium">"{s.text}"</p>
                  <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                      {s.name.charAt(0)}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">{s.name}</span>
                      <span className="text-[10px] text-slate-500 font-medium">{s.role}</span>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </CardSwap>
        </div>
      </div>
    </div>
  );
}
