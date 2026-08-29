import React from 'react';
import { Users, Briefcase, Target, Award, Star, Eye, Compass, ShieldCheck, IndianRupee, Clock, Heart } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="bg-slate-950 text-slate-100 min-h-screen">
      
      {/* About Hero Banner */}
      <section className="relative py-20 lg:py-28 overflow-hidden bg-slate-950 border-b border-slate-800">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />
        <div className="container relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1.5 text-xs font-semibold text-blue-300">
            <span>Finance Fit. Business Hit.</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-heading text-white tracking-tight">
            About <span className="text-gradient-accent">Mr Finfit</span>
          </h1>
          <p className="max-w-3xl mx-auto text-base sm:text-lg text-slate-300 leading-relaxed font-light">
            We are a dedicated team of finance and tax professionals on a mission to make ITR filing, GST compliance, business registration, and financial management simple, affordable, and accessible for everyone across India.
          </p>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="py-12 bg-slate-900/60 border-b border-slate-800">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="glass-card p-6 rounded-2xl">
              <Users className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <div className="text-3xl font-extrabold font-mono text-white">10,000+</div>
              <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">Happy Clients</div>
            </div>
            <div className="glass-card p-6 rounded-2xl">
              <Briefcase className="w-8 h-8 text-indigo-400 mx-auto mb-2" />
              <div className="text-3xl font-extrabold font-mono text-white">31+</div>
              <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">Services Offered</div>
            </div>
            <div className="glass-card p-6 rounded-2xl">
              <Target className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <div className="text-3xl font-extrabold font-mono text-white">3</div>
              <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">Franchise Hubs</div>
            </div>
            <div className="glass-card p-6 rounded-2xl">
              <Award className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <div className="text-3xl font-extrabold font-mono text-white">99%</div>
              <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">Success Rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* Founder Section */}
      <section className="py-20 bg-slate-950 border-b border-slate-800">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            <div className="lg:col-span-5">
              <div className="glass-card rounded-3xl overflow-hidden p-3 border-blue-500/20 relative">
                <img 
                  src="/images/team-working.jpg" 
                  alt="Founder Md. Farid Akhtar" 
                  className="rounded-2xl w-full h-[420px] object-cover"
                />
                <div className="p-6 bg-slate-900/90 rounded-b-2xl mt-2 border-t border-slate-800">
                  <h3 className="text-2xl font-bold font-heading text-white">Md. Farid Akhtar</h3>
                  <p className="text-sm font-semibold text-blue-400">Founder &amp; Chief Executive Officer</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-semibold">
                <Star className="w-4 h-4" />
                <span>Meet the Founder</span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-white tracking-tight">
                A Mission to Make <span className="text-gradient-accent">Finance Simple</span>
              </h2>

              <div className="space-y-4 text-slate-300 text-base leading-relaxed">
                <p className="italic text-slate-200 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
                  "When I started my journey in the financial sector, I noticed a glaring problem: expert financial advice and essential services were largely inaccessible to everyday people and small business owners. The paperwork was too complex, and fees were opaque."
                </p>
                <p>
                  With a deep understanding of taxation, GST, and business laws, I founded <strong>Mr Finfit</strong> with one core philosophy: <span className="text-white font-bold">Financial compliance should never be a burden.</span>
                </p>
                <p>
                  Today, through our innovative physical Kiosk network and a dedicated team of CAs &amp; CS legal experts, we are bridging the gap. We bring premium, trustworthy, and affordable financial services right to your neighborhood.
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="py-20 bg-slate-900/30 border-b border-slate-800">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            <div className="glass-card rounded-3xl p-8 space-y-4 border-blue-500/20">
              <div className="h-12 w-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                <Eye className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-bold font-heading text-white">Our Vision</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                To be the most trusted and widespread financial services network in India — where every individual and business owner feels completely confident that their tax and compliance is handled in safe, expert hands.
              </p>
            </div>

            <div className="glass-card rounded-3xl p-8 space-y-4 border-indigo-500/20">
              <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-bold font-heading text-white">Our Mission</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                To provide complete, affordable, and hassle-free financial solutions that help people save time, save money, and scale their businesses with absolute compliance peace of mind.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="py-20 bg-slate-950">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-white tracking-tight">
              Our Core <span className="text-gradient-accent">Values</span>
            </h2>
            <p className="text-slate-400 text-base">
              The fundamental principles that guide our everyday service to thousands of clients.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-card p-6 rounded-2xl space-y-3">
              <ShieldCheck className="w-8 h-8 text-blue-400" />
              <h3 className="text-lg font-bold text-white">100% Transparency</h3>
              <p className="text-xs text-slate-400">No hidden costs, no confusing jargon. Clear communication and upfront honest pricing.</p>
            </div>
            <div className="glass-card p-6 rounded-2xl space-y-3">
              <IndianRupee className="w-8 h-8 text-emerald-400" />
              <h3 className="text-lg font-bold text-white">Affordability</h3>
              <p className="text-xs text-slate-400">Quality tax &amp; registration services at fair prices suited for individuals and MSMEs.</p>
            </div>
            <div className="glass-card p-6 rounded-2xl space-y-3">
              <Clock className="w-8 h-8 text-amber-400" />
              <h3 className="text-lg font-bold text-white">Speed &amp; Accuracy</h3>
              <p className="text-xs text-slate-400">Fast document processing so you never miss government portal deadlines or face fines.</p>
            </div>
          </div>

        </div>
      </section>

    </div>
  );
}
