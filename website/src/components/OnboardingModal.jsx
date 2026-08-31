import React, { useState } from 'react';
import { ShieldCheck, Lock, CheckCircle2, ArrowRight, X, Building, CreditCard, Award } from 'lucide-react';

export default function OnboardingModal({ isOpen, onClose, selectedProduct = 'Personal Tax & Vault' }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    accountType: 'individual',
    agreeToTerms: false
  });
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleNext = (e) => {
    e.preventDefault();
    if (step < 3) {
      setStep(step + 1);
    } else {
      setSubmitted(true);
    }
  };

  const resetModal = () => {
    setStep(1);
    setSubmitted(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden text-slate-900">
        
        {/* Header with cropped logo */}
        <div className="p-6 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="Vfinfit Logo"
              className="w-10 h-10 rounded-full object-cover border border-slate-300 shadow-sm"
            />
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                Insured Account Onboarding
              </span>
              <h3 className="text-base font-bold text-slate-900">Create Your Vfinfit Vault</h3>
            </div>
          </div>
          <button onClick={resetModal} className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-200 h-1 flex">
          <div className={`h-full bg-emerald-500 transition-all duration-300 ${step === 1 ? 'w-1/3' : step === 2 ? 'w-2/3' : 'w-full'}`} />
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {!submitted ? (
            <form onSubmit={handleNext} className="space-y-4">
              
              {step === 1 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-xs text-emerald-800 font-medium">
                    <Award className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>Selected Plan: <strong className="text-slate-900">{selectedProduct}</strong> (Includes $250k / £85k deposit protection).</span>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1.5">Full Legal Name</label>
                    <input
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                      placeholder="e.g. Alexander Wright / Priya Sharma"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white font-medium"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1.5">Email Address</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      placeholder="alex@example.com"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white font-medium"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setFormData({...formData, accountType: 'individual'})}
                      className={`p-3 rounded-xl border text-left text-xs transition-all ${
                        formData.accountType === 'individual'
                          ? 'bg-blue-50 border-blue-500 text-blue-900 shadow-sm'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span className="font-bold block text-slate-900">Individual Taxpayer</span>
                      <span className="text-[10px] text-slate-500 font-medium">Personal returns & high-yield savings</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({...formData, accountType: 'business'})}
                      className={`p-3 rounded-xl border text-left text-xs transition-all ${
                        formData.accountType === 'business'
                          ? 'bg-blue-50 border-blue-500 text-blue-900 shadow-sm'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span className="font-bold block text-slate-900">MSME / Enterprise</span>
                      <span className="text-[10px] text-slate-500 font-medium">GST, ROC & Corporate Treasury</span>
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4 animate-fadeIn">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">Step 2: Security & Protection Verification</h4>
                  
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                    <div className="flex items-center gap-3 text-xs text-slate-700 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span>Ring-Fenced Statutory Escrow Account Setup</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-700 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span>DICGC Statutory Deposit Protection Confirmation</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-700 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span>Zero-Knowledge Encryption for Document Storage (DPDP Act)</span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1.5">Mobile Phone (For 2FA Biometric Auth)</label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white font-medium"
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4 animate-fadeIn">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">Step 3: Required Risk & Regulatory Acknowledgement</h4>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-2 text-slate-700 leading-relaxed">
                    <p className="font-bold text-slate-900">Trust & Risk Transparency Confirmation:</p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-600 text-[11px]">
                      <li>Deposits are custodied with Scheduled Commercial Banks (HDFC Bank / ICICI Bank / SBI).</li>
                      <li>Vfinfit guarantees 0.00% hidden platform fees.</li>
                      <li>Capital in yield products carries sovereign backing; principal deposit protection rules apply up to regulatory limits.</li>
                    </ul>
                  </div>

                  <label className="flex items-start gap-2 text-xs text-slate-700 font-medium cursor-pointer pt-2">
                    <input
                      type="checkbox"
                      required
                      checked={formData.agreeToTerms}
                      onChange={(e) => setFormData({...formData, agreeToTerms: e.target.checked})}
                      className="mt-0.5 rounded border-slate-300 bg-slate-50 text-emerald-600 focus:ring-0"
                    />
                    <span>I acknowledge the regulatory risk disclosures and zero hidden fee policy for my Vfinfit account.</span>
                  </label>
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep(step - 1)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900"
                  >
                    Back
                  </button>
                ) : (
                  <div />
                )}

                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-sm transition-all"
                >
                  {step === 3 ? 'Confirm & Activate Vault' : 'Next Step'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          ) : (
            <div className="text-center py-8 space-y-4 animate-fadeIn">
              <div className="w-16 h-16 bg-emerald-100 border border-emerald-300 rounded-full flex items-center justify-center text-emerald-700 mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Vault Provisioning Initiated!</h3>
              <p className="text-xs text-slate-600 max-w-sm mx-auto">
                Thank you, <strong className="text-slate-900">{formData.fullName}</strong>. Your Vfinfit account reference code <span className="font-mono font-bold text-emerald-700">#VF-2026-8842</span> has been registered under statutory trust protection.
              </p>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500 max-w-xs mx-auto font-medium">
                A verification link and deposit protection certificate have been sent to <span className="text-slate-900 font-bold">{formData.email}</span>.
              </div>

              <button
                onClick={resetModal}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-colors shadow-sm"
              >
                Return to Dashboard Overview
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
