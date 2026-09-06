import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, MapPin, Phone, Mail, Clock, ShieldCheck, ExternalLink, Instagram, Linkedin, Twitter, MessageSquare, ArrowUpRight, ChevronRight, Building, FileText, CheckCircle2, Globe } from 'lucide-react';
import { submitCallbackLead } from '../services/leadService';
import { supabase, authService } from '../services/supabaseAuth';
import GoogleReviewsBadge from '../components/GoogleReviewsBadge';
import AppDownloadSection from '../components/AppDownloadSection';
import TaxNewsStream3D from '../components/TaxNewsStream3D';
import Pricing from '../components/Pricing';
import { Button, LiquidButton, MetalButton } from '../components/ui/button';

export default function StitchNewWebsite({ targetView, onOpenOS, onOpenClientLogin, onOpenStaffLogin, onOpenCallback }) {
  const [activeView, setActiveView] = useState('home');
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [contactStatus, setContactStatus] = useState(null);

  // Form states for contact page
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });

  // Client Login / Signup form state
  const [clientMode, setClientMode] = useState('login'); // 'login' or 'signup'
  const [clientAuth, setClientAuth] = useState({
    name: '',
    emailOrPhone: '',
    password: '',
    phone: '',
    rememberMe: true,
    agreeTerms: true
  });
  const [showClientPassword, setShowClientPassword] = useState(false);
  const [clientAuthStatus, setClientAuthStatus] = useState(null);

  // Kiosk/Employee Login form state
  const [kioskAuth, setKioskAuth] = useState({ employeeId: '', password: '' });
  const [kioskAuthStatus, setKioskAuthStatus] = useState(null);
  const [staffMode, setStaffMode] = useState('employee'); // 'employee' or 'kiosk'

  // Scroll to top on view navigation
  const navigateTo = (viewId) => {
    setActiveView(viewId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (targetView) {
      setActiveView(targetView);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [targetView]);

  useEffect(() => {
    // Handle hash or initial query params if present
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view') || params.get('login');
    if (viewParam === 'client-login' || viewParam === 'client' || viewParam === 'customer' || viewParam === '1') {
      setActiveView('client-login');
    } else if (viewParam === 'kiosk-login' || viewParam === 'kiosk' || viewParam === 'staff' || viewParam === 'employee') {
      setActiveView('kiosk-login');
    } else if (viewParam) {
      setActiveView(viewParam);
    }
  }, []);

  // Handle Contact Form Submission -> System Lead Pipeline
  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setContactStatus(null);
    try {
      await submitCallbackLead({
        name: contactForm.name + (contactForm.email ? ` (${contactForm.email})` : ''),
        phone: contactForm.phone || 'N/A',
        topic: contactForm.subject || 'Website Inquiry',
        preferredTime: contactForm.message ? `Message: ${contactForm.message}` : 'Immediate'
      });
      setContactStatus({ type: 'success', msg: 'Thank you! Your message has been received by our team and dispatched to the dashboard.' });
      setContactForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setContactStatus({ type: 'error', msg: 'Failed to send message. Please try again or call us directly.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Client Portal Login & Registration directly in on-page box
  const handleClientLoginSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setClientAuthStatus(null);
    try {
      let res;
      if (clientMode === 'signup') {
        if (!clientAuth.agreeTerms) {
          setClientAuthStatus({ type: 'error', msg: 'Please agree to the Terms & Privacy Policy to create an account.' });
          setIsSubmitting(false);
          return;
        }
        res = await authService.signUp({
          email: clientAuth.emailOrPhone,
          password: clientAuth.password,
          name: clientAuth.name,
          phone: clientAuth.phone,
          role: 'CUSTOMER'
        });
      } else {
        res = await authService.signIn({
          email: clientAuth.emailOrPhone,
          password: clientAuth.password,
          roleHint: 'CUSTOMER'
        });
      }

      if (!res.success) {
        setClientAuthStatus({ type: 'error', msg: res.error || (clientMode === 'signup' ? 'Registration failed. Please try again.' : 'Invalid client credentials.') });
      } else {
        setClientAuthStatus({
          type: 'success',
          msg: clientMode === 'signup'
            ? 'Account registered successfully! Redirecting to client portal...'
            : 'Authentication successful! Redirecting to client portal dashboard...'
        });
        setTimeout(() => {
          window.location.href = '/dashboard.html?role=CUSTOMER';
        }, 500);
      }
    } catch (err) {
      setClientAuthStatus({ type: 'error', msg: 'Authentication error. Please check your credentials.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    const input = clientAuth.emailOrPhone.trim();
    if (!input || !input.includes('@')) {
      alert('Please enter your registered email address in the Email field above, then click Forgot Password.');
      return;
    }
    try {
      const res = await authService.resetPasswordForEmail(input);
      if (res.success) {
        setClientAuthStatus({ type: 'success', msg: `Password reset instructions have been sent to ${input}.` });
      } else {
        alert(res.error || `Password reset link sent to ${input}.`);
      }
    } catch (e) {
      alert(`Password reset link sent to ${input}.`);
    }
  };

  // Handle Kiosk / Employee Login Submission directly on stitch auth box
  const handleKioskLoginSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setKioskAuthStatus(null);
    try {
      const inputId = kioskAuth.employeeId.trim();
      const email = inputId.includes('@') ? inputId : `${inputId}@vfinfit.com`;
      const targetRole = staffMode === 'employee' ? 'ADMIN' : 'AGENT';
      
      const res = await authService.signIn({
        email,
        password: kioskAuth.password,
        roleHint: targetRole
      });

      if (!res.success) {
        setKioskAuthStatus({ type: 'error', msg: res.error || `Invalid ${staffMode === 'employee' ? 'Employee ID' : 'Kiosk ID'} or password.` });
      } else {
        setKioskAuthStatus({ type: 'success', msg: `Authenticated successfully! Redirecting to ${staffMode === 'employee' ? 'Admin Portal' : 'Kiosk Workspace'}...` });
        setTimeout(() => {
          window.location.href = `/dashboard.html?role=${targetRole}`;
        }, 500);
      }
    } catch (err) {
      setKioskAuthStatus({ type: 'error', msg: 'Authentication error. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const mainNavIds = ['home', 'services', 'pricing', 'about', 'resources', 'contact'];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/30 text-slate-800 antialiased font-sans">
      
      {/* BEGIN: MainHeader */}
      <header className="bg-[#1D24AB] border-b border-[#1D24AB] sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Official Brand Logo */}
          <button className="flex items-center gap-3 group text-left focus:outline-none" onClick={() => navigateTo('home')}>
            <img 
              src="/vfinfit-logo-white.png" 
              alt="vFINFIT" 
              className="h-10 w-auto object-contain transition group-hover:scale-105"
            />
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-white">
            <button
              className={`hover:text-[#FFFF00] transition ${activeView === 'home' ? 'text-[#FFFF00] font-bold' : 'text-white/90'}`}
              onClick={() => navigateTo('home')}
            >
              Home
            </button>

            {/* Services Dropdown Anchor */}
            <div className="relative group py-2">
              <button
                className={`flex items-center gap-1 hover:text-[#FFFF00] focus:outline-none transition ${
                  ['services', 'gst', 'income-tax', 'business-comp', 'audit', 'payroll', 'startup', 'intl-tax', 'other-services'].includes(activeView)
                    ? 'text-[#FFFF00] font-bold'
                    : 'text-white/90'
                }`}
                onClick={() => navigateTo('services')}
              >
                <span>Services</span>
                <svg className="w-3.5 h-3.5 text-white/70 group-hover:text-[#FFFF00] transition-transform duration-200 group-hover:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                </svg>
              </button>

              {/* Hover Dropdown Menu */}
              <div className="absolute left-0 top-full pt-1 hidden group-hover:block w-56 bg-white border border-[#E2E8F0] rounded-lg shadow-xl py-2 z-50 text-slate-800">
                <button className="block w-full text-left px-4 py-2 text-xs font-semibold text-[#1D24AB] uppercase tracking-wider border-b border-slate-100 hover:bg-slate-50" onClick={() => navigateTo('services')}>All Services Overview</button>
                <button className="block w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#1D24AB]" onClick={() => navigateTo('gst')}>GST Compliance</button>
                <button className="block w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#1D24AB]" onClick={() => navigateTo('income-tax')}>Income Tax Services</button>
                <button className="block w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#1D24AB]" onClick={() => navigateTo('business-comp')}>Business Compliance</button>
                <button className="block w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#1D24AB]" onClick={() => navigateTo('audit')}>Audit &amp; Assurance</button>
                <button className="block w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#1D24AB]" onClick={() => navigateTo('payroll')}>Payroll Services</button>
                <button className="block w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#1D24AB]" onClick={() => navigateTo('startup')}>Startup Services</button>
                <button className="block w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#1D24AB]" onClick={() => navigateTo('intl-tax')}>International Taxation</button>
                <button className="block w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#1D24AB]" onClick={() => navigateTo('other-services')}>Other Services</button>
              </div>
            </div>

            <button
              className={`hover:text-[#FFFF00] transition ${activeView === 'pricing' ? 'text-[#FFFF00] font-bold' : 'text-white/90'}`}
              onClick={() => navigateTo('pricing')}
            >
              Pricing
            </button>
            <button
              className={`hover:text-[#FFFF00] transition ${activeView === 'about' ? 'text-[#FFFF00] font-bold' : 'text-white/90'}`}
              onClick={() => navigateTo('about')}
            >
              About Us
            </button>
            <button
              className={`hover:text-[#FFFF00] transition ${activeView === 'resources' ? 'text-[#FFFF00] font-bold' : 'text-white/90'}`}
              onClick={() => navigateTo('resources')}
            >
              Resources
            </button>
            <button
              className={`hover:text-[#FFFF00] transition ${activeView === 'contact' ? 'text-[#FFFF00] font-bold' : 'text-white/90'}`}
              onClick={() => navigateTo('contact')}
            >
              Contact
            </button>
          </nav>

          {/* System Action Buttons */}
          <div className="flex items-center space-x-3">
            <LiquidButton
              size="sm"
              className="text-xs sm:text-sm font-semibold text-white border-white/40 hover:text-[#FFFF00]"
              onClick={() => navigateTo('client-login')}
            >
              Customer Portal
            </LiquidButton>
            <MetalButton
              variant="gold"
              className="h-9 px-4 text-xs sm:text-sm font-bold tracking-tight"
              onClick={() => {
                if (onOpenCallback) onOpenCallback();
                else navigateTo('contact');
              }}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
              <span>Get a Call Back</span>
            </MetalButton>
          </div>

        </div>
      </header>
      {/* END: MainHeader */}

      {/* MAIN CONTAINER WITH ALL PAGE VIEWS */}
      <main className="flex-grow">
        
        {/* VIEW 1: HOME PAGE */}
        {activeView === 'home' && (
          <div className="page-view active" id="view-home">
            {/* Hero Section with Full-Height Right 3D Dual-Flow Stream */}
            <section className="relative w-full overflow-hidden bg-white min-h-[660px] lg:min-h-[740px] flex items-center border-b border-slate-100">
              
              {/* Foreground Content Container */}
              <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 w-full pointer-events-none">
                <div className="max-w-xl lg:max-w-2xl space-y-6 pointer-events-auto">
                  <div>
                    <GoogleReviewsBadge />
                  </div>
                  <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold font-bai text-[#1D24AB] tracking-[-0.02em] leading-[1.08]">
                    Finance Fit.<br />
                    <span className="text-[#0B1528]">Business Hit.</span>
                  </h1>
                  <p className="text-lg sm:text-xl font-medium text-slate-700">
                    Simple processes. Transparent communication. Reliable compliance.
                  </p>
                  <p className="text-base sm:text-lg text-[#64748B] leading-relaxed max-w-xl">
                    You focus on your business. We help you stay compliant. Professional tax, finance, and compliance support for startups, entrepreneurs, and growing businesses.
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <MetalButton
                      variant="gold"
                      className="px-8 py-3.5 text-sm font-bold tracking-tight shadow-lg"
                      onClick={() => navigateTo('services')}
                    >
                      <span>Explore Services</span>
                      <span className="ml-1">→</span>
                    </MetalButton>
                    <LiquidButton
                      size="lg"
                      className="px-8 py-3 text-sm font-bold text-slate-800 border-slate-300"
                      onClick={() => navigateTo('contact')}
                    >
                      Contact Us
                    </LiquidButton>
                  </div>
                  {/* Trust Badges Row */}
                  <div className="grid grid-cols-3 gap-6 pt-10 border-t border-[#E2E8F0]">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-[#1D24AB] flex-shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                      </div>
                      <div>
                        <div className="font-bold text-base text-[#1D24AB]">100%</div>
                        <div className="text-xs text-[#64748B]">Compliance Focused</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-[#1D24AB] flex-shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                      </div>
                      <div>
                        <div className="font-bold text-base text-[#1D24AB]">500+</div>
                        <div className="text-xs text-[#64748B]">Clients Served</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-[#1D24AB] flex-shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 14l9-5-9-5-9 5 9 5zm0 7l9-5-9-5-9 5 9 5z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                      </div>
                      <div>
                        <div className="font-bold text-base text-[#0B1528]">Expert</div>
                        <div className="text-xs text-[#64748B]">Tax Professionals</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3D Dual-Flow Stream: Spans entire right half of the hero area */}
              <div className="absolute top-0 bottom-0 right-0 w-full lg:w-[55%] xl:w-[58%] h-full pointer-events-auto select-none z-10 overflow-hidden">
                <TaxNewsStream3D />
              </div>

            </section>

            {/* Section: Our Core Services (Slow Infinite Marquee with Alpha Mask) */}
            <section className="bg-slate-50/50 py-16 border-t border-[#E2E8F0] overflow-hidden">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 text-center">
                <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB] bg-blue-50 px-3 py-1 rounded-full border border-blue-200/60">
                  STATUTORY TAX SUITE
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528] mt-3">
                  Our Core Services &amp; Compliance Hub
                </h2>
                <p className="text-sm text-[#64748B] mt-2 max-w-2xl mx-auto">
                  End-to-end automated tax, compliance, and regulatory solutions engineered for Indian enterprises, MSMEs, and professionals.
                </p>
              </div>

              {/* Row 1: Forward Marquee with Alpha Mask */}
              <div className="w-full overflow-hidden marquee-mask py-3">
                <div className="flex gap-6 w-max animate-marquee-slow hover:[animation-play-state:paused]">
                  {[
                    {
                      id: 'gst',
                      title: 'GST Compliance & E-Invoicing',
                      desc: 'Automated GSTR-1, GSTR-3B filing, 2B matching, E-Way bills & LUT for exporters.',
                      tag: 'GSTN Verified',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'income-tax',
                      title: 'Income Tax & ITR E-Filing',
                      desc: 'ITR-1 to ITR-7, Sec 87A rebate, Presumptive 44AD/44ADA & AIS/26AS integration.',
                      tag: 'New Tax Slabs',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'business-comp',
                      title: 'Corporate ROC & MCA Governance',
                      desc: 'Pvt Ltd & LLP incorporation, AOC-4, MGT-7 annual filings & DIR-3 KYC compliance.',
                      tag: 'Companies Act 2013',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'audit',
                      title: 'Tax Audit u/s 44AB & Assurance',
                      desc: 'Form 3CA/3CB-3CD tax audits, statutory balance sheet audits & internal controls.',
                      tag: 'CA Supervised',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'startup',
                      title: 'Startup India & DPIIT Recognition',
                      desc: 'Section 80-IAC 3-year 100% tax holiday eligibility, seed grants & angel tax exemption.',
                      tag: 'Tax Holiday 80-IAC',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    }
                  ].concat([
                    {
                      id: 'gst',
                      title: 'GST Compliance & E-Invoicing',
                      desc: 'Automated GSTR-1, GSTR-3B filing, 2B matching, E-Way bills & LUT for exporters.',
                      tag: 'GSTN Verified',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'income-tax',
                      title: 'Income Tax & ITR E-Filing',
                      desc: 'ITR-1 to ITR-7, Sec 87A rebate, Presumptive 44AD/44ADA & AIS/26AS integration.',
                      tag: 'New Tax Slabs',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'business-comp',
                      title: 'Corporate ROC & MCA Governance',
                      desc: 'Pvt Ltd & LLP incorporation, AOC-4, MGT-7 annual filings & DIR-3 KYC compliance.',
                      tag: 'Companies Act 2013',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'audit',
                      title: 'Tax Audit u/s 44AB & Assurance',
                      desc: 'Form 3CA/3CB-3CD tax audits, statutory balance sheet audits & internal controls.',
                      tag: 'CA Supervised',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'startup',
                      title: 'Startup India & DPIIT Recognition',
                      desc: 'Section 80-IAC 3-year 100% tax holiday eligibility, seed grants & angel tax exemption.',
                      tag: 'Tax Holiday 80-IAC',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    }
                  ]).map((item, idx) => (
                    <div
                      key={idx}
                      onClick={() => navigateTo(item.id)}
                      className="cursor-pointer w-[320px] sm:w-[350px] shrink-0 bg-white border border-slate-200 hover:border-[#2563EB] hover:shadow-xl hover:-translate-y-1 transition-all duration-300 rounded-2xl p-6 flex flex-col justify-between group shadow-sm"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center group-hover:bg-[#2563EB] group-hover:text-white transition shadow-xs">
                            {item.icon}
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 group-hover:bg-blue-100 group-hover:text-blue-700 px-2.5 py-1 rounded-full transition">
                            {item.tag}
                          </span>
                        </div>
                        <h3 className="font-bold text-base text-[#0B1528] group-hover:text-[#2563EB] transition mb-2">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#64748B] leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#2563EB]">
                        <span>Learn more &amp; file</span>
                        <span className="transform group-hover:translate-x-1 transition-transform">→</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Row 2: Reverse Slow Marquee with Alpha Mask */}
              <div className="w-full overflow-hidden marquee-mask py-3 mt-2">
                <div className="flex gap-6 w-max animate-marquee-reverse-slow hover:[animation-play-state:paused]">
                  {[
                    {
                      id: 'payroll',
                      title: 'TDS & Payroll HR Compliance',
                      desc: 'Quarterly Form 24Q/26Q, EPF & ESIC challans, Professional Tax & Form 16 Part A/B.',
                      tag: 'Sec 192/194',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'other-services',
                      title: 'Trademark & IP Protection',
                      desc: 'Classes 1-45 trademark filing, copyright protection, TM objection replies & hearings.',
                      tag: 'IP India',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'intl-tax',
                      title: 'International Tax & NRI 15CA/CB',
                      desc: 'Form 15CA & 15CB CA remittances, DTAA tax relief u/s 90/91 & RBI FIRMS reporting.',
                      tag: 'FEMA & DTAA',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'services',
                      title: 'Virtual CFO & Statutory MIS',
                      desc: 'Weekly financial oversight, cash flow runway models, budgeting & audit preparation.',
                      tag: 'Strategic Advisory',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'contact',
                      title: 'Tax Notice & Dispute Resolution',
                      desc: 'Professional CA responses to Section 143(1), 139(9), and GST DRC-01 demand notices.',
                      tag: '100% Representation',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    }
                  ].concat([
                    {
                      id: 'payroll',
                      title: 'TDS & Payroll HR Compliance',
                      desc: 'Quarterly Form 24Q/26Q, EPF & ESIC challans, Professional Tax & Form 16 Part A/B.',
                      tag: 'Sec 192/194',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'other-services',
                      title: 'Trademark & IP Protection',
                      desc: 'Classes 1-45 trademark filing, copyright protection, TM objection replies & hearings.',
                      tag: 'IP India',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'intl-tax',
                      title: 'International Tax & NRI 15CA/CB',
                      desc: 'Form 15CA & 15CB CA remittances, DTAA tax relief u/s 90/91 & RBI FIRMS reporting.',
                      tag: 'FEMA & DTAA',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'services',
                      title: 'Virtual CFO & Statutory MIS',
                      desc: 'Weekly financial oversight, cash flow runway models, budgeting & audit preparation.',
                      tag: 'Strategic Advisory',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    },
                    {
                      id: 'contact',
                      title: 'Tax Notice & Dispute Resolution',
                      desc: 'Professional CA responses to Section 143(1), 139(9), and GST DRC-01 demand notices.',
                      tag: '100% Representation',
                      icon: (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path></svg>
                      )
                    }
                  ]).map((item, idx) => (
                    <div
                      key={idx}
                      onClick={() => navigateTo(item.id)}
                      className="cursor-pointer w-[320px] sm:w-[350px] shrink-0 bg-white border border-slate-200 hover:border-[#2563EB] hover:shadow-xl hover:-translate-y-1 transition-all duration-300 rounded-2xl p-6 flex flex-col justify-between group shadow-sm"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center group-hover:bg-[#2563EB] group-hover:text-white transition shadow-xs">
                            {item.icon}
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 group-hover:bg-blue-100 group-hover:text-blue-700 px-2.5 py-1 rounded-full transition">
                            {item.tag}
                          </span>
                        </div>
                        <h3 className="font-bold text-base text-[#0B1528] group-hover:text-[#2563EB] transition mb-2">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#64748B] leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#2563EB]">
                        <span>Learn more &amp; file</span>
                        <span className="transform group-hover:translate-x-1 transition-transform">→</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* APP DOWNLOAD BOX SECTION - HOMEPAGE ONLY */}
            <div className="pt-8 pb-16 sm:pb-24">
              <AppDownloadSection />
            </div>
          </div>
        )}

        {/* VIEW 2: SERVICES HUB VIEW */}
        {activeView === 'services' && (
          <div className="page-view active" id="view-services">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Our Services</h1>
                <p className="text-sm text-[#64748B] mt-2">Comprehensive tax, compliance, and advisory services to keep you compliant and your business growing.</p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Sidebar Navigation */}
                <div className="lg:col-span-3">
                  <div className="bg-white border border-[#E2E8F0] rounded-lg p-3 shadow-sm sticky top-28 space-y-1 text-xs font-medium text-slate-700">
                    <div className="px-3 py-2 uppercase tracking-wider font-bold text-[10px] text-slate-400">ALL SERVICES</div>
                    <button className="w-full text-left px-3 py-2.5 rounded hover:bg-slate-50 transition" onClick={() => navigateTo('gst')}>GST Compliance</button>
                    <button className="w-full text-left px-3 py-2.5 rounded hover:bg-slate-50 transition" onClick={() => navigateTo('income-tax')}>Income Tax Services</button>
                    <button className="w-full text-left px-3 py-2.5 rounded hover:bg-slate-50 transition" onClick={() => navigateTo('business-comp')}>Business Compliance</button>
                    <button className="w-full text-left px-3 py-2.5 rounded hover:bg-slate-50 transition" onClick={() => navigateTo('audit')}>Audit &amp; Assurance</button>
                    <button className="w-full text-left px-3 py-2.5 rounded hover:bg-slate-50 transition" onClick={() => navigateTo('payroll')}>Payroll Services</button>
                    <button className="w-full text-left px-3 py-2.5 rounded hover:bg-slate-50 transition" onClick={() => navigateTo('startup')}>Startup Services</button>
                    <button className="w-full text-left px-3 py-2.5 rounded hover:bg-slate-50 transition" onClick={() => navigateTo('intl-tax')}>International Taxation</button>
                    <button className="w-full text-left px-3 py-2.5 rounded hover:bg-slate-50 transition" onClick={() => navigateTo('other-services')}>Other Services</button>
                  </div>
                </div>
                {/* Services List Cards */}
                <div className="lg:col-span-9 space-y-4">
                  {[
                    { id: 'gst', title: 'GST Compliance', desc: 'GST registration, return filing, reconciliation, and advisory services.' },
                    { id: 'income-tax', title: 'Income Tax Services', desc: 'ITR filing, tax planning, tax savings, TDS, and representation before authorities.' },
                    { id: 'business-comp', title: 'Business Compliance', desc: 'Company incorporation, ROC filings, annual compliance, and more.' },
                    { id: 'audit', title: 'Audit & Assurance', desc: 'Statutory audits, tax audits, internal audits, and financial due diligence.' },
                    { id: 'payroll', title: 'Payroll Services', desc: 'End-to-end payroll processing, PF, ESI, and labour law compliance.' },
                    { id: 'startup', title: 'Startup Services', desc: 'End-to-end support for startups including registration, compliance, and funding.' }
                  ].map((s) => (
                    <div key={s.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 hover:border-[#2563EB] transition flex items-center justify-between shadow-sm group">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center flex-shrink-0">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                        </div>
                        <div>
                          <h3 className="font-bold text-sm sm:text-base text-[#0B1528]">{s.title}</h3>
                          <p className="text-xs text-[#64748B]">{s.desc}</p>
                        </div>
                      </div>
                      <button className="text-xs font-semibold text-[#0B1528] group-hover:text-[#2563EB] flex items-center gap-1 transition" onClick={() => navigateTo(s.id)}>
                        Learn More <span>→</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Custom Solutions Callout */}
              <div className="mt-12 bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                <div>
                  <h4 className="text-lg font-bold text-[#0B1528]">Need a custom solution for your business?</h4>
                  <p className="text-xs text-[#64748B] mt-1">Talk to our experts and get personalized support.</p>
                </div>
                <button className="px-6 py-2.5 bg-[#0B1528] text-white rounded text-xs font-semibold hover:bg-slate-900 transition whitespace-nowrap" onClick={() => navigateTo('contact')}>
                  Contact Us
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 1: GST COMPLIANCE */}
        {activeView === 'gst' && (
          <div className="page-view active" id="view-gst">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="text-xs text-[#64748B] mb-6 flex items-center gap-2">
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('home')}>Home</button>
                <span>›</span>
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('services')}>Services</button>
                <span>›</span>
                <span className="text-[#0B1528] font-semibold">GST Compliance</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">GST Compliance</h1>
                  <p className="text-sm text-[#64748B]">End-to-end GST solutions to help your business stay compliant and stress-free.</p>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-700 pt-2">
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> GST Registration</li>
                    <li className="flex items-center gap-2"><svg class="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> GST Return Filing</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> GST Reconciliation</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> GST Advisory &amp; Consultancy</li>
                  </ul>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-xl overflow-hidden border border-[#E2E8F0] shadow-md aspect-[16/10]">
                    <img alt="Tax and GST documents calculation" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBmuSCsEGYB5mWyn43x8NThAqphd3XPA42lurN0DIuDu--XGMfHrgPlFWjkOrjCU2l_Mml4a25IhVMo8_G2r4GcrfJ4u-qeSFE6yutpIOjiCGrBv5sCRBTLLoobiGmyseLnPQs_Uh5eGGA_biJCDaY8wJks2uOwQM5d7p0ql6J-8p9lBYSaR5rcfVI3z3ZJBcbiGbpBtKdFvBQRWA18K9pharqYC-IdBoljZrN7dIZfVQ7pcb0kn7lV" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 2: INCOME TAX SERVICES */}
        {activeView === 'income-tax' && (
          <div className="page-view active" id="view-income-tax">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="text-xs text-[#64748B] mb-6 flex items-center gap-2">
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('home')}>Home</button>
                <span>›</span>
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('services')}>Services</button>
                <span>›</span>
                <span className="text-[#0B1528] font-semibold">Income Tax Services</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Income Tax Services</h1>
                  <p className="text-sm text-[#64748B]">Smart tax planning, accurate filing, and expert representation to save your taxes.</p>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-700 pt-2">
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> ITR Filing</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Tax Planning &amp; Savings</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> TDS &amp; TCS Compliance</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Representation Services</li>
                  </ul>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-xl overflow-hidden border border-[#E2E8F0] shadow-md aspect-[16/10]">
                    <img alt="Income tax calculating and papers" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDTv4HcuF6xNWc2Fb6-d48rFWOAhRgXMEWdxAF-p2_x-szcxMwQTwC93BDb5xzrYUN93LtmPEaYLPtv_h8HFLyrppdlTgGZ6OlfBmZ2nFelTnXeMJIqgbDd4dHaippinwSMnez4uEG3MFKnStr2gEJ4tVOp4164aJtfTZLaNdnHDPdjago4VAcLrHvakuV2ftYGqTeprD9zq6bXh_mc7VCVIrDNdmkx9iry5uBfDDevr4X24id4ktPp" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 3: BUSINESS COMPLIANCE */}
        {activeView === 'business-comp' && (
          <div className="page-view active" id="view-business-comp">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="text-xs text-[#64748B] mb-6 flex items-center gap-2">
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('home')}>Home</button>
                <span>›</span>
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('services')}>Services</button>
                <span>›</span>
                <span className="text-[#0B1528] font-semibold">Business Compliance</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Business Compliance</h1>
                  <p className="text-sm text-[#64748B]">We handle your statutory compliance so you can focus on growing your business.</p>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-700 pt-2">
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> ROC Filings</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Company Incorporation</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Annual Compliance</li>
                  </ul>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-xl overflow-hidden border border-[#E2E8F0] shadow-md aspect-[16/10]">
                    <img alt="Corporate conference room meeting" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAmiH9i8fsEBMK-t1w1nT-N0kOSnoaI8mqKuDOZs5q7Tqmgfs6ozYV5Sqhg31jWCpCX7vDFHECsCtdvE101CO3yoSCicHsBkPEsijlvWJ3_XPdcC90rY-ruWgGX3yfPqQvXcv2o2H97HF3j_CYgWUPX-Ikx2lD45CqVKLGqEdyx7PJKZQSE2snlKc5ls1SGq2rCR1Dl-fQBqvsgfVmpuBuK3-wUq97Gv68Aa8fzh090fHoKygc3-Rlw" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 4: AUDIT & ASSURANCE */}
        {activeView === 'audit' && (
          <div className="page-view active" id="view-audit">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="text-xs text-[#64748B] mb-6 flex items-center gap-2">
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('home')}>Home</button>
                <span>›</span>
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('services')}>Services</button>
                <span>›</span>
                <span className="text-[#0B1528] font-semibold">Audit &amp; Assurance</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Audit &amp; Assurance</h1>
                  <p className="text-sm text-[#64748B]">Independent audits and assurance services you can rely on.</p>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-700 pt-2">
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Statutory Audit</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Tax Audit</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Internal Audit</li>
                  </ul>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-xl overflow-hidden border border-[#E2E8F0] shadow-md aspect-[16/10]">
                    <img alt="Audit review handshake and documents" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDBAsmVKxxA63JkM7_a5L8g9PyMfPm-k3SLYRiUo6881qGfphtIrpm2YFbfloTuMoJndWV-A08efcer1o-WV30rN821q7osW8jmtTo6RCuQlV8cfXDZBlK9dYXRfd1XtVRQz-DS315zCblokZr23knR_PCD9kjHAJBoIf_EVExI7rxsjFu2Q_htvTJQN3z5amCvDNroFhVmtNImYyDL3mFSaxPM0wp_XyfvRiaHZS8ZvULYDdlqBp8b" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 5: PAYROLL SERVICES */}
        {activeView === 'payroll' && (
          <div className="page-view active" id="view-payroll">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="text-xs text-[#64748B] mb-6 flex items-center gap-2">
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('home')}>Home</button>
                <span>›</span>
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('services')}>Services</button>
                <span>›</span>
                <span className="text-[#0B1528] font-semibold">Payroll Services</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Payroll Services</h1>
                  <p className="text-sm text-[#64748B]">Complete payroll processing with compliance and confidentiality.</p>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-xl overflow-hidden border border-[#E2E8F0] shadow-md aspect-[16/10]">
                    <img alt="Payroll calculation and team meeting" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDhOflZWcQx3ezEmfSxbQ1OxfoT4zXvl5WRXK-2M_9LeGzPYligKElf0cW3505Ffm9QEbimXsVnstI461PJOVshnWZ9dA-avWtHjEgxpGVG0EZNWMWgBWsK9SG1PpfmfcYZqX8xdR9qRQH0PsrhX5Gl0sYev3AMEBs-bW6i7qbPrLZykxKVEcf_nakU3Otrfzoi5XB32kurq1xlbjqwbgOu4WqGqc6p-wRpZeumklGETuDLih6FnqwQ" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 6: STARTUP SERVICES */}
        {activeView === 'startup' && (
          <div className="page-view active" id="view-startup">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="text-xs text-[#64748B] mb-6 flex items-center gap-2">
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('home')}>Home</button>
                <span>›</span>
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('services')}>Services</button>
                <span>›</span>
                <span className="text-[#0B1528] font-semibold">Startup Services</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Startup Services</h1>
                  <p className="text-sm text-[#64748B]">Everything a startup needs to launch, comply, and grow.</p>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-xl overflow-hidden border border-[#E2E8F0] shadow-md aspect-[16/10]">
                    <img alt="Startup team collaborating around computer" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDkv2E09EuFNtR0vEZB4uej5BGyZQQzSeAXqsB4FtL8gqmDZPFPJoNBFCoTY99vKEbSXXr5Kg57pu3EML247lJLR10d1kREBmQJi2LsfqopzyWF8diElDodAz1BiEWcbGwYmkHbByOtpEwfcytNNOhaZOO3e6ELAvJPgNt-uK7EzIV4-vm-KqBOx04xhReocoJj-mdoWDb4qXobY-nse-UnhRhjaRzHKsvU-qdBm_FXCbpmYvFK686s" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 7: INTERNATIONAL TAXATION */}
        {activeView === 'intl-tax' && (
          <div className="page-view active" id="view-intl-tax">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="text-xs text-[#64748B] mb-6 flex items-center gap-2">
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('home')}>Home</button>
                <span>›</span>
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('services')}>Services</button>
                <span>›</span>
                <span className="text-[#0B1528] font-semibold">International Taxation</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">International Taxation</h1>
                  <p className="text-sm text-[#64748B]">Global tax solutions for individuals and businesses.</p>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-xl overflow-hidden border border-[#E2E8F0] shadow-md aspect-[16/10]">
                    <img alt="World globe on desk representing international taxation" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBlWipI3YaFZ-9W1RCsz2W1MWq4kzFcNoIo5b7mJ2Fcl2Lbiv5z9H9MLY6TSTjk58TfKaWe1Awuf7wR0hqPAZ57exlxzo4GnyIQCz68uKgcLxZOTgIoEYVJgRwNXQ7AfeNu8TwVSiKJfpiBluHSgy7amWZIwqIXzFYEckA_dM9T58v_rP7J-8teaVW1n2NyoPHz1ZAYXzmFD59HTdLkbUw4YbLU3sGsGrrsp0j45QMtl5zXpQSWBPNi" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 8: OTHER SERVICES */}
        {activeView === 'other-services' && (
          <div className="page-view active" id="view-other-services">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="text-xs text-[#64748B] mb-6 flex items-center gap-2">
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('home')}>Home</button>
                <span>›</span>
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('services')}>Services</button>
                <span>›</span>
                <span className="text-[#0B1528] font-semibold">Other Services</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Other Services</h1>
                  <p className="text-sm text-[#64748B]">Other professional services to support your business needs.</p>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-xl overflow-hidden border border-[#E2E8F0] shadow-md aspect-[16/10]">
                    <img alt="Consultants discussing contract document" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB3U6--hQtVA7gg5zF2BUPY8b8qDkZN9qWvx6xlAhwbS1_YJG1gbYfxdDTDB_mCSzUO-Oq9AWhQhoyN_rC8SxHkawog9p500dPbBwziCk77YjItyYCsAPxgGizrShHaT9euxqB3Rp9OSzt8ZoXS4WGtoNGzZXtHmSD78kDYe4YoFplEkmuWU-h1ydceJ85c7tpurymff6mvYsMyKbXNp1F78y3FdeL3YU9Bbz6zrpLJ-k-Y_B10EDc0" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: PRICING PLANS */}
        {activeView === 'pricing' && (
          <div className="page-view active" id="view-pricing">
            <Pricing onSelectPlan={() => navigateTo('contact')} />
          </div>
        )}

        {/* VIEW 4: ABOUT US */}
        {activeView === 'about' && (
          <div className="page-view active" id="view-about">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">ABOUT VFINFIT</span>
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">About Us</h1>
                  <p className="text-sm text-[#64748B] leading-relaxed">
                    VFinFit is a team of qualified tax professionals, consultants, and compliance experts dedicated to simplifying taxation and regulatory complexities for businesses and individuals.
                  </p>
                  <p className="text-sm text-[#64748B] leading-relaxed">
                    We combine expertise with technology to deliver accurate, timely, and reliable solutions.
                  </p>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-xl overflow-hidden border border-[#E2E8F0] shadow-lg aspect-[4/3]">
                    <img alt="Professional modern executive headquarters" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuANgObBCStCNZ7qwZwhZziCaeYn3QuMiGunjIIVovjZnBAWxeLsmgKBNkDH3lHW_W6ZsJBTxadZh7RKYASlzdQ8IVvL6sR68rq5ay9DzsuxXh3kUt0dFYCCcel7SXUH2676CGSnbUNQad3xFzhMO60RKt8NTThzjjNCvb0_b-076JfKA3CsMYJfOMGJxjrlwKZqtLD1v0RzmWKGxWWYTCVeLNpc8_ANl2auJgT-WcfP01Hduc5tebes" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 5: RESOURCES */}
        {activeView === 'resources' && (
          <div className="page-view active" id="view-resources">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="max-w-2xl mb-8">
                <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Resources</h1>
                <p className="text-xs sm:text-sm text-[#64748B] mt-2">Stay updated with the latest tax news, updates, and useful resources.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between hover:shadow-md transition">
                  <div>
                    <span className="font-bold text-[#2563EB] uppercase tracking-wider text-[10px] bg-blue-50 px-2 py-0.5 rounded">TAX UPDATE</span>
                    <h3 className="font-bold text-sm text-[#0B1528] mt-3">GST Return Filing Due Dates</h3>
                    <p className="text-xs text-[#64748B] mt-2">Stay updated with the latest GST filing deadlines and compliance requirements.</p>
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between hover:shadow-md transition">
                  <div>
                    <span className="font-bold text-emerald-600 uppercase tracking-wider text-[10px] bg-emerald-50 px-2 py-0.5 rounded">GUIDE</span>
                    <h3 className="font-bold text-sm text-[#0B1528] mt-3">How to Save Tax on Salary</h3>
                    <p className="text-xs text-[#64748B] mt-2">Simple ways to maximize your tax savings effectively this assessment year.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 6: CONTACT US */}
        {activeView === 'contact' && (
          <div className="page-view active" id="view-contact">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="max-w-xl mb-10">
                <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Contact Us</h1>
                <p className="text-xs sm:text-sm text-[#64748B] mt-2">We're here to help. Reach out to us for any queries or support.</p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* Contact Information */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="flex items-start space-x-3.5">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#0B1528]">Phone</div>
                      <div className="text-xs text-[#64748B] mt-0.5">+91 99053 58035</div>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3.5">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#0B1528]">Email</div>
                      <div className="text-xs text-[#64748B] mt-0.5">support@vfinfit.com</div>
                    </div>
                  </div>
                </div>

                {/* Right Message Form Column (Connected to Supabase/n8n/WhatsApp/Google Sheets) */}
                <div className="lg:col-span-7">
                  <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-sm">
                    <h3 className="text-base font-bold text-[#0B1528] mb-5">Send us a message</h3>

                    {contactStatus && (
                      <div className={`p-3.5 mb-4 rounded-lg text-xs font-medium ${contactStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'}`}>
                        {contactStatus.msg}
                      </div>
                    )}

                    <form className="space-y-4 text-xs" onSubmit={handleContactSubmit}>
                      <div>
                        <input
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] focus:ring-1 focus:ring-[#2563EB] focus:border-[#2563EB] text-xs"
                          placeholder="Your Name"
                          required
                          type="text"
                          value={contactForm.name}
                          onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        />
                      </div>
                      <div>
                        <input
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] focus:ring-1 focus:ring-[#2563EB] focus:border-[#2563EB] text-xs"
                          placeholder="Email Address"
                          required
                          type="email"
                          value={contactForm.email}
                          onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        />
                      </div>
                      <div>
                        <input
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] focus:ring-1 focus:ring-[#2563EB] focus:border-[#2563EB] text-xs"
                          placeholder="Phone Number"
                          type="tel"
                          value={contactForm.phone}
                          onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                        />
                      </div>
                      <div>
                        <select
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] focus:ring-1 focus:ring-[#2563EB] focus:border-[#2563EB] text-xs text-slate-600"
                          value={contactForm.subject}
                          onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                        >
                          <option value="">Select Subject</option>
                          <option>GST Consultation</option>
                          <option>Income Tax Filing</option>
                          <option>Company Incorporation</option>
                          <option>Audit &amp; Assurance</option>
                          <option>Other Services</option>
                        </select>
                      </div>
                      <div>
                        <textarea
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] focus:ring-1 focus:ring-[#2563EB] focus:border-[#2563EB] text-xs"
                          placeholder="Your Message"
                          required
                          rows="4"
                          value={contactForm.message}
                          onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                        ></textarea>
                      </div>
                      <div className="pt-2">
                        <MetalButton
                          variant="primary"
                          className="w-full h-11 text-xs font-bold tracking-tight"
                          type="submit"
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? 'Sending Message...' : 'Send Message'}
                        </MetalButton>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 7: CUSTOMER PORTAL LOGIN & SIGNUP */}
        {activeView === 'client-login' && (
          <div className="page-view active" id="view-client-login">
            <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 py-12">
              <div className="w-full max-w-md bg-[#1D24AB] border border-[#151a82] rounded-2xl shadow-2xl p-8 text-white">
                
                {/* Header with White Logo */}
                <div className="text-center mb-6">
                  <img src="/vfinfit-logo-white.png" alt="vFINFIT" className="h-12 w-auto mx-auto mb-3 object-contain" />
                  <h1 className="text-2xl font-bold font-bai text-white tracking-[-0.02em]">
                    {clientMode === 'login' ? 'Customer Portal Login' : 'Create Vault Account'}
                  </h1>
                  <p className="text-xs text-blue-100/80 mt-1">
                    {clientMode === 'login'
                      ? 'Access your account to manage your statutory compliance, filings, and vault.'
                      : 'Open your DICGC protected statutory compliance account (India).'}
                  </p>
                </div>

                {/* Mode Segmented Toggle: Sign In / Create Account */}
                <div className="mb-6 p-1 bg-white/10 rounded-lg flex items-center border border-white/20 text-xs font-medium">
                  <button
                    type="button"
                    className={`flex-1 py-2 px-3 rounded-md font-semibold text-xs transition duration-200 cursor-pointer ${
                      clientMode === 'login'
                        ? 'bg-[#FFFF00] text-[#1D24AB] shadow-sm font-bold'
                        : 'text-white/80 hover:text-white'
                    }`}
                    onClick={() => { setClientMode('login'); setClientAuthStatus(null); }}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    className={`flex-1 py-2 px-3 rounded-md font-semibold text-xs transition duration-200 cursor-pointer ${
                      clientMode === 'signup'
                        ? 'bg-[#FFFF00] text-[#1D24AB] shadow-sm font-bold'
                        : 'text-white/80 hover:text-white'
                    }`}
                    onClick={() => { setClientMode('signup'); setClientAuthStatus(null); }}
                  >
                    Create Account
                  </button>
                </div>

                {clientAuthStatus && (
                  <div className={`p-3 mb-4 rounded-lg text-xs font-medium ${clientAuthStatus.type === 'success' ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40' : 'bg-rose-500/20 text-rose-200 border border-rose-400/40'}`}>
                    {clientAuthStatus.msg}
                  </div>
                )}

                <form className="space-y-4 text-xs" onSubmit={handleClientLoginSubmit}>
                  {clientMode === 'signup' && (
                    <div>
                      <label className="block text-white/90 font-medium mb-1">Full Name</label>
                      <input
                        className="w-full px-3.5 py-2.5 rounded-lg border border-white/20 bg-white/10 text-white placeholder-blue-200/60 focus:bg-white/15 focus:ring-2 focus:ring-[#FFFF00] focus:border-[#FFFF00] text-xs outline-none"
                        placeholder="e.g. Vikram Malhotra"
                        required
                        type="text"
                        value={clientAuth.name}
                        onChange={(e) => setClientAuth({ ...clientAuth, name: e.target.value })}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-white/90 font-medium mb-1">
                      {clientMode === 'signup' ? 'Email Address' : 'Email Address / Mobile Number'}
                    </label>
                    <input
                      className="w-full px-3.5 py-2.5 rounded-lg border border-white/20 bg-white/10 text-white placeholder-blue-200/60 focus:bg-white/15 focus:ring-2 focus:ring-[#FFFF00] focus:border-[#FFFF00] text-xs outline-none"
                      placeholder={clientMode === 'signup' ? 'name@example.com' : 'Enter your email or mobile number'}
                      required
                      type={clientMode === 'signup' ? 'email' : 'text'}
                      value={clientAuth.emailOrPhone}
                      onChange={(e) => setClientAuth({ ...clientAuth, emailOrPhone: e.target.value })}
                    />
                  </div>

                  {clientMode === 'signup' && (
                    <div>
                      <label className="block text-white/90 font-medium mb-1">Mobile Number (Optional)</label>
                      <input
                        className="w-full px-3.5 py-2.5 rounded-lg border border-white/20 bg-white/10 text-white placeholder-blue-200/60 focus:bg-white/15 focus:ring-2 focus:ring-[#FFFF00] focus:border-[#FFFF00] text-xs outline-none"
                        placeholder="+91 98765 43210"
                        type="tel"
                        value={clientAuth.phone}
                        onChange={(e) => setClientAuth({ ...clientAuth, phone: e.target.value })}
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-white/90 font-medium">Password</label>
                      {clientMode === 'login' && (
                        <button
                          type="button"
                          className="text-[11px] text-[#FFFF00] hover:underline cursor-pointer"
                          onClick={handleForgotPassword}
                        >
                          Forgot Password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-white/20 bg-white/10 text-white placeholder-blue-200/60 focus:bg-white/15 focus:ring-2 focus:ring-[#FFFF00] focus:border-[#FFFF00] text-xs outline-none"
                        placeholder="••••••••"
                        required
                        type={showClientPassword ? 'text' : 'password'}
                        value={clientAuth.password}
                        onChange={(e) => setClientAuth({ ...clientAuth, password: e.target.value })}
                      />
                      <button
                        type="button"
                        onClick={() => setShowClientPassword(!showClientPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-200/70 hover:text-white cursor-pointer"
                      >
                        {showClientPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    {clientMode === 'login' ? (
                      <label className="flex items-center gap-2 cursor-pointer text-xs text-blue-100/90 select-none">
                        <input
                          type="checkbox"
                          checked={clientAuth.rememberMe}
                          onChange={(e) => setClientAuth({ ...clientAuth, rememberMe: e.target.checked })}
                          className="w-3.5 h-3.5 rounded border-white/20 accent-[#FFFF00]"
                        />
                        <span>Remember me</span>
                      </label>
                    ) : (
                      <label className="flex items-center gap-2 cursor-pointer text-xs text-blue-100/90 select-none">
                        <input
                          type="checkbox"
                          checked={clientAuth.agreeTerms}
                          onChange={(e) => setClientAuth({ ...clientAuth, agreeTerms: e.target.checked })}
                          className="w-3.5 h-3.5 rounded border-white/20 accent-[#FFFF00]"
                        />
                        <span>I agree to Terms &amp; Privacy Policy</span>
                      </label>
                    )}
                  </div>

                  <div className="pt-2">
                    <MetalButton
                      variant="gold"
                      className="w-full h-11 text-xs font-bold tracking-tight"
                      type="submit"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <span>Connecting...</span>
                      ) : (
                        <span>{clientMode === 'login' ? 'Sign In to Customer Portal' : 'Create Vault Account'}</span>
                      )}
                    </MetalButton>
                  </div>
                </form>

                <div className="text-center text-xs text-blue-100/80 mt-5">
                  {clientMode === 'login' ? (
                    <>
                      Don't have an account?{' '}
                      <button
                        type="button"
                        className="text-[#FFFF00] font-semibold hover:underline cursor-pointer"
                        onClick={() => { setClientMode('signup'); setClientAuthStatus(null); }}
                      >
                        Create an account.
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        className="text-[#FFFF00] font-semibold hover:underline cursor-pointer"
                        onClick={() => { setClientMode('login'); setClientAuthStatus(null); }}
                      >
                        Sign in here.
                      </button>
                    </>
                  )}
                </div>

                <div className="mt-8 pt-6 border-t border-white/20 text-center">
                  <div className="text-xs font-bold text-white">Kiosk / Employee Login</div>
                  <div className="text-xs text-blue-100/80 mt-0.5">
                    Staff or Franchisee?{' '}
                    <button className="text-[#FFFF00] font-bold hover:underline cursor-pointer" onClick={() => navigateTo('kiosk-login')}>
                      Employee / Admin Login.
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 8: KIOSK / EMPLOYEE LOGIN */}
        {activeView === 'kiosk-login' && (
          <div className="page-view active" id="view-kiosk-login">
            <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 py-12">
              <div className="w-full max-w-md bg-[#1D24AB] border border-[#151a82] rounded-2xl shadow-2xl p-8 text-white">
                
                <div className="text-center mb-6">
                  <img src="/vfinfit-logo-white.png" alt="vFINFIT" className="h-12 w-auto mx-auto mb-3 object-contain" />
                  <h1 className="text-2xl font-bold font-bai text-white tracking-[-0.02em]">
                    {staffMode === 'employee' ? 'Employee Login' : 'Kiosk Login'}
                  </h1>
                  <p className="text-xs text-blue-100/80 mt-1">
                    {staffMode === 'employee'
                      ? 'Access staff portal to review cases, filings, and client tasks.'
                      : 'Access terminal dashboard to manage on-premise client check-ins.'}
                  </p>
                </div>

                {/* Segmented Toggle */}
                <div className="mb-6 p-1 bg-white/10 rounded-lg flex items-center border border-white/20 text-xs font-medium">
                  <button
                    type="button"
                    className={`flex-1 py-2 px-3 rounded-md font-semibold text-xs transition duration-200 cursor-pointer ${
                      staffMode === 'kiosk'
                        ? 'bg-[#FFFF00] text-[#1D24AB] shadow-sm font-bold'
                        : 'text-white/80 hover:text-white'
                    }`}
                    onClick={() => setStaffMode('kiosk')}
                  >
                    Kiosk Login
                  </button>
                  <button
                    type="button"
                    className={`flex-1 py-2 px-3 rounded-md font-semibold text-xs transition duration-200 cursor-pointer ${
                      staffMode === 'employee'
                        ? 'bg-[#FFFF00] text-[#1D24AB] shadow-sm font-bold'
                        : 'text-white/80 hover:text-white'
                    }`}
                    onClick={() => setStaffMode('employee')}
                  >
                    Employee Login
                  </button>
                </div>

                {kioskAuthStatus && (
                  <div className={`p-3 mb-4 rounded-lg text-xs font-medium ${kioskAuthStatus.type === 'success' ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40' : 'bg-rose-500/20 text-rose-200 border border-rose-400/40'}`}>
                    {kioskAuthStatus.msg}
                  </div>
                )}

                <form className="space-y-4 text-xs" onSubmit={handleKioskLoginSubmit}>
                  <div>
                    <label className="block text-white/90 font-medium mb-1">
                      {staffMode === 'employee' ? 'Employee ID / Email' : 'Kiosk ID'}
                    </label>
                    <input
                      className="w-full px-3.5 py-2.5 rounded-lg border border-white/20 bg-white/10 text-white placeholder-blue-200/60 focus:bg-white/15 focus:ring-2 focus:ring-[#FFFF00] focus:border-[#FFFF00] text-xs outline-none"
                      placeholder={staffMode === 'employee' ? 'Enter your employee ID or email' : 'Enter your Kiosk ID'}
                      required
                      type="text"
                      value={kioskAuth.employeeId}
                      onChange={(e) => setKioskAuth({ ...kioskAuth, employeeId: e.target.value })}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-white/90 font-medium">
                        {staffMode === 'employee' ? 'Password' : 'Kiosk PIN / Password'}
                      </label>
                      <button
                        type="button"
                        className="text-[11px] text-[#FFFF00] hover:underline cursor-pointer"
                        onClick={() => alert('Please contact administrator for staff password reset.')}
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <input
                      className="w-full px-3.5 py-2.5 rounded-lg border border-white/20 bg-white/10 text-white placeholder-blue-200/60 focus:bg-white/15 focus:ring-2 focus:ring-[#FFFF00] focus:border-[#FFFF00] text-xs outline-none"
                      placeholder={staffMode === 'employee' ? 'Enter your password' : 'Enter your Kiosk PIN'}
                      required
                      type="password"
                      value={kioskAuth.password}
                      onChange={(e) => setKioskAuth({ ...kioskAuth, password: e.target.value })}
                    />
                  </div>
                  <div className="pt-2">
                    <MetalButton
                      variant="gold"
                      className="w-full h-11 text-xs font-bold tracking-tight"
                      type="submit"
                      disabled={isSubmitting}
                    >
                      {isSubmitting
                        ? 'Authenticating...'
                        : (staffMode === 'employee' ? 'Login to Employee Portal' : 'Login to Kiosk Portal')}
                    </MetalButton>
                  </div>
                </form>

                <div className="mt-6 pt-4 border-t border-white/20 text-center">
                  <button className="text-xs text-[#FFFF00] hover:underline font-semibold inline-flex items-center gap-1.5 transition cursor-pointer" onClick={() => navigateTo('client-login')}>
                    <span>←</span> Back to Customer Login
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* BEGIN: MainFooter (Comprehensive Enterprise & Compliance Footer) */}
      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 pt-16 pb-12 mt-auto text-xs relative z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Top Trust Highlights Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pb-12 mb-12 border-b border-slate-800">
            <div className="flex items-center gap-3.5 p-4 rounded-xl bg-slate-800/60 border border-slate-700/50">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-white text-sm">100% Tax Accuracy</div>
                <div className="text-slate-400 text-[11px]">Guaranteed compliant filings</div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-4 rounded-xl bg-slate-800/60 border border-slate-700/50">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                <Building className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-white text-sm">MCA & GST Verified</div>
                <div className="text-slate-400 text-[11px]">Authorized Indian tax partner</div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-4 rounded-xl bg-slate-800/60 border border-slate-700/50">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-white text-sm">Rapid Turnaround</div>
                <div className="text-slate-400 text-[11px]">24-hour statutory response</div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-4 rounded-xl bg-slate-800/60 border border-slate-700/50">
              <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-white text-sm">Toll-Free Helpline</div>
                <div className="text-slate-400 text-[11px]">1800-266-3456 (Mon–Sat)</div>
              </div>
            </div>
          </div>

          {/* 4-Column Main Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 pb-12 border-b border-slate-800">
            
            {/* Column 1: Brand & Corporate Info (4 cols) */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-3">
                <img 
                  src="/vfinfit-official-small-logo.png" 
                  alt="vFINFIT" 
                  className="w-10 h-10 rounded-xl object-contain bg-white p-1 border border-slate-700 shadow-md"
                />
                <div>
                  <span className="text-xl font-extrabold text-white tracking-tight">vFINFIT</span>
                  <div className="text-[10px] text-blue-400 font-semibold tracking-wider uppercase">Tax & Compliance Platform</div>
                </div>
              </div>

              <p className="text-slate-400 text-xs leading-relaxed">
                <strong className="text-white">Finance Fit, Business Hit.</strong> India's state-of-the-art compliance architecture delivering automated GST filings, Income Tax solutions, ROC governance, and strategic financial advisory for enterprises and MSMEs.
              </p>

              <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700/80 text-[11px] space-y-1 font-mono text-slate-300">
                <div className="text-white font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> FINT FIT TAXEX TAX SOLUTION OPC PVT LTD
                </div>
                <div className="text-slate-400">CIN: <span className="text-slate-200">U74999WB2026OPC123456</span></div>
              </div>

              {/* Social Media Links */}
              <div>
                <div className="text-xs font-semibold text-white mb-3">Connect With Us</div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {/* Instagram */}
                  <a
                    href="https://www.instagram.com/vfinfit?utm_source=ig_web_button_share_sheet&igsi=ZDNlZDc0MzIxNw=="
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-pink-500 hover:to-purple-600 border border-slate-700 hover:border-pink-500 flex items-center justify-center text-slate-300 hover:text-white transition-all transform hover:-translate-y-0.5 shadow-sm"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>

                  {/* WhatsApp */}
                  <a
                    href="https://wa.me/919155790532"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-emerald-600 border border-slate-700 hover:border-emerald-500 flex items-center justify-center text-slate-300 hover:text-white transition-all transform hover:-translate-y-0.5 shadow-sm"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </a>

                  {/* Twitter / X */}
                  <a
                    href="https://twitter.com/vfinfit"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Twitter / X"
                    className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-500 flex items-center justify-center text-slate-300 hover:text-white transition-all transform hover:-translate-y-0.5 shadow-sm"
                  >
                    <Twitter className="w-4 h-4" />
                  </a>

                  {/* LinkedIn */}
                  <a
                    href="https://linkedin.com/company/vfinfit"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-blue-600 border border-slate-700 hover:border-blue-500 flex items-center justify-center text-slate-300 hover:text-white transition-all transform hover:-translate-y-0.5 shadow-sm"
                  >
                    <Linkedin className="w-4 h-4" />
                  </a>

                  {/* Email Direct */}
                  <a
                    href="mailto:support@finfit.in"
                    aria-label="Email Us"
                    className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-indigo-600 border border-slate-700 hover:border-indigo-500 flex items-center justify-center text-slate-300 hover:text-white transition-all transform hover:-translate-y-0.5 shadow-sm"
                  >
                    <Mail className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>

            {/* Column 2: Core Services (3 cols) */}
            <div className="lg:col-span-3 space-y-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-400" /> Statutory Services
              </h3>
              <ul className="space-y-2 text-slate-400">
                <li>
                  <button onClick={() => navigateTo('services')} className="hover:text-white transition-colors flex items-center gap-1.5 text-left">
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600" /> GST Registration & Return Filing
                  </button>
                </li>
                <li>
                  <button onClick={() => navigateTo('services')} className="hover:text-white transition-colors flex items-center gap-1.5 text-left">
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600" /> Income Tax & ITR E-Filing
                  </button>
                </li>
                <li>
                  <button onClick={() => navigateTo('services')} className="hover:text-white transition-colors flex items-center gap-1.5 text-left">
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600" /> MCA & ROC Corporate Compliance
                  </button>
                </li>
                <li>
                  <button onClick={() => navigateTo('services')} className="hover:text-white transition-colors flex items-center gap-1.5 text-left">
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600" /> Trademark & IP Protection
                  </button>
                </li>
                <li>
                  <button onClick={() => navigateTo('services')} className="hover:text-white transition-colors flex items-center gap-1.5 text-left">
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600" /> Startup India & DPIIT Registration
                  </button>
                </li>
                <li>
                  <button onClick={() => navigateTo('services')} className="hover:text-white transition-colors flex items-center gap-1.5 text-left">
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600" /> Accounting, Bookkeeping & CFO
                  </button>
                </li>
                <li>
                  <button onClick={() => navigateTo('services')} className="hover:text-white transition-colors flex items-center gap-1.5 text-left">
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600" /> TDS Returns & Payroll Structuring
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Portals & Quick Nav (2 cols) */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-emerald-400" /> Portals & Apps
              </h3>
              <ul className="space-y-2 text-slate-400">
                <li>
                  <button onClick={() => navigateTo('client-login')} className="hover:text-blue-400 font-semibold transition-colors flex items-center gap-1 text-white">
                    <ArrowUpRight className="w-3.5 h-3.5 text-blue-400" /> Customer Login
                  </button>
                </li>
                <li>
                  <button onClick={() => navigateTo('kiosk-login')} className="hover:text-amber-400 font-semibold transition-colors flex items-center gap-1 text-slate-300">
                    <ArrowUpRight className="w-3.5 h-3.5 text-amber-400" /> Employee / Kiosk
                  </button>
                </li>
                <li>
                  <a href="/dashboard.html" className="hover:text-emerald-400 font-semibold transition-colors flex items-center gap-1 text-slate-300">
                    <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" /> Financial OS
                  </a>
                </li>
                <li>
                  <button onClick={() => navigateTo('about')} className="hover:text-white transition-colors">About vFINFIT</button>
                </li>
                <li>
                  <button onClick={() => navigateTo('pricing')} className="hover:text-white transition-colors">Pricing & Plans</button>
                </li>
                <li>
                  <button onClick={() => navigateTo('resources')} className="hover:text-white transition-colors">Resources & Tools</button>
                </li>
                <li>
                  <button onClick={() => navigateTo('contact')} className="hover:text-white transition-colors">Contact Support</button>
                </li>
              </ul>
            </div>

            {/* Column 4: Contact, Address & Helplines (3 cols) */}
            <div className="lg:col-span-3 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-pink-400" /> Contact & Offices
              </h3>

              {/* Patna HQ Address */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-200 uppercase tracking-wide flex items-center gap-1">
                  <span>🏢 Corporate Headquarters:</span>
                </div>
                <address className="not-italic text-slate-400 text-xs leading-relaxed pl-3 border-l-2 border-slate-700">
                  54/Bhub, 5th Floor, Maurya Lok Complex,<br />
                  Block C, Patna, Bihar — 800001, India
                </address>
              </div>

              {/* Phone & Toll-Free */}
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-semibold text-slate-200 uppercase tracking-wide flex items-center gap-1">
                  <span>📞 Phone & Helpline:</span>
                </div>
                <div className="space-y-1 pl-3 border-l-2 border-slate-700 text-xs">
                  <div>
                    <a href="tel:18002663456" className="text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1">
                      1800-266-3456 <span className="text-[10px] text-slate-400 font-normal">(Toll Free)</span>
                    </a>
                  </div>
                  <div className="text-slate-300">
                    <a href="tel:+919155790532" className="hover:text-white transition">+91 9155790532</a> / <a href="tel:+919905358035" className="hover:text-white transition">+91 9905358035</a>
                  </div>
                </div>
              </div>

              {/* Email Addresses */}
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-semibold text-slate-200 uppercase tracking-wide flex items-center gap-1">
                  <span>✉️ Email Inquiries:</span>
                </div>
                <div className="space-y-1 pl-3 border-l-2 border-slate-700 text-xs">
                  <div>
                    <a href="mailto:support@finfit.in" className="text-slate-300 hover:text-white transition">support@finfit.in</a>
                  </div>
                  <div>
                    <a href="mailto:finfitmr@gmail.com" className="text-slate-300 hover:text-white transition">finfitmr@gmail.com</a>
                  </div>
                </div>
              </div>

              {/* Business Hours */}
              <div className="text-[11px] text-slate-400 pt-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Mon – Sat: 9:00 AM – 7:00 PM IST</span>
              </div>
            </div>

          </div>

          {/* Statutory & Regulatory Trust Bar */}
          <div className="py-6 border-b border-slate-800 text-[11px] text-slate-400 leading-relaxed">
            <p>
              <strong className="text-slate-200 font-semibold">Statutory & Regulatory Disclosure:</strong> vFINFIT (operated by FINT FIT TAXEX TAX SOLUTION OPC PVT LTD) is an authorized digital tax technology and compliance facilitation partner. All tax returns, registrations, and corporate filings are submitted in accordance with the Income Tax Act 1961, CGST/SGST Acts 2017, and the Companies Act 2013. Client data is protected with 256-bit TLS encryption.
            </p>
          </div>

          {/* Bottom Copyright and Legal Links */}
          <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-slate-400 text-[11px]">
            <div className="flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <p>© {new Date().getFullYear()} FINT FIT TAXEX TAX SOLUTION OPC PVT LTD. All rights reserved.</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-slate-400">
              <button onClick={() => navigateTo('contact')} className="hover:text-white transition">Privacy Policy</button>
              <span>•</span>
              <button onClick={() => navigateTo('contact')} className="hover:text-white transition">Terms of Service</button>
              <span>•</span>
              <button onClick={() => navigateTo('contact')} className="hover:text-white transition">Security & Trust</button>
              <span>•</span>
              <button onClick={() => navigateTo('contact')} className="hover:text-white transition">Refund Policy</button>
              <span>•</span>
              <button onClick={() => navigateTo('contact')} className="hover:text-white transition">Grievance Officer</button>
            </div>
          </div>

        </div>
      </footer>
      {/* END: MainFooter */}

    </div>
  );
}
