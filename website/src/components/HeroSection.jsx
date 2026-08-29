import React from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, Zap, Sparkles, FileText, Building, Users } from 'lucide-react';
import ShaderBackground from './ShaderBackground';

export default function HeroSection() {
  return (
    <section className="relative pt-12 pb-20 lg:pt-20 lg:pb-32 overflow-hidden bg-slate-950 border-b border-slate-800/60">
      
      {/* 3D WebGL Shader Background Mesh */}
      <ShaderBackground className="absolute inset-0 opacity-60 pointer-events-none z-0" />
      
      {/* Background Decorator Grids & Glows */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-blue-600/20 blur-[140px] rounded-full pointer-events-none" />
      <div className="absolute top-1/3 right-10 w-[400px] h-[400px] bg-indigo-600/15 blur-[120px] rounded-full pointer-events-none" />

      <div className="container relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column Text Content */}
          <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left space-y-6">
            
            {/* Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1.5 text-xs font-semibold text-blue-300 backdrop-blur-md shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
              </span>
              <span>Clear process. Professional guidance. Transparent pricing.</span>
            </div>

            {/* Main Headline (Vfinfit Master Prompt Specification) */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-serif tracking-tight text-white leading-[1.15]">
              Tax and compliance, <br />
              <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-white bg-clip-text text-transparent italic">handled with care.</span>
            </h1>

            {/* Subtitle */}
            <p className="max-w-2xl text-base sm:text-lg lg:text-xl text-slate-300 leading-relaxed font-light">
              Expert assistance for individuals and businesses across taxation, filings, and financial compliance under one roof.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto pt-2">
              <a 
                href="#services" 
                className="inline-flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-4 text-base font-bold text-white shadow-lg shadow-blue-600/30 transition-all hover:scale-105 hover:from-blue-500 hover:to-indigo-500 active:scale-95 border border-blue-400/30"
              >
                <span>Start a Consultation</span>
                <ArrowRight className="w-5 h-5" />
              </a>

              <a 
                href="#services" 
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-8 py-4 text-base font-semibold text-slate-200 transition-all hover:bg-slate-800 hover:text-white backdrop-blur-sm"
              >
                <span>View Services</span>
              </a>
            </div>

            {/* Quick Benefits Pills */}
            <div className="pt-6 grid grid-cols-3 gap-4 border-t border-slate-800/80 w-full max-w-xl">
              <div className="flex items-center justify-center lg:justify-start gap-2 text-xs sm:text-sm font-medium text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Fast & Reliable</span>
              </div>
              <div className="flex items-center justify-center lg:justify-start gap-2 text-xs sm:text-sm font-medium text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Affordable Pricing</span>
              </div>
              <div className="flex items-center justify-center lg:justify-start gap-2 text-xs sm:text-sm font-medium text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                <span>31+ Services</span>
              </div>
            </div>

          </div>

          {/* Right Column Visual Graphic Card */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              
              {/* Main Feature Glass Box */}
              <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 shadow-2xl backdrop-blur-xl relative z-10 space-y-6">
                
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-white text-base">Quick Portal Access</h3>
                      <p className="text-xs text-slate-400">Select your required filing service</p>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    LIVE CA ASSIST
                  </span>
                </div>

                {/* Service Quick Pick Cards */}
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex items-center justify-between hover:bg-slate-800 transition-colors cursor-pointer group">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-600/20 text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">ITR Return Filing</h4>
                        <p className="text-xs text-slate-400">Salaried, Business & Capital Gains</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-blue-400 font-mono">₹499+</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex items-center justify-between hover:bg-slate-800 transition-colors cursor-pointer group">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-indigo-600/20 text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        <Building className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">GST Registration & Filing</h4>
                        <p className="text-xs text-slate-400">Regular, Composition & E-Way Bill</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-indigo-400 font-mono">₹999+</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex items-center justify-between hover:bg-slate-800 transition-colors cursor-pointer group">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-emerald-600/20 text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                        <Users className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">Company Registration</h4>
                        <p className="text-xs text-slate-400">Pvt Ltd, LLP, OPC & MSME Udyam</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-emerald-400 font-mono">₹1,499+</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-900/40 to-indigo-900/40 border border-blue-500/20 text-center">
                  <p className="text-xs text-slate-300 font-medium">
                    Need instant assistance? Walk into any of our <span className="text-blue-400 font-bold">Patna, Delhi & Bengaluru</span> Kiosk Centers!
                  </p>
                </div>

              </div>

              {/* Decorative floating element */}
              <div className="absolute -bottom-6 -left-6 rounded-2xl border border-slate-700 bg-slate-900/90 p-4 shadow-xl backdrop-blur-md hidden sm:flex items-center gap-3 z-20">
                <div className="h-10 w-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">100% Tax Compliant</div>
                  <div className="text-[10px] text-slate-400">Govt. Certified Professionals</div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
