import React from 'react';
import { ShieldCheck, Mail, Phone, MapPin, ExternalLink } from 'lucide-react';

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
      { label: 'High-Yield Vault (5.2%)', page: 'products' },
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
  { label: 'Twitter / X', icon: '𝕏', href: '#' },
  { label: 'LinkedIn', icon: 'in', href: '#' },
  { label: 'GitHub', icon: '⬡', href: '#' },
  { label: 'Email', icon: '✉', href: 'mailto:support@vfinfit.in' },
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
        <div className="flex justify-center gap-4 mb-12">
          {socialIcons.map((s, i) => (
            <a
              key={i}
              href={s.href}
              aria-label={s.label}
              className="w-10 h-10 rounded-xl bg-white hover:bg-slate-200/80 border border-slate-200/80 flex items-center justify-center text-slate-700 hover:text-slate-950 transition-all text-sm font-bold shadow-sm"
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
            <p className="text-xs text-slate-500 leading-relaxed max-w-xs">
              Next-gen financial platform built around verifiable regulatory trust, deposit protection, and 100% fee transparency.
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
                      className="text-[13px] text-slate-600 hover:text-blue-600 font-medium transition-colors"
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
          <p className="text-[11px] text-slate-600 leading-relaxed">
            <strong className="text-amber-700">Regulatory Disclosure:</strong> Vfinfit provides digital financial compliance, tax optimization, GST filing, and asset custody routing. Banking services backed by FDIC-insured / FSCS-protected Tier-1 custodians (JPMorgan Chase & Barclays PLC). Pass-through deposit insurance up to $250,000 / £85,000. Yield rates non-guaranteed unless sovereign-bond-backed. Past performance ≠ future results.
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
