import React, { useState } from 'react';
import ServiceCatalog from '../components/ServiceCatalog';
import { Shield, CheckCircle, ArrowRight, HelpCircle, PhoneCall, Sparkles } from 'lucide-react';

export default function ServicesPage() {
  const [selectedService, setSelectedService] = useState(null);

  const faqs = [
    {
      q: "What documents do I need to file my ITR?",
      a: "You need Form 16 (from employer), PAN Card, Aadhaar Card, Bank account statements, and investment details (like 80C, 80D Mediclaim)."
    },
    {
      q: "How fast is GST Registration processed?",
      a: "Once you submit your documents at our kiosk or online, GST registration is typically granted within 3 to 7 working days by the GST portal."
    },
    {
      q: "Can I get assistance if I receive an Income Tax Notice?",
      a: "Yes! Our experienced CAs analyze your notice, prepare accurate response drafts, and submit official replies on the Income Tax E-filing portal."
    },
    {
      q: "What is the physical Kiosk franchise model?",
      a: "Our Kiosk model allows local partners to provide physical document scanning and intake for clients, which are then processed by our central CA team."
    }
  ];

  return (
    <div className="bg-slate-950 text-slate-100 min-h-screen">
      
      {/* Header Banner */}
      <section className="py-20 lg:py-24 bg-slate-950 border-b border-slate-800 relative">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1 text-xs font-semibold text-blue-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>31+ TAX & COMPLIANCE SOLUTIONS</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold font-heading text-white tracking-tight">
            Our <span className="text-gradient-accent">Services &amp; Pricing</span>
          </h1>
          <p className="max-w-2xl mx-auto text-base text-slate-300">
            Browse our full catalogue of individual ITR e-filing, GST registrations, company incorporation, and accounting solutions.
          </p>
        </div>
      </section>

      {/* Main Service Catalogue */}
      <ServiceCatalog />

      {/* FAQ Section */}
      <section className="py-20 bg-slate-900/40 border-b border-slate-800">
        <div className="container mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-bold font-heading text-white">Frequently Asked Questions</h2>
            <p className="text-sm text-slate-400">Everything you need to know about our services &amp; filing process.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {faqs.map((faq, idx) => (
              <div key={idx} className="glass-card p-6 rounded-2xl space-y-3">
                <div className="flex items-start gap-3">
                  <HelpCircle className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <h3 className="font-bold text-white text-base">{faq.q}</h3>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed pl-8">{faq.a}</p>
              </div>
            ))}
          </div>

          {/* Quick Helpline Box */}
          <div className="p-8 rounded-3xl bg-gradient-to-r from-blue-900/60 to-indigo-900/60 border border-blue-500/30 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-xl font-bold text-white mb-1">Need custom business compliance support?</h3>
              <p className="text-xs text-slate-300">Speak directly with our senior Tax Consultants and Chartered Accountants.</p>
            </div>
            <a 
              href="tel:+919155790032" 
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 font-bold text-white hover:bg-blue-500 transition-colors shrink-0 shadow-lg"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Call +91 91557 90032</span>
            </a>
          </div>

        </div>
      </section>

    </div>
  );
}
