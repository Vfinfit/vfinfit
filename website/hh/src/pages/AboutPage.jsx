import React from 'react';
import { ShieldCheck, Award, Users, Briefcase, Heart, Zap, Target, Eye } from 'lucide-react';
import BorderGlow from '../components/BorderGlow';

const values = [
  { num: '01', title: 'Radical Transparency', desc: 'Every fee, risk, and regulatory filing is disclosed proactively — not buried in fine print.', icon: Eye },
  { num: '02', title: 'Client Asset Safety First', desc: 'Statutory fund segregation ensures your money is never used for corporate operations.', icon: ShieldCheck },
  { num: '03', title: 'Technology-Led Compliance', desc: 'FinBot AI and automated filing pipelines replace error-prone manual work.', icon: Zap },
  { num: '04', title: 'Reach Over Exclusivity', desc: 'Distributed kiosk network brings compliant financial services to tier-2/tier-3 India.', icon: Target },
  { num: '05', title: 'Continuous Verification', desc: 'SOC 2, ISO 27001, and cryptographic proof-of-reserves audited quarterly.', icon: Award },
];

export default function AboutPage() {
  return (
    <div className="space-y-20 pb-24 text-slate-900">
      
      {/* About 12 — Founder pull-quote panel (Light Mode) */}
      <section className="pt-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 rounded-3xl overflow-hidden border border-slate-200 shadow-md">
          
          {/* Left: Inverted dark panel with founder quote */}
          <div className="bg-slate-900 text-white p-10 md:p-14 flex flex-col justify-center">
            <div className="flex items-center gap-2 mb-4">
              <img src="/logo.jpg" alt="Vfinfit" className="w-6 h-6 rounded-full object-cover border border-slate-700" />
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">From the Founder</span>
            </div>
            <blockquote className="text-2xl md:text-3xl font-bold leading-snug italic font-serif text-white mb-6">
              "Financial trust isn't a marketing slogan — it's an engineering discipline. Every line of code at Vfinfit is measured by one question: does this make our client's money provably safer?"
            </blockquote>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center text-white font-bold text-lg shadow-sm">
                FA
              </div>
              <div>
                <div className="font-bold text-white">Farid Akhtar</div>
                <div className="text-xs text-slate-400">Founder & CEO, Vfinfit</div>
              </div>
            </div>
          </div>

          {/* Right: Numbered values ledger (Light Mode) */}
          <div className="bg-white p-10 md:p-14 space-y-6">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-700 block">Operating Values Ledger</span>
            <h2 className="text-2xl font-black text-slate-900">How We Engineer Trust</h2>

            <div className="space-y-4 pt-2">
              {values.map((v) => (
                <div key={v.num} className="flex items-start gap-4 group">
                  <span className="text-xl font-mono font-bold text-slate-300 group-hover:text-emerald-600 transition-colors w-8 flex-shrink-0 pt-0.5">
                    {v.num}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <v.icon className="w-4 h-4 text-emerald-600" />
                      {v.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed font-medium">{v.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Profile 5 — CEO spotlight card (Light Mode) with cropped logo */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600">Leadership</span>
          <h2 className="text-3xl font-black text-slate-900 mt-2">The Team Behind Vfinfit</h2>
        </div>

        <div className="max-w-lg mx-auto">
          <BorderGlow
            colors={['#3b78ff', '#10b981', '#f472b6']}
            borderRadius={28}
            glowRadius={30}
            edgeSensitivity={40}
          >
            <div className="p-8 text-center space-y-5">
              {/* Avatar + Badge */}
              <div className="relative inline-block mx-auto">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center text-3xl font-bold text-white shadow-md">
                  FA
                </div>
                <img
                  src="/logo.jpg"
                  alt="Vfinfit"
                  className="w-7 h-7 rounded-full object-cover border-2 border-white absolute -bottom-1 -right-1 shadow-sm"
                />
              </div>

              <div>
                <h3 className="text-2xl font-bold text-slate-900">Farid Akhtar</h3>
                <p className="text-xs font-medium text-slate-500">Founder & CEO • Vfinfit (FINT FIT TAXEX TAX SOLUTION OPC PVT LTD)</p>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-100">
                <div>
                  <div className="text-2xl font-black text-slate-900 font-mono">31</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Active Services</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-emerald-700 font-mono">185K+</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Accounts Served</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-blue-700 font-mono">₹240+ Cr</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Protected</div>
                </div>
              </div>

              {/* Tabbed links */}
              <div className="flex items-center justify-center gap-3 text-xs font-bold">
                <span className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-slate-700 cursor-pointer transition-colors">LinkedIn</span>
                <span className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-slate-700 cursor-pointer transition-colors">Twitter</span>
                <span className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-slate-700 cursor-pointer transition-colors">Email</span>
              </div>
            </div>
          </BorderGlow>
        </div>
      </section>

      {/* Company info (Light Mode) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-7 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
            <Briefcase className="w-6 h-6 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">Registered Entity</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">FINT FIT TAXEX TAX SOLUTION OPC PVT LTD — One Person Company Private Limited under Indian Companies Act.</p>
          </div>
          <div className="p-7 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
            <Users className="w-6 h-6 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">Service Model</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">Service-led (not self-serve). Human experts handle filings, supported by FinBot AI and distributed kiosk agents.</p>
          </div>
          <div className="p-7 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
            <Heart className="w-6 h-6 text-rose-600" />
            <h3 className="text-base font-bold text-slate-900">Mission</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">"Finance Fit. Business Hit." — making individuals and small businesses financially compliant and operationally healthy.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
