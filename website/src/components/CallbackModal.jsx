import React, { useState } from 'react';
import { X, PhoneCall, CheckCircle2, Clock, User, Phone, HelpCircle, Shield } from 'lucide-react';
import { supabase } from '../services/supabaseAuth';

export default function CallbackModal({ isOpen, onClose }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('Statutory Treasury Vault (7.1% p.a.)');
  const [preferredTime, setPreferredTime] = useState('Immediate (Within 15 mins)');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const notifId = crypto.randomUUID();
      const { error } = await supabase.from("notification").insert({
        id: notifId,
        title: "New Call Back Request",
        message: `${name} (${phone}) requested a call back regarding "${topic}". Preference: ${preferredTime}.`,
        type: "CALLBACK_REQUEST",
        is_read: false,
        updated_at: new Date().toISOString()
      });

      if (error) {
        console.error("Callback notification insert failed:", error);
      }
    } catch (err) {
      console.error("Callback notification insert exception:", err);
    }

    setLoading(false);
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setName('');
      setPhone('');
      onClose();
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      
      {/* Modal Card */}
      <div 
        className="w-full max-w-md bg-white border border-slate-300 rounded-2xl shadow-2xl overflow-hidden text-slate-900 animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Head */}
        <div className="px-6 py-4 bg-[#EDF1F6] border-b border-[#D7DCE3] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-700">
              <PhoneCall className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold text-[#13294B] tracking-tight leading-tight">
                Request a Call Back
              </h3>
              <span className="text-[11px] font-medium text-[#6B7686] block mt-0.5">
                Speak directly with a licensed fiduciary advisor
              </span>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-colors cursor-pointer"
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
              <h4 className="text-base font-bold text-slate-900">Call Back Requested!</h4>
              <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                Thank you, <strong>{name}</strong>. A Vfinfit fiduciary specialist will reach out to <strong>{phone}</strong> {preferredTime.toLowerCase()}.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  FULL NAME
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ananya Sharma"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#13294B] focus:bg-white transition-all font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  PHONE NUMBER
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#13294B] focus:bg-white transition-all font-medium font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  TOPIC OF INQUIRY
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#13294B] focus:bg-white transition-all font-medium cursor-pointer"
                >
                  <option value="Statutory Treasury Vault (7.1% p.a.)">Statutory Treasury Vault (7.1% p.a.)</option>
                  <option value="Tax & ITR Filing Support">Tax & ITR Filing Support (AY 2026-27)</option>
                  <option value="Deposit Protection & Bank Escrow">Deposit Protection & Bank Escrow (DICGC)</option>
                  <option value="Regulatory Licensing & Verification">Regulatory Licensing & Verification (MCA/CBDT)</option>
                  <option value="MSME & Corporate Compliance">MSME & Corporate Compliance (GST/ROC)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  PREFERRED CALL TIME
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <select
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#13294B] focus:bg-white transition-all font-medium cursor-pointer"
                  >
                    <option value="Immediate (Within 15 mins)">Immediate (Within 15 mins)</option>
                    <option value="Morning (9:00 AM - 12:00 PM)">Morning (9:00 AM - 12:00 PM)</option>
                    <option value="Afternoon (12:00 PM - 4:00 PM)">Afternoon (12:00 PM - 4:00 PM)</option>
                    <option value="Evening (4:00 PM - 8:00 PM)">Evening (4:00 PM - 8:00 PM)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-[#13294B] hover:bg-[#0B1A33] text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                >
                  <PhoneCall className="w-4 h-4 text-emerald-400" />
                  <span>{loading ? 'Submitting Request…' : 'Get a Call Back Now'}</span>
                </button>
              </div>

              <div className="pt-2 text-center">
                <span className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5 font-medium">
                  <Shield className="w-3 h-3 text-emerald-600" /> 100% Confidential • Zero Spam Guarantee
                </span>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
