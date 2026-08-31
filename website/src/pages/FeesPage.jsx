import React, { useState } from 'react';
import { Calculator, Banknote, Check, AlertCircle, TrendingDown, ArrowRight } from 'lucide-react';
import BorderGlow from '../components/BorderGlow';
import SpecularButton from '../components/SpecularButton';
import PricingSection5 from '../components/PricingSection5';

const services = [
  { name: 'Individual ITR Filing', base: 1499, govt: 0, platform: 0, gst: 269.82 },
  { name: 'MSME GST Return', base: 2999, govt: 0, platform: 0, gst: 539.82 },
  { name: 'Treasury Vault (per ₹1L)', base: 0, govt: 0, platform: 0, gst: 0, note: 'Zero custody. Zero transaction.' },
  { name: 'Corporate ROC Filing', base: 4999, govt: 600, platform: 0, gst: 899.82 },
];

const guarantees = [
  { title: 'Zero Hidden Fees Guarantee', desc: 'Signed ZHF pledge — the price shown is the price paid. No maintenance fees, no transaction markups, no exit penalties.', color: 'emerald' },
  { title: 'Price Lock Promise', desc: 'Once you commit to a service, the quoted fee is locked. No mid-process cost escalation under any circumstance.', color: 'blue' },
  { title: 'Full Fee Disclosure', desc: 'Every line item — professional fee, government statutory fee, GST — is broken out separately before commitment.', color: 'amber' },
];

export default function FeesPage({ setActivePage, onOpenOnboarding }) {
  const [selectedService, setSelectedService] = useState(0);
  const [amount, setAmount] = useState(100000);

  const svc = services[selectedService];
  const total = svc.base + svc.govt + svc.platform + svc.gst;

  return (
    <div className="py-10 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 text-slate-900">
      
      {/* Header */}
      <div className="space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-amber-600">Trust Pillar #3</span>
        <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">Fee Transparency</h1>
        <p className="text-base text-slate-600 max-w-2xl leading-relaxed font-medium">
          Every fee disclosed upfront. Zero hidden costs. Use the interactive calculator to see exactly what you'll pay.
        </p>
      </div>

      {/* Interactive Fee Calculator (Light Mode) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        
        {/* Service selector */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-amber-600" />
            Fee Calculator
          </h2>

          <div className="space-y-2.5">
            {services.map((s, i) => (
              <button
                key={i}
                onClick={() => setSelectedService(i)}
                className={`w-full text-left p-4 rounded-xl border transition-all ${
                  i === selectedService
                    ? 'bg-amber-50 border-amber-400 shadow-sm ring-1 ring-amber-400/30'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-bold ${i === selectedService ? 'text-amber-950' : 'text-slate-700'}`}>
                    {s.name}
                  </span>
                  <span className={`text-sm font-cursive font-bold ${i === selectedService ? 'text-amber-700' : 'text-slate-500'}`}>
                    {s.base > 0 ? `₹${s.base.toLocaleString()}` : 'FREE'}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {selectedService === 2 && (
            <div className="space-y-3 pt-3 p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
              <label className="text-xs font-bold text-slate-700 block">Vault Amount: ₹{amount.toLocaleString()}</label>
              <input
                type="range"
                min={10000}
                max={2500000}
                step={10000}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-cursive font-bold">
                <span>₹10K</span>
                <span>₹25L</span>
              </div>
            </div>
          )}
        </div>

        {/* Fee breakdown */}
        <BorderGlow
          colors={['#f59e0b', '#10b981']}
          borderRadius={24}
          glowRadius={30}
          edgeSensitivity={35}
        >
          <div className="p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">{svc.name} — Breakdown</h3>

            <div className="space-y-2.5 py-3 border-y border-slate-100 font-medium">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Professional Fee</span>
                <span className="text-slate-900 font-cursive font-bold">₹{svc.base.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Government Statutory Fee</span>
                <span className="text-slate-900 font-cursive font-bold">₹{svc.govt.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm items-center">
                <span className="text-slate-600 flex items-center gap-1.5">
                  Vfinfit Platform Fee
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">ALWAYS ₹0</span>
                </span>
                <span className="text-emerald-700 font-cursive font-black">₹{svc.platform.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">GST (18%)</span>
                <span className="text-slate-900 font-cursive font-bold">₹{svc.gst.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-between items-center pt-1">
              <span className="text-base font-bold text-slate-900">Total You Pay</span>
              <span className="text-3xl font-black text-slate-900 font-cursive">
                {total > 0 ? `₹${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : '₹0.00'}
              </span>
            </div>

            {svc.note && (
              <p className="text-xs text-emerald-700 font-bold flex items-center gap-1.5">
                <Check className="w-4 h-4" /> {svc.note}
              </p>
            )}

            <SpecularButton
              size="md"
              radius={14}
              baseColor="#059669"
              textColor="#ffffff"
              lineColor="#34d399"
              intensity={0.8}
              className="w-full"
              onClick={() => onOpenOnboarding ? onOpenOnboarding(svc.name) : setActivePage('auth')}
            >
              Proceed with {svc.name}
              <ArrowRight className="w-4 h-4" />
            </SpecularButton>
          </div>
        </BorderGlow>
      </div>

      {/* PricingSection5 with Monthly/Yearly Toggle & Tiered Plans */}
      <div className="pt-8 border-t border-slate-200">
        <PricingSection5
          onOpenOnboarding={onOpenOnboarding}
          setActivePage={setActivePage}
        />
      </div>

      {/* Guarantees (Light Mode) */}
      <div className="space-y-6 pt-4 border-t border-slate-200">
        <h2 className="text-2xl font-bold text-slate-900">Our Fee Guarantees</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {guarantees.map((g, i) => (
            <div key={i} className="p-6 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
              <Banknote className="w-6 h-6 text-emerald-600" />
              <h3 className="text-base font-bold text-slate-900">{g.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">{g.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
