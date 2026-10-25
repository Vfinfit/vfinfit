import React, { useState } from 'react';
import { X, PhoneCall, CheckCircle2, Clock, User, Phone, Mail, Shield } from 'lucide-react';
import { submitCallbackLead } from '../services/leadService';

export default function CallbackModal({ isOpen, onClose }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('GST Compliance & Filing');
  const [preferredTime, setPreferredTime] = useState('Immediate (Within 15 mins)');
  const [consent, setConsent] = useState(true);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await submitCallbackLead({ name, email, phone, topic, preferredTime, consent });
    } catch (err) {
      setError(err.message || 'We could not save your request. Please try again.');
      setLoading(false);
      return;
    }

    setLoading(false);
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setName('');
      setEmail('');
      setPhone('');
      onClose();
    }, 2800);
  };

  const handleClose = () => {
    setError('');
    setSubmitted(false);
    setName('');
    setEmail('');
    setPhone('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      
      {/* Modal Card */}
      <div 
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden text-slate-900 animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Head */}
        <div className="px-6 py-4 bg-[#1D24AB] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-yellow-300 flex items-center justify-center text-[#1D24AB]">
              <PhoneCall className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold font-bai tracking-tight leading-tight">
                Request a Call Back
              </h3>
              <span className="text-[11px] text-blue-100 block mt-0.5">
                Speak directly with a dedicated vFINFIT compliance advisor
              </span>
            </div>
          </div>
          <button 
            onClick={handleClose}
            className="p-1 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          
          {submitted ? (
            <div className="py-8 text-center space-y-3 animate-fadeIn">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-base font-bold text-slate-900 font-bai">Call Back Requested!</h4>
              <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                Thank you, <strong>{name}</strong>. We have received your request to call <strong>{phone}</strong>. Your preferred time is {preferredTime.toLowerCase()}.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {error && <p role="alert" className="text-sm text-red-700 bg-red-50 rounded-lg p-3">{error}</p>}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  FULL NAME *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ananya Sharma"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1D24AB] focus:bg-white transition-all font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  EMAIL ADDRESS (OPTIONAL)
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1D24AB] focus:bg-white transition-all font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  PHONE NUMBER *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1D24AB] focus:bg-white transition-all font-medium font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  SERVICE / TOPIC OF INQUIRY
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#1D24AB] focus:bg-white transition-all font-medium cursor-pointer"
                >
                  <option value="GST Compliance & Filing">GST Compliance &amp; Monthly Returns</option>
                  <option value="Income Tax & ITR Filing">Income Tax &amp; Corporate ITR Filing</option>
                  <option value="Business Compliance & MCA">Business Compliance (ROC, MCA, Annual Returns)</option>
                  <option value="Startup Services & Registration">Startup Services &amp; Company Registration</option>
                  <option value="Audit & Assurance Support">Audit &amp; Statutory Assurance</option>
                  <option value="Payroll & TDS Services">Payroll Management &amp; TDS Filings</option>
                  <option value="General Consultation">General Financial Consultation</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  PREFERRED TIME FOR CALL
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <select
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#1D24AB] focus:bg-white transition-all font-medium cursor-pointer"
                  >
                    <option value="Immediate (Within 15 mins)">Immediate (Within 15 mins)</option>
                    <option value="Morning (9:00 AM - 12:00 PM)">Morning (9:00 AM - 12:00 PM)</option>
                    <option value="Afternoon (12:00 PM - 4:00 PM)">Afternoon (12:00 PM - 4:00 PM)</option>
                    <option value="Evening (4:00 PM - 8:00 PM)">Evening (4:00 PM - 8:00 PM)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                  <input
                    type="checkbox"
                    name="consent"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    required
                    className="rounded border-slate-300 text-[#1D24AB] focus:ring-[#1D24AB]"
                  />
                  <span>I agree to be contacted about this enquiry.</span>
                </label>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-[#FFFF00] hover:bg-yellow-300 text-[#1D24AB] text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                >
                  <PhoneCall className="w-4 h-4 text-[#1D24AB]" />
                  <span>{loading ? 'Submitting Request…' : 'Get a Call Back Now'}</span>
                </button>
              </div>

              <div className="pt-2 text-center">
                <span className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5 font-medium">
                  <Shield className="w-3 h-3 text-[#1D24AB]" /> 100% Confidential • Transparent &amp; Reliable Support
                </span>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
