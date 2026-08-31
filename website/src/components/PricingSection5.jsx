import React, { useState } from 'react';
import { Briefcase, CheckCheck, Database, Server, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';

const plans = [
  {
    name: "Starter",
    description: "Great for individual taxpayers, freelancers, and small startups getting started with compliance.",
    price: 1499,
    yearlyPrice: 1199,
    buttonText: "Get Started",
    popular: false,
    features: [
      { text: "All Individual ITR Forms (ITR-1 to 4)", icon: <Briefcase size={20} /> },
      { text: "Up to 10GB secure document vault", icon: <Database size={20} /> },
      { text: "FinBot AI tax optimization", icon: <Server size={20} /> },
    ],
    includes: [
      "Starter includes:",
      "Notice Defense representation",
      "PAN/Aadhaar instant linking",
      "2-factor biometric authentication",
      "Up to 2 individual profiles",
      "Direct bank refund tracking",
    ],
  },
  {
    name: "Business",
    description: "Best value for growing MSMEs and businesses needing comprehensive monthly GST & ROC filings.",
    price: 2999,
    yearlyPrice: 2399,
    buttonText: "Get Started",
    popular: true,
    features: [
      { text: "Monthly & Quarterly GST Returns", icon: <Briefcase size={20} /> },
      { text: "50GB cloud ledger storage", icon: <Database size={20} /> },
      { text: "Automated 2B ITC reconciliation", icon: <Server size={20} /> },
    ],
    includes: [
      "Everything in Starter, plus:",
      "MCA & ROC annual returns",
      "E-Invoicing & E-Way bill sync",
      "Dedicated Chartered Accountant review",
      "Up to 10 team members",
      "Priority compliance SLA",
    ],
  },
  {
    name: "Enterprise",
    description: "Institutional-grade cash management, company incorporation, and multi-custody treasury.",
    price: 9999,
    yearlyPrice: 7999,
    buttonText: "Get Started",
    popular: false,
    features: [
      { text: "Full Company Incorporation (Pvt Ltd/LLP)", icon: <Briefcase size={20} /> },
      { text: "Unlimited encrypted vault storage", icon: <Database size={20} /> },
      { text: "5.2% APY insured treasury vault", icon: <Server size={20} /> },
    ],
    includes: [
      "Everything in Business, plus:",
      "DICGC statutory protection & Scheduled Bank escrow",
      "Multi-entity statutory management",
      "Quarterly Merkle Root Proof of Reserves",
      "Dedicated Chartered Accountant Manager",
      "Custom corporate compliance reporting",
    ],
  },
];

export default function PricingSection5({ onOpenOnboarding, setActivePage }) {
  const [isYearly, setIsYearly] = useState(false);

  return (
    <div className="px-4 py-16 max-w-7xl mx-auto relative text-slate-900">
      
      {/* Header & Switch */}
      <div className="text-center mb-12 space-y-5 max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 border border-amber-300 rounded-full text-xs font-bold text-amber-800 uppercase tracking-widest">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Transparent Tiered Plans
        </span>

        <h2 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tight leading-tight">
          We've got a plan that's <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-600 via-orange-600 to-emerald-600">
            perfect for your growth
          </span>
        </h2>

        <p className="text-sm md:text-base text-slate-600 leading-relaxed font-medium">
          Trusted by over 500+ satisfied clients across India. Every plan is backed by our Zero Hidden Fees Guarantee and statutory deposit protection.
        </p>

        {/* Monthly / Yearly Billing Switch */}
        <div className="flex justify-center pt-2">
          <div className="relative z-10 mx-auto flex items-center w-fit rounded-2xl bg-slate-100 border border-slate-300 p-1.5 shadow-inner">
            <button
              onClick={() => setIsYearly(false)}
              className={`relative z-10 cursor-pointer h-11 rounded-xl sm:px-6 px-4 py-2 font-bold transition-all text-xs sm:text-sm ${
                !isYearly
                  ? 'bg-gradient-to-r from-[#0a194f] via-[#0f2b6e] to-[#153e8d] text-white shadow-md shadow-blue-950/20'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Monthly Billing
            </button>

            <button
              onClick={() => setIsYearly(true)}
              className={`relative z-10 cursor-pointer h-11 flex-shrink-0 rounded-xl sm:px-6 px-4 py-2 font-bold transition-all text-xs sm:text-sm flex items-center gap-2 ${
                isYearly
                  ? 'bg-gradient-to-r from-[#0a194f] via-[#0f2b6e] to-[#153e8d] text-white shadow-md shadow-blue-950/20'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              <span>Yearly Billing</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${
                isYearly ? 'bg-white text-blue-900' : 'bg-blue-100 text-blue-900'
              }`}>
                Save 20%
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid md:grid-cols-3 gap-6 py-4 items-stretch">
        {plans.map((plan, index) => {
          const currentPrice = isYearly ? plan.yearlyPrice : plan.price;
          return (
            <div
              key={plan.name}
              className={`relative rounded-3xl border transition-all duration-300 flex flex-col justify-between p-8 bg-white ${
                plan.popular
                  ? 'ring-2 ring-[#0f2b6e] border-blue-300 shadow-xl shadow-blue-950/10 scale-[1.02] bg-gradient-to-b from-blue-50/30 to-white'
                  : 'border-slate-200 hover:border-slate-300 shadow-md hover:shadow-lg'
              }`}
            >
              <div>
                {/* Header */}
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-2xl font-black text-slate-900">
                    {plan.name} Plan
                  </h3>
                  {plan.popular && (
                    <span className="bg-gradient-to-r from-[#0a194f] to-[#0f2b6e] text-white px-3 py-1 rounded-full text-xs font-bold shadow-sm border border-blue-700/40">
                      Popular
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 mb-6 leading-relaxed font-medium min-h-[36px]">
                  {plan.description}
                </p>

                {/* Price */}
                <div className="flex items-baseline mb-6 border-b border-slate-100 pb-6">
                  <span className="text-4xl font-black text-slate-900 font-cursive">
                    ₹{currentPrice.toLocaleString()}
                  </span>
                  <span className="text-xs text-slate-500 font-medium ml-1.5">
                    /{isYearly ? "mo (billed annually)" : "month"}
                  </span>
                </div>

                {/* Action Buttons */}
                <button
                  onClick={() => onOpenOnboarding ? onOpenOnboarding(`${plan.name} Plan`) : (setActivePage && setActivePage('products'))}
                  className={`w-full py-3.5 px-4 text-sm font-bold rounded-2xl transition-all shadow-md active:scale-98 text-white ${
                    plan.popular
                      ? 'bg-gradient-to-r from-[#0a194f] via-[#0f2b6e] to-[#153e8d] hover:brightness-110 shadow-blue-950/30'
                      : 'bg-[#0f2b6e] hover:bg-[#091d4e] shadow-blue-950/20'
                  }`}
                >
                  {plan.buttonText}
                </button>

                <button
                  onClick={() => onOpenOnboarding ? onOpenOnboarding(`${plan.name} Consultation`) : (setActivePage && setActivePage('contact'))}
                  className="w-full mb-6 py-2.5 px-4 text-xs font-bold rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors"
                >
                  Talk to Compliance Specialist
                </button>

                {/* Features list */}
                <div className="space-y-4 pt-2">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">
                    {plan.includes[0]}
                  </h4>
                  <ul className="space-y-2.5">
                    {plan.includes.slice(1).map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-start gap-2.5">
                        <span className="h-5 w-5 bg-orange-50 border border-orange-400 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                          <CheckCheck className="h-3 w-3 text-orange-600" />
                        </span>
                        <span className="text-xs text-slate-700 font-semibold leading-tight">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span className="flex items-center gap-1 text-emerald-700 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" /> 100% Tax Compliant
                </span>
                <span>Zero Hidden Fees</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
