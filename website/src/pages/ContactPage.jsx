import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send, MessageCircle, Clock, CheckCircle2 } from 'lucide-react';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    service: 'ITR Return Filing',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="bg-slate-950 text-slate-100 min-h-screen">
      
      {/* Contact Hero Banner */}
      <section className="py-20 lg:py-24 bg-slate-950 border-b border-slate-800 text-center space-y-4">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1 text-xs font-semibold text-blue-300">
            <Phone className="w-3.5 h-3.5" />
            <span>24/7 CLIENT SUPPORT</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold font-heading text-white tracking-tight">
            Get in Touch with <span className="text-gradient-accent">Mr Finfit</span>
          </h1>
          <p className="max-w-2xl mx-auto text-base text-slate-300">
            Have questions about tax filing, GST registration, or kiosk franchise options? Reach out to our CA desk.
          </p>
        </div>
      </section>

      {/* Main Form & Contact Info */}
      <section className="py-20 bg-slate-950">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            
            {/* Left Contact Information & WhatsApp */}
            <div className="lg:col-span-5 space-y-8">
              
              <div className="glass-card p-8 rounded-3xl space-y-6">
                <h3 className="text-2xl font-bold font-heading text-white">Direct Contacts</h3>
                
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                      <Phone className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-mono uppercase text-slate-400">Phone Helpline</div>
                      <a href="tel:+919155790032" className="text-base font-bold text-white hover:text-blue-400 transition-colors">
                        +91 91557 90032
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-mono uppercase text-slate-400">Email Support</div>
                      <a href="mailto:finfitmr@gmail.com" className="text-base font-bold text-white hover:text-blue-400 transition-colors">
                        finfitmr@gmail.com
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-mono uppercase text-slate-400">Working Hours</div>
                      <div className="text-sm font-semibold text-white">Mon - Sat: 9:30 AM - 7:00 PM IST</div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800">
                  <a 
                    href="https://wa.me/919155790032" 
                    target="_blank" 
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg transition-all"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>Chat Instantly on WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Physical Office Hubs */}
              <div className="glass-card p-8 rounded-3xl space-y-4">
                <h4 className="text-lg font-bold text-white font-heading">Head Office Address</h4>
                <p className="flex items-start gap-3 text-xs text-slate-300 leading-relaxed">
                  <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Shop #14, 5th Floor, Maurya Lok Complex, Block C, Patna, Bihar 800001</span>
                </p>
                <p className="text-[11px] text-slate-400 font-mono">
                  Additional Kiosk Franchise Hubs in Connaught Place (Delhi) &amp; Indiranagar (Bengaluru).
                </p>
              </div>

            </div>

            {/* Right Contact Form */}
            <div className="lg:col-span-7">
              <div className="glass-card p-8 sm:p-10 rounded-3xl border-blue-500/20 space-y-6">
                <div>
                  <h3 className="text-2xl font-bold font-heading text-white mb-1">Send Us a Message</h3>
                  <p className="text-xs text-slate-400">Fill out your details and our CA team will get back to you within 2 hours.</p>
                </div>

                {submitted ? (
                  <div className="p-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
                    <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                    <h4 className="text-xl font-bold text-white">Thank You!</h4>
                    <p className="text-xs text-slate-300">Your query has been submitted. Our tax consultant will call you shortly.</p>
                    <button 
                      onClick={() => setSubmitted(false)} 
                      className="mt-4 text-xs font-semibold text-blue-400 underline"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-mono font-medium text-slate-300 mb-1">Your Name</label>
                        <input 
                          type="text"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({...formData, name: e.target.value})}
                          placeholder="e.g. Rahul Kumar"
                          className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-mono font-medium text-slate-300 mb-1">Phone Number</label>
                        <input 
                          type="tel"
                          required
                          value={formData.phone}
                          onChange={(e) => setFormData({...formData, phone: e.target.value})}
                          placeholder="+91 98765 43210"
                          className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-mono font-medium text-slate-300 mb-1">Email Address</label>
                        <input 
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({...formData, email: e.target.value})}
                          placeholder="rahul@example.com"
                          className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-mono font-medium text-slate-300 mb-1">Service Required</label>
                        <select 
                          value={formData.service}
                          onChange={(e) => setFormData({...formData, service: e.target.value})}
                          className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500"
                        >
                          <option value="ITR Return Filing">ITR Return Filing</option>
                          <option value="GST Registration & Filing">GST Registration &amp; Filing</option>
                          <option value="MSME Udyam Registration">MSME Udyam Registration</option>
                          <option value="Company Incorporation">Company Incorporation</option>
                          <option value="Trademark Registration">Trademark Registration</option>
                          <option value="Kiosk Franchise Query">Kiosk Franchise Query</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-mono font-medium text-slate-300 mb-1">How can we help you?</label>
                      <textarea 
                        rows={4}
                        required
                        value={formData.message}
                        onChange={(e) => setFormData({...formData, message: e.target.value})}
                        placeholder="Write your requirement or details here..."
                        className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 resize-none"
                      />
                    </div>

                    <button 
                      type="submit"
                      className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-base shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      <span>Submit Query to CA Team</span>
                    </button>
                  </form>
                )}

              </div>
            </div>

          </div>
        </div>
      </section>

    </div>
  );
}
