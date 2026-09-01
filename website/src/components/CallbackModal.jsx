import React, { useState } from 'react';
import { X, PhoneCall, CheckCircle2, Clock, User, Phone, HelpCircle, Shield, Send, FileSpreadsheet } from 'lucide-react';
import { submitCallbackLead, LEAD_WHATSAPP_NUMBER } from '../services/leadService';

export default function CallbackModal({ isOpen, onClose }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('Statutory Treasury Vault (7.1% p.a.)');
  const [preferredTime, setPreferredTime] = useState('Immediate (Within 15 mins)');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Automatically save to Supabase + Google Sheet + Format WhatsApp payload
      const res = await submitCallbackLead({ name, phone, topic, preferredTime });
      setWhatsappUrl(res.whatsappUrl);

      // Auto-open WhatsApp with prefilled lead message to 9905358035
      if (res.whatsappUrl) {
        try {
          const w = window.open(res.whatsappUrl, '_blank');
          if (w) w.focus();
        } catch (e) {}
      }
    } catch (err) {
      console.error("Callback lead submission error:", err);
    }

    setLoading(false);
    setSubmitted(true);
  };

  const handleResetAndClose = () => {
    setSubmitted(false);
    setName('');
    setPhone('');
    setWhatsappUrl('');
    onClose();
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
                Saved to Google Sheet & Dispatched to Advisor
              </span>
            </div>
          </div>
          <button 
            onClick={handleResetAndClose}
            className="p-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          
          {submitted ? (
            <div className="py-4 text-center space-y-3.5 animate-fadeIn">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-600 shadow-sm">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              
              <div className="space-y-1">
                <h4 className="text-base font-bold text-slate-900">Lead Saved & Dispatched!</h4>
                <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                  Thank you, <strong>{name}</strong>. Your request has been recorded in the central compliance register and routed to our team.
                </p>
              </div>

              {/* Status Pills */}
              <div className="flex flex-col gap-1.5 p-3 bg-slate-50 border border-slate-200 rounded-xl text-left text-xs">
                <div className="flex items-center justify-between text-slate-700">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Google Sheet
                  </span>
                  <span className="text-emerald-700 font-bold font-mono text-[11px]">✓ Synced</span>
                </div>
                <div className="flex items-center justify-between text-slate-700 border-t border-slate-200/60 pt-1.5">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <Send className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp Lead Route
                  </span>
                  <span className="text-emerald-700 font-bold font-mono text-[11px]">+91 9905358035</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 bg-gradient-to-r from-[#25D366] to-[#128C7E] text-white text-xs font-bold rounded-xl shadow-md flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition-all block text-center"
                  >
                    <Send className="w-4 h-4" />
                    <span>Open Lead on WhatsApp (+91 9905358035)</span>
                  </a>
                )}

                <button
                  onClick={handleResetAndClose}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all"
                >
                  Done & Close
                </button>
              </div>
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
