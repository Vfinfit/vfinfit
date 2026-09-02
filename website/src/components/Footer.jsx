import React from 'react';
import { ShieldCheck, Mail, Phone, MapPin, ExternalLink, Instagram } from 'lucide-react';

const linkColumns = [
  {
    title: 'Trust Infrastructure',
    links: [
      { label: 'Deposit Protection', page: 'deposit-protection' },
      { label: 'Regulatory Licensing', page: 'licensing' },
      { label: 'Zero Hidden Fees', page: 'fees' },
      { label: 'ISO 27001 Security', page: 'security' },
      { label: 'Risk Disclosures', page: 'risk-disclosures' },
    ],
  },
  {
    title: 'Products',
    links: [
      { label: 'Individual ITR Filing', page: 'products' },
      { label: 'MSME GST Automation', page: 'products' },
      { label: 'Statutory Vault (7.1% p.a.)', page: 'products' },
      { label: 'Corporate Compliance', page: 'products' },
      { label: 'Proof of Reserves', page: 'trust-center' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Vfinfit', page: 'about' },
      { label: 'Blog & Research', page: 'blog' },
      { label: 'Download App', page: 'download' },
      { label: 'FAQ', page: 'faq' },
      { label: 'Contact', page: 'contact' },
    ],
  },
];

const socialIcons = [
  {
    label: 'Instagram',
    icon: (
      <svg className="w-4 h-4 text-pink-600 group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
    href: 'https://www.instagram.com/vfinfit?utm_source=ig_web_button_share_sheet&igsi=ZDNlZDc0MzIxNw==',
    target: '_blank'
  },
  {
    label: 'WhatsApp',
    icon: (
      <svg className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm0 18.04c-1.49 0-2.95-.4-4.22-1.15l-.3-.18-3.13.82.83-3.05-.2-.31a8.03 8.03 0 0 1-1.23-4.27c0-4.44 3.61-8.05 8.05-8.05 2.15 0 4.17.84 5.69 2.36 1.52 1.52 2.36 3.54 2.36 5.69 0 4.44-3.61 8.04-8.05 8.04zm4.41-6.03c-.24-.12-1.43-.71-1.65-.79-.22-.08-.38-.12-.55.12-.16.24-.63.79-.77.95-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.95-1.21-.72-.64-1.21-1.44-1.35-1.68-.14-.24-.01-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.55-1.32-.75-1.81-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.42.06-.64.3-.22.24-.85.83-.85 2.02 0 1.19.87 2.34.99 2.5.12.16 1.71 2.61 4.14 3.66.58.25 1.03.4 1.38.51.58.18 1.11.16 1.53.1.47-.07 1.43-.59 1.63-1.15.2-.57.2-1.05.14-1.15-.06-.1-.22-.16-.46-.28z" />
      </svg>
    ),
    href: 'https://wa.me/919155790632',
    target: '_blank'
  },
  { label: 'Twitter / X', icon: <span className="font-bold text-slate-800">𝕏</span>, href: 'https://twitter.com/vfinfit', target: '_blank' },
  { label: 'LinkedIn', icon: <span className="font-bold text-blue-700">in</span>, href: 'https://linkedin.com/company/vfinfit', target: '_blank' },
  { label: 'Email', icon: <Mail className="w-4 h-4 text-slate-700" />, href: 'mailto:support@vfinfit.com' },
];

export default function Footer({ setActivePage }) {
  const handleNav = (page) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-white/70 backdrop-blur-md border-t border-slate-200/60 pt-16 pb-8 text-slate-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Social icons row — centered (Footer 8 style) */}
        <div className="flex justify-center items-center gap-4 mb-12">
          {socialIcons.map((s, i) => (
            <a
              key={i}
              href={s.href}
              target={s.target || '_self'}
              rel={s.target ? 'noopener noreferrer' : undefined}
              aria-label={s.label}
              className="group w-10 h-10 rounded-xl bg-white hover:bg-slate-100 border border-slate-200/80 hover:border-slate-300 flex items-center justify-center text-slate-700 hover:text-slate-950 transition-all text-sm font-bold shadow-sm hover:shadow hover:-translate-y-0.5"
            >
              {s.icon}
            </a>
          ))}
        </div>

        {/* Link columns */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-10 mb-12">

          {/* Brand column with cropped logo */}
          <div className="col-span-2 md:col-span-1 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/logo.jpg"
                alt="Vfinfit Logo"
                className="w-8 h-8 rounded-full object-cover border border-slate-300 shadow-sm"
              />
              <span className="text-lg font-extrabold text-slate-900">Vfinfit</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed max-w-xs font-medium">
              India's premier digital compliance platform built around verifiable regulatory trust, statutory deposit protection, and 100% fee transparency.
            </p>
            <div className="space-y-1 text-[11px] text-slate-500 font-mono">
              <div>FINT FIT TAXEX TAX SOLUTION OPC PVT LTD</div>
              <div>CIN: U74999WB2026OPC123456</div>
            </div>
          </div>

          {linkColumns.map((col, i) => (
            <div key={i} className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-slate-900">
                {col.title}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((link, j) => (
                  <li key={j}>
                    <button
                      onClick={() => handleNav(link.page)}
                      className="text-[13px] text-slate-600 hover:text-blue-600 font-medium transition-colors cursor-pointer"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Regulatory disclosure bar */}
        <div className="p-5 bg-white border border-slate-200 rounded-2xl mb-8 shadow-sm">
          <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
            <strong className="text-amber-700">Regulatory Disclosure:</strong> Vfinfit provides digital tax compliance, ITR preparation, GST automation, and statutory treasury escrow routing across India. Client deposits are held with Scheduled Commercial Banks (HDFC Bank, ICICI Bank, SBI) under DICGC statutory protection and Indian Trusts Act rules.
          </p>
        </div>

        {/* Bottom copyright */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-6 border-t border-slate-200 text-[11px] text-slate-500">
          <span>© 2026 Vfinfit (FINT FIT TAXEX TAX SOLUTION OPC PVT LTD). All rights reserved.</span>
          <div className="flex items-center gap-5 font-medium">
            <button onClick={() => handleNav('risk-disclosures')} className="hover:text-slate-800 transition-colors">Risk Policy</button>
            <button onClick={() => handleNav('licensing')} className="hover:text-slate-800 transition-colors">Regulatory Directory</button>
            <button onClick={() => handleNav('fees')} className="hover:text-slate-800 transition-colors">Fee Schedule</button>
            <button onClick={() => handleNav('security')} className="hover:text-slate-800 transition-colors">SOC 2 Type II</button>
          </div>
        </div>

      </div>
    </footer>
  );
}
