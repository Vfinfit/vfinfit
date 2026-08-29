import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, PhoneCall, ArrowRight } from 'lucide-react';

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
    { name: 'Services', path: '/services' },
    { name: 'Blog', path: '/blog' },
    { name: 'Contact', path: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md transition-all">
      <div className="container mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-bold font-heading text-lg shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
            VF
          </div>
          <div className="flex flex-col">
            <span className="font-heading font-extrabold text-xl tracking-tight text-white flex items-center gap-1">
              Vfinfit <span className="h-2 w-2 rounded-full bg-blue-500"></span>
            </span>
            <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">Financial &amp; Tax Solutions</span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-8">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive ? 'text-blue-400 font-bold border-b-2 border-blue-500 pb-1' : 'text-slate-300 hover:text-blue-400'
                }`
              }
            >
              {item.name}
            </NavLink>
          ))}
        </nav>

        {/* Action Buttons */}
        <div className="hidden sm:flex items-center gap-4">
          <a 
            href="tel:+919155790032" 
            className="text-sm font-medium text-slate-300 hover:text-white px-3 py-2 rounded-lg transition-colors flex items-center gap-2"
          >
            <PhoneCall className="w-4 h-4 text-blue-400" />
            <span>+91 91557 90032</span>
          </a>
          <Link 
            to="/services" 
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-500 hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>File ITR Now</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Mobile menu trigger */}
        <button 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          aria-label="Toggle Navigation Menu"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-800 bg-slate-900 px-4 pt-2 pb-6 space-y-3">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-medium text-slate-200 hover:bg-slate-800"
            >
              {item.name}
            </Link>
          ))}
          <div className="pt-2 flex flex-col gap-2">
            <Link 
              to="/services" 
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md"
            >
              Explore Services
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
