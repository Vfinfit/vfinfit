import React from 'react';
import { Check, ShieldCheck, Clock, Tag, HeartHandshake } from 'lucide-react';

export default function WhyFinfit() {
  const points = [
    "Everything under one roof — no running around multiple offices or portals",
    "Simple, jargon-free guidance from certified CA & CS experts",
    "Affordable, upfront pricing with zero hidden convenience fees",
    "Quick turnaround time — because your time and deadlines matter",
    "End-to-end status tracking & encrypted document vault storage"
  ];

  return (
    <section className="py-20 bg-slate-900/30 border-b border-slate-800/80 relative overflow-hidden">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1 text-xs font-semibold text-blue-300">
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>THE MR FINFIT DIFFERENCE</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading text-white tracking-tight leading-tight">
              Why Choose Mr Finfit?
            </h2>

            <p className="text-base text-slate-300 leading-relaxed">
              We believe financial and tax services shouldn't be complicated or stressful. Mr Finfit brings all your tax, registration, and business compliance needs together — in plain language, at fair prices, with people who actually care.
            </p>

            <div className="space-y-3 pt-2">
              {points.map((point, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className="h-6 w-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-medium text-slate-200">{point}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-3xl p-8 space-y-6 border-blue-500/20 relative">
            <h3 className="text-xl font-bold font-heading text-white">Client Satisfaction Guarantee</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Whether you are an individual filing your first ITR, a small retailer getting GST registered, or a growing tech startup incorporating a Pvt Ltd company — our digital platform and physical Kiosks make financial compliance effortless.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800">
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                <ShieldCheck className="w-6 h-6 text-emerald-400 mb-2" />
                <div className="text-sm font-bold text-white">100% Data Protection</div>
                <div className="text-[11px] text-slate-400">Encrypted Document Storage</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                <Clock className="w-6 h-6 text-blue-400 mb-2" />
                <div className="text-sm font-bold text-white">On-Time Filing</div>
                <div className="text-[11px] text-slate-400">Avoid Penalties & Fines</div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
