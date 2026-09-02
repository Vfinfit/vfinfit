import React, { useState } from 'react';
import { Send, Mail, Phone, MapPin } from 'lucide-react';
import SpecularButton from '../components/SpecularButton';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-20 px-4 text-slate-900">
      <div className="w-full max-w-md space-y-8 bg-white border border-slate-200 p-8 rounded-3xl shadow-lg">
        
        {/* Contact 7 — Narrow centered form with serif headline */}
        <div className="text-center space-y-3">
          <div className="flex justify-center mb-2">
            <img src="/logo.jpg" alt="Vfinfit" className="w-10 h-10 rounded-full object-cover border border-slate-300 shadow-sm" />
          </div>
          <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>
            Get in touch
          </h1>
          <p className="text-sm text-slate-600 font-medium">
            Have a regulatory question or need compliance support? Our team responds within 24 hours.
          </p>
        </div>

        {!sent ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your full name"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Subject</label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="e.g. Regulatory verification request"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Message</label>
              <textarea
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Tell us how we can help..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all resize-none font-medium"
              />
            </div>

            <SpecularButton
              size="lg"
              radius={14}
              baseColor="#1d54f7"
              textColor="#ffffff"
              lineColor="#3b78ff"
              intensity={1}
              shineSize={12}
              className="w-full"
              type="submit"
            >
              <Send className="w-4 h-4" />
              Send Message
            </SpecularButton>
          </form>
        ) : (
          <div className="text-center py-12 space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-700 text-2xl font-bold">
              ✓
            </div>
            <h3 className="text-xl font-bold text-slate-900">Message Sent</h3>
            <p className="text-sm text-slate-600 font-medium">Our compliance team will respond within 24 hours.</p>
          </div>
        )}

        {/* Contact details */}
        <div className="flex flex-col items-center gap-3 pt-6 border-t border-slate-100 text-xs text-slate-600 font-medium">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-blue-600" />
            <a href="mailto:support@vfinfit.com" className="hover:text-blue-600 transition-colors">support@vfinfit.com</a>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-emerald-600" />
            <a href="https://wa.me/919155790632" target="_blank" rel="noopener noreferrer" className="hover:text-emerald-600 transition-colors">+91 9155790632 (WhatsApp Support)</a>
          </div>
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-pink-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
            </svg>
            <a href="https://www.instagram.com/vfinfit?utm_source=ig_web_button_share_sheet&igsi=ZDNlZDc0MzIxNw==" target="_blank" rel="noopener noreferrer" className="text-pink-600 hover:text-pink-700 font-bold transition-colors">@vfinfit on Instagram</a>
          </div>
          <div className="flex items-center gap-2 text-slate-500">
            <MapPin className="w-4 h-4 text-blue-600" />
            <span>Kolkata &amp; Patna, India</span>
          </div>
        </div>
      </div>
    </div>
  );
}
