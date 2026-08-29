import React, { useState } from 'react';
import { FileText, Building, Award, Check, Sparkles, ArrowRight, DollarSign, Calculator, Layers, FileCheck } from 'lucide-react';

export default function ServiceCatalog() {
  const [activeTab, setActiveTab] = useState('individuals');

  const servicesData = {
    individuals: [
      {
        title: "Income Tax Return (ITR Filing)",
        desc: "Individual and business income tax return preparation, Form 16 reconciliation, and online e-filing.",
        price: "₹499",
        tag: "Popular",
        icon: FileText
      },
      {
        title: "Capital Gains Tax Filing",
        desc: "Calculation and tax filing for stocks, crypto, mutual funds, and real estate property sales.",
        price: "₹999",
        tag: "Tax Saver",
        icon: Calculator
      },
      {
        title: "PAN Card Registration & Correction",
        desc: "Instant new PAN card application, name change, father name correction, or damaged card reprint.",
        price: "₹299",
        tag: "Instant",
        icon: FileCheck
      },
      {
        title: "TAN Registration",
        desc: "Tax Deduction and Collection Account Number application for individuals & employers.",
        price: "₹699",
        tag: "Fast Track",
        icon: Layers
      },
      {
        title: "Tax Planning & Consultation",
        desc: "One-on-one session with senior CA to optimize tax saving under New vs Old tax regimes.",
        price: "₹799",
        tag: "CA Advice",
        icon: Sparkles
      },
      {
        title: "NRI Tax Consulting",
        desc: "Filing income returns for Non-Resident Indians with DTAA tax credit evaluation.",
        price: "₹2,499",
        tag: "Specialized",
        icon: Building
      }
    ],
    business: [
      {
        title: "GST Registration & Filing",
        desc: "New GSTIN registration, GSTR-1, GSTR-3B monthly/quarterly return filings, and reconciliation.",
        price: "₹999",
        tag: "Essential",
        icon: Building
      },
      {
        title: "MSME / Udyam Registration",
        desc: "Govt. recognized MSME registration certificate for subsidies, priority loans, and scheme benefits.",
        price: "₹499",
        tag: "Govt Subsidy",
        icon: Award
      },
      {
        title: "Private Limited Company Registration",
        desc: "End-to-end incorporation including Name Approval, DSC, DIN, MOA, AOA, PAN & TAN.",
        price: "₹4,999",
        tag: "Complete Pack",
        icon: Layers
      },
      {
        title: "LLP (Limited Liability Partnership)",
        desc: "Partnership firm registration with limited liability protection and minimal audit burden.",
        price: "₹3,999",
        tag: "Startup Fav",
        icon: Building
      },
      {
        title: "One Person Company (OPC)",
        desc: "Incorporate a corporate business with single founder ownership and full corporate credibility.",
        price: "₹3,499",
        tag: "Solo Founder",
        icon: FileText
      },
      {
        title: "Shop & Establishment License",
        desc: "Local municipal trade license and shop establishment registration for retail & offices.",
        price: "₹1,299",
        tag: "Local Compliance",
        icon: FileCheck
      }
    ],
    valueAdd: [
      {
        title: "Trademark & Brand Protection",
        desc: "Search, application filing, logo copyright, and trademark registration under IP India portal.",
        price: "₹2,999",
        tag: "Brand Safety",
        icon: Award
      },
      {
        title: "FSSAI Food License",
        desc: "Basic, State, or Central FSSAI food business registration for restaurants, cloud kitchens & cafes.",
        price: "₹1,499",
        tag: "Food Business",
        icon: Check
      },
      {
        title: "Annual ROC Filing & Audits",
        desc: "Company secretarial compliance, Form AOC-4, MGT-7 filings, and annual director KYC.",
        price: "₹4,499",
        tag: "Annual Suite",
        icon: Calculator
      },
      {
        title: "ISO Certification",
        desc: "ISO 9001:2015 quality standard audit and official certification for government tender eligibility.",
        price: "₹3,999",
        tag: "Quality Standard",
        icon: Award
      }
    ]
  };

  const tabs = [
    { id: 'individuals', label: 'For Individuals', count: '10 services' },
    { id: 'business', label: 'For MSME & Business', count: '13 services' },
    { id: 'valueAdd', label: 'Value Added Services', count: '8 services' }
  ];

  return (
    <section id="services" className="py-20 bg-slate-950 border-b border-slate-800/80 relative">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Title */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
          <h2 className="text-3xl sm:text-5xl font-extrabold font-heading text-white tracking-tight">
            Service Catalogue
          </h2>
          <p className="text-base sm:text-lg text-slate-400">
            31+ Professional Tax, Registration & Compliance Services — Fast, Reliable & Transparently Priced.
          </p>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-3 rounded-full font-medium text-sm transition-all flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25 scale-105'
                  : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                activeTab === tab.id ? 'bg-blue-500/40 text-white' : 'bg-slate-800 text-slate-500'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Service Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {servicesData[activeTab].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div 
                key={idx}
                className="glass-card rounded-2xl p-6 flex flex-col justify-between group hover:border-blue-500/40"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold font-mono px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      {item.tag}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold font-heading text-white mb-2 group-hover:text-blue-400 transition-colors">
                    {item.title}
                  </h3>

                  <p className="text-xs text-slate-400 leading-relaxed mb-6">
                    {item.desc}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-mono text-slate-500 block">Starting at</span>
                    <span className="text-lg font-extrabold font-mono text-white text-gradient-accent">{item.price}</span>
                  </div>

                  <button className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 group-hover:translate-x-1 transition-all">
                    <span>Apply Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
