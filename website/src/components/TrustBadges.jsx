import React from 'react';
import { Shield, Building2, Award, CheckCircle } from 'lucide-react';

export default function TrustBadges() {
  return (
    <section className="py-10 bg-slate-900/60 border-b border-slate-800/80">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-slate-800/80">
          
          <div className="flex items-center gap-4 pt-4 md:pt-0 justify-start md:justify-center">
            <div className="h-12 w-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-white text-base">Govt. Authorized</h3>
              <p className="text-xs text-slate-400">Licensed Tax & Registration Professionals</p>
            </div>
          </div>

          <div className="flex items-center gap-4 pt-4 md:pt-0 justify-start md:justify-center md:pl-6">
            <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-white text-base">Established Firm</h3>
              <p className="text-xs text-slate-400">Serving Businesses & Individuals Since 2018</p>
            </div>
          </div>

          <div className="flex items-center gap-4 pt-4 md:pt-0 justify-start md:justify-center md:pl-6">
            <div className="h-12 w-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-white text-base">ISO 9001:2015</h3>
              <p className="text-xs text-slate-400">Certified Quality Management Standards</p>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
