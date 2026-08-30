import React from 'react';
import { Timeline } from './ui/timeline';
import { CheckCircle2, ShieldCheck, ArrowRight, FileText, Building2, TrendingUp, Users } from 'lucide-react';
import SpecularButton from './SpecularButton';

export default function ServicesTimeline({ onOpenOnboarding, setActivePage }) {
  const data = [
    {
      title: "01. Individual Tax & Filings",
      content: (
        <div className="space-y-6">
          <p className="text-slate-700 text-sm md:text-base font-medium leading-relaxed">
            Fast, compliant income tax return filing across all forms (ITR-1 through ITR-4) with automated 26AS/AIS reconciliation, FinBot AI error checks, and complimentary notice defense.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md">
                  All ITR Forms
                </span>
                <span className="text-base font-bold text-emerald-700 font-cursive">₹1,499</span>
              </div>
              <h4 className="text-base font-black text-slate-900">ITR-1 to ITR-4 Filing</h4>
              <p className="text-xs text-slate-600 font-medium">Expert-prepared returns with CA oversight. Includes salary, house property, business income, and capital gains.</p>
              <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-700 font-medium">
                <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Free Notice Defense</div>
                <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Instant Acknowledgment</div>
              </div>
              <SpecularButton
                size="sm"
                radius={10}
                baseColor="#0f172a"
                textColor="#ffffff"
                className="w-full mt-2"
                onClick={() => onOpenOnboarding ? onOpenOnboarding('ITR Filing') : setActivePage('auth')}
              >
                File ITR Now <ArrowRight className="w-3.5 h-3.5" />
              </SpecularButton>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                  TDS Recovery
                </span>
                <span className="text-base font-bold text-emerald-700 font-cursive">₹999</span>
              </div>
              <h4 className="text-base font-black text-slate-900">TDS Excess Refund Claims</h4>
              <p className="text-xs text-slate-600 font-medium">Automated detection of excess tax deducted by employers, banks, and clients with 14-day refund turnaround.</p>
              <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-700 font-medium">
                <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Direct Bank Credit</div>
                <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Automated 26AS Scan</div>
              </div>
              <SpecularButton
                size="sm"
                radius={10}
                baseColor="#059669"
                textColor="#ffffff"
                className="w-full mt-2"
                onClick={() => onOpenOnboarding ? onOpenOnboarding('TDS Refund') : setActivePage('auth')}
              >
                Claim Refund <ArrowRight className="w-3.5 h-3.5" />
              </SpecularButton>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <img
              src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6e?w=800&auto=format&fit=crop"
              alt="Tax calculations"
              className="rounded-xl object-cover h-28 md:h-44 w-full shadow-sm border border-slate-200"
            />
            <img
              src="https://images.unsplash.com/photo-1450133064473-71024230f91b?w=800&auto=format&fit=crop"
              alt="Tax compliance documents"
              className="rounded-xl object-cover h-28 md:h-44 w-full shadow-sm border border-slate-200"
            />
          </div>
        </div>
      ),
    },
    {
      title: "02. MSME & GST Compliance",
      content: (
        <div className="space-y-6">
          <p className="text-slate-700 text-sm md:text-base font-medium leading-relaxed">
            Seamless monthly and quarterly GST filings with automated GSTR-2B Input Tax Credit (ITC) reconciliation, E-way bill generation, and zero late-fee penalty assurance.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md">
                  GST Returns
                </span>
                <span className="text-base font-bold text-emerald-700 font-cursive">₹2,999/mo</span>
              </div>
              <h4 className="text-base font-black text-slate-900">GSTR-1 & GSTR-3B Monthly</h4>
              <p className="text-xs text-slate-600 font-medium">Complete sales & purchase ledger reconciliation, ITC optimization, and error-free tax liability computation.</p>
              <SpecularButton
                size="sm"
                radius={10}
                baseColor="#0f172a"
                textColor="#ffffff"
                className="w-full mt-2"
                onClick={() => onOpenOnboarding ? onOpenOnboarding('GST Return Filing') : setActivePage('auth')}
              >
                Start GST Filing <ArrowRight className="w-3.5 h-3.5" />
              </SpecularButton>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md">
                  Corporate MCA
                </span>
                <span className="text-base font-bold text-emerald-700 font-cursive">₹4,999</span>
              </div>
              <h4 className="text-base font-black text-slate-900">ROC Annual Compliance</h4>
              <p className="text-xs text-slate-600 font-medium">AOC-4, MGT-7, Director KYC (DIR-3), and board resolution drafting to keep your company in good standing.</p>
              <SpecularButton
                size="sm"
                radius={10}
                baseColor="#0f172a"
                textColor="#ffffff"
                className="w-full mt-2"
                onClick={() => onOpenOnboarding ? onOpenOnboarding('ROC Compliance') : setActivePage('auth')}
              >
                File ROC Returns <ArrowRight className="w-3.5 h-3.5" />
              </SpecularButton>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <img
              src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop"
              alt="Business analytics and GST"
              className="rounded-xl object-cover h-28 md:h-44 w-full shadow-sm border border-slate-200"
            />
            <img
              src="https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=800&auto=format&fit=crop"
              alt="Corporate meeting and compliance"
              className="rounded-xl object-cover h-28 md:h-44 w-full shadow-sm border border-slate-200"
            />
          </div>
        </div>
      ),
    },
    {
      title: "03. Company Incorporation",
      content: (
        <div className="space-y-6">
          <p className="text-slate-700 text-sm md:text-base font-medium leading-relaxed">
            Turn your business vision into a registered corporate entity in under 7 days. Complete legal documentation, MCA certificate, digital signatures, and PAN/TAN creation.
          </p>

          <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-800 bg-white px-3 py-1 rounded-full shadow-sm">
                Full Incorporation Package
              </span>
              <span className="text-xl font-black text-slate-900 font-cursive">₹9,999 All-Inclusive</span>
            </div>
            <h4 className="text-xl font-black text-slate-900">Private Limited, OPC & LLP Incorporation</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 font-medium">
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> RUN Name Approval</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> SPICe+ Part A & B Filings</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> DSC & Director DIN</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> MOA / AOA Drafting</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> PAN / TAN Allotment</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Free Zero-Balance Bank Account</div>
            </div>
            <SpecularButton
              size="md"
              radius={12}
              baseColor="#1d54f7"
              textColor="#ffffff"
              className="w-full mt-2"
              onClick={() => onOpenOnboarding ? onOpenOnboarding('Company Incorporation') : setActivePage('auth')}
            >
              Start Company Incorporation <ArrowRight className="w-4 h-4" />
            </SpecularButton>
          </div>
        </div>
      ),
    },
    {
      title: "04. Insured Treasury & Yield",
      content: (
        <div className="space-y-6">
          <p className="text-slate-700 text-sm md:text-base font-medium leading-relaxed">
            Statutory ring-fenced savings and sovereign yield instruments with statutory DICGC deposit protection up to ₹50 Lakh at Indian Scheduled Commercial Banks.
          </p>

          <div className="p-6 bg-white border-2 border-emerald-500/30 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
                7.1% p.a. Yield
              </span>
              <span className="text-sm font-bold text-slate-500">From ₹10,000</span>
            </div>
            <h4 className="text-xl font-black text-slate-900">Sovereign T-Bill Backed Cash Vault</h4>
            <p className="text-xs text-slate-600 font-medium">
              Funds are held legally off-balance-sheet at HDFC Bank, ICICI Bank, and SBI under Indian Trusts Act rules. Zero corporate contagion risk.
            </p>
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-center">
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <div className="text-[10px] text-slate-500 font-bold">DICGC PROTECTION</div>
                <div className="text-sm font-black text-emerald-700 font-cursive">₹50,00,000</div>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <div className="text-[10px] text-slate-500 font-bold">CUSTODY FEES</div>
                <div className="text-sm font-black text-emerald-700 font-cursive">₹0.00</div>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <div className="text-[10px] text-slate-500 font-bold">SOLVENCY</div>
                <div className="text-sm font-black text-blue-700 font-cursive">100.2%</div>
              </div>
            </div>
            <SpecularButton
              size="md"
              radius={12}
              baseColor="#059669"
              textColor="#ffffff"
              className="w-full mt-2"
              onClick={() => onOpenOnboarding ? onOpenOnboarding('Treasury Vault') : setActivePage('auth')}
            >
              Open Insured Vault <ArrowRight className="w-4 h-4" />
            </SpecularButton>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="w-full bg-transparent border-y border-slate-200/60">
      <Timeline
        data={data}
        title="Vfinfit Complete Service Directory"
        description="Follow our structured timeline of tax filing, business compliance, company incorporation, and FDIC/FSCS insured treasury services."
      />
    </div>
  );
}
