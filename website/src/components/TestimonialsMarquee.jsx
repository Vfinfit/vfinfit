import React from 'react';
import { Star } from 'lucide-react';
import { CTAButton } from './ui/button';

export default function TestimonialsMarquee({ onNavigate }) {
  const row1Testimonials = [
    {
      name: "Rajesh Kumar",
      role: "Business Owner, TechLogistics",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      fallbackAvatar: "https://ui-avatars.com/api/?name=Rajesh+Kumar&background=1d24ab&color=fff",
      quote: "VFinfit transformed our annual tax filing process. What used to take weeks of headache now happens seamlessly. Their compliance experts are truly world-class."
    },
    {
      name: "Priya Sharma",
      role: "Founder, Zephyr Health",
      avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
      fallbackAvatar: "https://ui-avatars.com/api/?name=Priya+Sharma&background=1d24ab&color=fff",
      quote: "As a startup founder, financial clarity is everything. VFinfit provided the strategic advice we needed during our Series A funding round. Highly recommended!"
    },
    {
      name: "Amit Patel",
      role: "Finance Manager, Patel Retail",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
      fallbackAvatar: "https://ui-avatars.com/api/?name=Amit+Patel&background=1d24ab&color=fff",
      quote: "Managing GST compliance for multiple retail outlets was a nightmare until we partnered with VFinfit. Their automated alerts and expert filing are lifesavers."
    },
    {
      name: "Deepika Verma",
      role: "CFO, Apex Solutions",
      avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80",
      fallbackAvatar: "https://ui-avatars.com/api/?name=Deepika+Verma&background=1d24ab&color=fff",
      quote: "Transparency and trust are hard to find in finance. VFinfit delivers both. Every fee is disclosed, and their audit support is incredibly reassuring."
    }
  ];

  const row2Testimonials = [
    {
      name: "Nikhil Desai",
      role: "Software Architect & NRI Investor",
      avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
      fallbackAvatar: "https://ui-avatars.com/api/?name=Nikhil+Desai&background=1d24ab&color=fff",
      quote: "As an NRI, tax laws in India felt complicated. VFinfit's dedicated advisor made the entire process clear and handled Form 15CA/CB remittances perfectly."
    },
    {
      name: "Sanya Gupta",
      role: "Marketing Director, Bloom Media",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      fallbackAvatar: "https://ui-avatars.com/api/?name=Sanya+Gupta&background=1d24ab&color=fff",
      quote: "The bank-grade security and automated dashboard give me complete peace of mind. VFinfit is more than just a tax consultant; they are trust partners."
    },
    {
      name: "Vikram Malhotra",
      role: "Managing Director, Malhotra Exports",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80",
      fallbackAvatar: "https://ui-avatars.com/api/?name=Vikram+Malhotra&background=1d24ab&color=fff",
      quote: "Export GST refunds and LUT renewals used to stall our working capital. VFinfit unlocked our refunds within 14 working days without a single query."
    },
    {
      name: "Ananya Sen",
      role: "Co-Founder, EduSpark Technologies",
      avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80",
      fallbackAvatar: "https://ui-avatars.com/api/?name=Ananya+Sen&background=1d24ab&color=fff",
      quote: "From Section 80-IAC Startup India tax exemption to monthly TDS filings, VFinfit's team of CAs handles everything with precision."
    }
  ];

  return (
    <section className="py-20 bg-[#f8fafc] overflow-hidden border-t border-slate-200/80">
      
      {/* Header Section */}
      <div className="pt-10 pb-12 px-4 sm:px-8 text-center relative overflow-hidden">
        <div 
          className="absolute inset-0 opacity-40 pointer-events-none" 
          style={{ 
            background: 'radial-gradient(120% 80% at 50% 0%, rgb(224,237,255), rgb(237,244,255), rgb(241,247,254) 50%, rgb(248,250,252))' 
          }} 
        />
        
        <div className="relative z-10 max-w-4xl mx-auto">
          <span className="inline-block text-[#1d24ab] font-bold text-xs uppercase tracking-[2px] mb-3 bg-blue-100/70 px-3.5 py-1 rounded-full border border-blue-200">
            Success Stories
          </span>
          <h2 className="text-4xl sm:text-5xl md:text-6xl font-bold font-bai text-[#0B1528] mb-4 tracking-[-0.02em] leading-tight">
            Client <span className="text-[#1d24ab]">Testimonials.</span>
          </h2>
          <p className="text-slate-600 text-base sm:text-lg font-medium max-w-2xl mx-auto leading-relaxed">
            Trusted by thousands of entrepreneurs, startups, and enterprises across India for reliable tax compliance, financial planning, and business growth advisory.
          </p>
        </div>
      </div>

      {/* Marquee Row 1: Forward Direction */}
      <div className="relative overflow-hidden marquee-mask py-4 group">
        <div className="flex gap-6 w-max animate-marquee-slow hover:[animation-play-state:paused]">
          {[...row1Testimonials, ...row1Testimonials].map((item, idx) => (
            <div 
              key={idx}
              className="w-[360px] sm:w-[420px] shrink-0 bg-white p-7 sm:p-8 rounded-2xl border border-slate-200/90 shadow-md hover:shadow-xl hover:-translate-y-2 transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                {/* 5 Yellow Stars */}
                <div className="flex items-center gap-1 text-[#EAB308] mb-5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-[#EAB308] text-[#EAB308]" />
                  ))}
                </div>
                {/* Quote */}
                <blockquote className="font-serif italic text-slate-800 text-base sm:text-lg mb-6 leading-relaxed">
                  "{item.quote}"
                </blockquote>
              </div>

              {/* Author Details */}
              <div className="flex items-center gap-3.5 pt-4 border-t border-slate-100">
                <div className="w-12 h-12 rounded-full overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                  <img 
                    src={item.avatar} 
                    alt={item.name} 
                    className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.src = item.fallbackAvatar; }}
                  />
                </div>
                <div>
                  <h4 className="font-bold text-sm sm:text-base text-slate-900">{item.name}</h4>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{item.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Marquee Row 2: Reverse Direction */}
      <div className="relative overflow-hidden marquee-mask py-4 mt-2 group">
        <div className="flex gap-6 w-max animate-marquee-reverse-slow hover:[animation-play-state:paused]">
          {[...row2Testimonials, ...row2Testimonials].map((item, idx) => (
            <div 
              key={idx}
              className="w-[360px] sm:w-[420px] shrink-0 bg-white p-7 sm:p-8 rounded-2xl border border-slate-200/90 shadow-md hover:shadow-xl hover:-translate-y-2 transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                {/* 5 Yellow Stars */}
                <div className="flex items-center gap-1 text-[#EAB308] mb-5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-[#EAB308] text-[#EAB308]" />
                  ))}
                </div>
                {/* Quote */}
                <blockquote className="font-serif italic text-slate-800 text-base sm:text-lg mb-6 leading-relaxed">
                  "{item.quote}"
                </blockquote>
              </div>

              {/* Author Details */}
              <div className="flex items-center gap-3.5 pt-4 border-t border-slate-100">
                <div className="w-12 h-12 rounded-full overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                  <img 
                    src={item.avatar} 
                    alt={item.name} 
                    className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.src = item.fallbackAvatar; }}
                  />
                </div>
                <div>
                  <h4 className="font-bold text-sm sm:text-base text-slate-900">{item.name}</h4>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{item.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA Card Section: "Join 50,000+ satisfied clients" */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="bg-gradient-to-br from-[#1D24AB] via-[#161B87] to-[#0F172A] rounded-3xl p-10 md:p-16 text-center text-white relative overflow-hidden shadow-2xl border border-white/15">
          <div className="absolute top-0 right-0 w-72 h-72 bg-blue-400/10 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-indigo-500/10 rounded-full -ml-32 -mb-32 blur-3xl pointer-events-none" />
          
          <div className="relative z-10 max-w-3xl mx-auto space-y-6">
            <h3 className="font-bai text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight">
              Join 50,000+ satisfied clients
            </h3>
            <p className="text-blue-100/90 text-base sm:text-lg max-w-2xl mx-auto font-medium leading-relaxed">
              Start your journey towards stress-free financial compliance today. Our Chartered Accountants and compliance engineers are ready to help you grow.
            </p>
            <div className="flex flex-wrap justify-center gap-4 pt-4">
              <CTAButton 
                variant="primary" 
                size="xl" 
                className="px-8 py-3.5 text-base font-bold shadow-xl"
                onClick={() => onNavigate && onNavigate('services')}
              >
                Explore Services
              </CTAButton>
              <CTAButton 
                variant="glass" 
                size="xl" 
                icon={false}
                className="px-8 py-3.5 text-base font-bold"
                onClick={() => onNavigate && onNavigate('contact')}
              >
                Contact Us
              </CTAButton>
            </div>
          </div>
        </div>
      </div>

    </section>
  );
}
