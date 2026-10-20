import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, MapPin, Phone, Mail, Clock, ShieldCheck, ExternalLink, Instagram, Linkedin, Twitter, MessageSquare, ArrowUpRight, ChevronRight, Building, FileText, CheckCircle2, Globe } from 'lucide-react';
import { submitCallbackLead } from '../services/leadService';
import { supabase, authService } from '../services/supabaseAuth';
import GoogleReviewsBadge from '../components/GoogleReviewsBadge';
import AppDownloadSection from '../components/AppDownloadSection';
import TaxNewsStream3D from '../components/TaxNewsStream3D';
import Pricing from '../components/Pricing';
import TestimonialsMarquee from '../components/TestimonialsMarquee';
import { CTAButton } from '../components/ui/button';
import CinematicFooter from '../components/ui/motion-footer';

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
  const [clientMode, setClientMode] = useState('login'); // 'login', 'otp', or 'signup'
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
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
      setActiveView('home');
      if (viewParam !== 'staff') window.location.replace('/?login=staff');
    } else if (viewParam) {
      setActiveView(viewParam);
    }

    // Global Dynamic Mouse Glow Tracker for All Buttons
    const handleGlobalButtonMouseMove = (e) => {
      const btn = e.target.closest('button, .btn-cta-spotlight, .footer-glass-pill, a');
      if (btn) {
        const rect = btn.getBoundingClientRect();
        btn.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
        btn.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
      }
    };
    window.addEventListener('mousemove', handleGlobalButtonMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleGlobalButtonMouseMove);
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
      if (clientMode === 'otp') {
        if (!otpSent) {
          if (!clientAuth.emailOrPhone || !clientAuth.emailOrPhone.includes('@')) {
            setClientAuthStatus({ type: 'error', msg: 'Please enter a valid email address to receive your OTP.' });
            setIsSubmitting(false);
            return;
          }
          res = await authService.sendOTP(clientAuth.emailOrPhone, { type: 'login' });
          if (res.success) {
            setOtpSent(true);
            setClientAuthStatus({ type: 'success', msg: `A 6-digit verification code has been dispatched to ${clientAuth.emailOrPhone}. Check your inbox.` });
          } else {
            setClientAuthStatus({ type: 'error', msg: res.error || 'Failed to send OTP code.' });
          }
          setIsSubmitting(false);
          return;
        } else {
          if (!otpCode || otpCode.trim().length < 6) {
            setClientAuthStatus({ type: 'error', msg: 'Please enter the 6-digit verification code sent to your email.' });
            setIsSubmitting(false);
            return;
          }
          res = await authService.verifyOTP(clientAuth.emailOrPhone, otpCode.trim());
        }
      } else if (clientMode === 'signup') {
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
      } else if (res.requiresEmailConfirmation) {
        setClientAuthStatus({ type: 'success', msg: 'Check your email to verify your account, then sign in. You can request another verification email if needed.' });
      } else {
        const dest = res.targetWorkspace || '/client';
        const roleMsg = dest === '/admin'
          ? 'Administrator credentials recognized. Redirecting to Company OS...'
          : dest === '/kiosk'
          ? 'Staff credentials recognized. Redirecting to Kiosk Workspace...'
          : 'Authentication successful! Redirecting to client portal...';

        setClientAuthStatus({
          type: 'success',
          msg: clientMode === 'signup'
            ? 'Account registered successfully. Redirecting...'
            : roleMsg
        });
        setTimeout(() => {
          window.location.href = dest;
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
      setClientAuthStatus({ type: 'error', msg: 'Please enter your registered email address above, then click Forgot Password.' });
      return;
    }
    try {
      const res = await authService.resetPasswordForEmail(input);
      if (res.success) {
        setClientAuthStatus({ type: 'success', msg: `Password reset instructions have been sent to ${input}. Please check your inbox and spam folder.` });
      } else {
        setClientAuthStatus({ type: 'error', msg: res.error || `Password reset link could not be sent to ${input}.` });
      }
    } catch (e) {
      setClientAuthStatus({ type: 'error', msg: e.message || `Password reset link could not be sent to ${input}.` });
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    setClientAuthStatus(null);
    try {
      const res = await authService.signInWithGoogle();
      if (!res.success) {
        setClientAuthStatus({ type: 'error', msg: res.error || 'Failed to initialize Google Sign In.' });
        setIsSubmitting(false);
      }
    } catch (err) {
      setClientAuthStatus({ type: 'error', msg: 'Google Sign In error: ' + err.message });
      setIsSubmitting(false);
    }
  };

  // Handle Kiosk / Employee Login Submission directly on stitch auth box
  const handleKioskLoginSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setKioskAuthStatus(null);
    try {
      const inputId = kioskAuth.employeeId.trim();
      const email = inputId;
      const targetRole = staffMode === 'employee' ? 'EMPLOYEE' : 'AGENT';
      
      const res = await authService.signIn({
        email,
        password: kioskAuth.password,
        roleHint: targetRole
      });

      if (!res.success) {
        setKioskAuthStatus({ type: 'error', msg: res.error || `Invalid ${staffMode === 'employee' ? 'Employee ID' : 'Kiosk ID'} or password.` });
      } else {
        // Server-authoritative workspace routing: credentials -> authenticated identity -> server-verified role -> authorized workspace
        const serverRole = res.user?.role;
        const dest = res.targetWorkspace || ({ ADMIN: '/admin', AGENT: '/kiosk', EMPLOYEE: '/employee', CUSTOMER: '/client' }[serverRole] || '/client');
        const roleMsg = dest === '/client'
          ? 'Client credentials recognized. Routing strictly to Client Portal...'
          : dest === '/admin'
          ? 'Administrator credentials recognized. Redirecting to Company OS...'
          : dest === '/employee'
          ? 'Staff credentials recognized. Redirecting to Employee Workspace...'
          : 'Authenticated successfully! Redirecting to Kiosk Workspace...';

        setKioskAuthStatus({ type: 'success', msg: roleMsg });
        setTimeout(() => {
          window.location.href = dest;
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
            <button
              className="h-9 px-4 rounded-lg text-xs sm:text-sm font-bold bg-[#FFFF00] text-[#1D24AB] hover:bg-yellow-300 transition-all shadow-sm hover:shadow-md hover:scale-105 active:scale-95 flex items-center justify-center cursor-pointer"
              onClick={() => navigateTo('client-login')}
            >
              Customer Portal
            </button>
            <CTAButton
              variant="emerald"
              size="sm"
              className="h-9 px-4 text-xs sm:text-sm font-bold tracking-tight shadow-md"
              onClick={() => {
                if (onOpenCallback) onOpenCallback();
                else navigateTo('contact');
              }}
            >
              Get a Call Back
            </CTAButton>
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
                    <CTAButton
                      variant="primary"
                      size="xl"
                      className="px-8 py-3.5 text-sm font-bold tracking-tight shadow-lg"
                      onClick={() => navigateTo('services')}
                    >
                      Explore Services
                    </CTAButton>
                    <CTAButton
                      variant="glass"
                      size="xl"
                      icon={false}
                      className="px-8 py-3 text-sm font-bold text-slate-800 border-slate-300"
                      onClick={() => navigateTo('contact')}
                    >
                      Book a Free Consultation
                    </CTAButton>
                  </div>

                  {/* Trust Badges Row */}
                  <div className="grid grid-cols-3 gap-6 pt-10 border-t border-[#E2E8F0]">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-200/80 shadow-xs flex items-center justify-center text-[#1D24AB] flex-shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2"></path></svg>
                      </div>
                      <div>
                        <div className="font-bold text-base text-[#1D24AB]">100%</div>
                        <div className="text-xs text-[#64748B] font-medium">Compliance Focused</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-200/80 shadow-xs flex items-center justify-center text-[#1D24AB] flex-shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2"></path></svg>
                      </div>
                      <div>
                        <div className="font-bold text-base text-[#1D24AB]">500+</div>
                        <div className="text-xs text-[#64748B] font-medium">Clients Served</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-200/80 shadow-xs flex items-center justify-center text-[#1D24AB] flex-shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 14l9-5-9-5-9 5 9 5zm0 7l9-5-9-5-9 5 9 5z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2"></path></svg>
                      </div>
                      <div>
                        <div className="font-bold text-base text-[#0B1528]">Expert</div>
                        <div className="text-xs text-[#64748B] font-medium">Tax Professionals</div>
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

              {/* Single Forward Marquee with Alpha Mask */}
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
                    },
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
                    },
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

            {/* CLIENT TESTIMONIALS & TRUST SECTION */}
            <div className="py-12 bg-white">
              <TestimonialsMarquee onNavigate={navigateTo} />
            </div>

            {/* APP DOWNLOAD BOX SECTION - HOMEPAGE ONLY */}
            <div className="pt-8 pb-16 sm:pb-24">
              <AppDownloadSection />
            </div>
          </div>
        )}


        {/* VIEW 2: SERVICES HUB VIEW */}
        {activeView === 'services' && (
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-services">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Our Services</h1>
                <p className="text-sm text-[#64748B] mt-2">Comprehensive tax, compliance, and advisory services to keep you compliant and your business growing.</p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Sidebar Navigation */}
                <div className="lg:col-span-3">
                  <div className="bg-white/90 backdrop-blur-md border border-[#E2E8F0] rounded-xl p-3 shadow-sm sticky top-28 space-y-1 text-xs font-medium text-slate-700">
                    <div className="px-3 py-2 uppercase tracking-wider font-bold text-[10px] text-slate-400">ALL SERVICES</div>
                    <button className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-blue-50/80 transition" onClick={() => navigateTo('gst')}>GST Compliance</button>
                    <button className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-blue-50/80 transition" onClick={() => navigateTo('income-tax')}>Income Tax Services</button>
                    <button className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-blue-50/80 transition" onClick={() => navigateTo('business-comp')}>Business Compliance</button>
                    <button className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-blue-50/80 transition" onClick={() => navigateTo('audit')}>Audit &amp; Assurance</button>
                    <button className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-blue-50/80 transition" onClick={() => navigateTo('payroll')}>Payroll Services</button>
                    <button className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-blue-50/80 transition" onClick={() => navigateTo('startup')}>Startup Services</button>
                    <button className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-blue-50/80 transition" onClick={() => navigateTo('intl-tax')}>International Taxation</button>
                    <button className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-blue-50/80 transition" onClick={() => navigateTo('other-services')}>Other Services</button>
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
                    <div key={s.id} className="bg-white/90 backdrop-blur-md border border-[#E2E8F0] rounded-xl p-5 hover:border-[#2563EB] hover:shadow-md transition flex items-center justify-between shadow-xs group">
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
              <div className="mt-12 bg-white/90 backdrop-blur-md border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                <div>
                  <h4 className="text-lg font-bold text-[#0B1528]">Need a custom solution for your business?</h4>
                  <p className="text-xs text-[#64748B] mt-1">Talk to our experts and get personalized support.</p>
                </div>
                <CTAButton
                  variant="dark"
                  size="default"
                  onClick={() => navigateTo('contact')}
                >
                  Contact Us
                </CTAButton>
              </div>
            </div>
          </div>
        )}


        {/* SUB-PAGE 1: GST COMPLIANCE */}
        {activeView === 'gst' && (
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-gst">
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
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">GST Compliance &amp; Returns</h1>
                  <p className="text-sm text-[#64748B]">End-to-end GST solutions (GSTR-1, GSTR-3B, GSTR-9/9C audit, LUT filing, E-Invoicing &amp; DRC-01 notices) to keep your business 100% compliant and penalty-free.</p>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-700 pt-2">
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Instant GST Registration &amp; State Jurisdiction Approval</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Monthly/Quarterly GSTR-1, GSTR-3B, QRMP Filing</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> 2B vs Purchase Register AI Input Tax Credit (ITC) Matching</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Section 73/74 Show Cause Notice &amp; DRC-01 Legal Defense</li>
                  </ul>
                  <div className="pt-3">
                    <CTAButton variant="primary" size="default" onClick={() => navigateTo('contact')}>
                      File GST Returns with CA
                    </CTAButton>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-2xl overflow-hidden border border-white/80 shadow-lg aspect-[16/10] backdrop-blur-md">
                    <img alt="Tax and GST documents calculation" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBmuSCsEGYB5mWyn43x8NThAqphd3XPA42lurN0DIuDu--XGMfHrgPlFWjkOrjCU2l_Mml4a25IhVMo8_G2r4GcrfJ4u-qeSFE6yutpIOjiCGrBv5sCRBTLLoobiGmyseLnPQs_Uh5eGGA_biJCDaY8wJks2uOwQM5d7p0ql6J-8p9lBYSaR5rcfVI3z3ZJBcbiGbpBtKdFvBQRWA18K9pharqYC-IdBoljZrN7dIZfVQ7pcb0kn7lV" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 2: INCOME TAX SERVICES */}
        {activeView === 'income-tax' && (
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-income-tax">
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
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Income Tax &amp; ITR E-Filing</h1>
                  <p className="text-sm text-[#64748B]">Smart tax optimization for Salaried, Professionals, Traders &amp; Corporates under Old &amp; New Tax Regimes (Sec 115BAC) with ₹75,000 standard deduction.</p>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-700 pt-2">
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> ITR-1, ITR-2, ITR-3, ITR-4 (Presumptive 44AD/ADA) &amp; ITR-5/6</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Section 80C, 80D, 80CCD (NPS) &amp; Capital Gains Harvest Planning</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> TDS &amp; TCS 26AS / AIS / TIS Verification &amp; Fast Refund Tracking</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Section 143(1) Intimation &amp; 139(9) Defective Return Rectification</li>
                  </ul>
                  <div className="pt-3">
                    <CTAButton variant="primary" size="default" onClick={() => navigateTo('contact')}>
                      File ITR with Chartered Accountant
                    </CTAButton>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-2xl overflow-hidden border border-white/80 shadow-lg aspect-[16/10] backdrop-blur-md">
                    <img alt="Income tax calculating and papers" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDTv4HcuF6xNWc2Fb6-d48rFWOAhRgXMEWdxAF-p2_x-szcxMwQTwC93BDb5xzrYUN93LtmPEaYLPtv_h8HFLyrppdlTgGZ6OlfBmZ2nFelTnXeMJIqgbDd4dHaippinwSMnez4uEG3MFKnStr2gEJ4tVOp4164aJtfTZLaNdnHDPdjago4VAcLrHvakuV2ftYGqTeprD9zq6bXh_mc7VCVIrDNdmkx9iry5uBfDDevr4X24id4ktPp" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 3: BUSINESS COMPLIANCE */}
        {activeView === 'business-comp' && (
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-business-comp">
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
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">MCA ROC &amp; Corporate Governance</h1>
                  <p className="text-sm text-[#64748B]">Complete company lifecycle management: Pvt Ltd / LLP / OPC incorporation, annual statutory filings, board resolutions &amp; secretarial compliance.</p>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-700 pt-2">
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Form AOC-4 (Financials), MGT-7 (Annual Return) &amp; Form 11</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> SPICe+ Company &amp; FiLLiP LLP Incorporation within 48 Hours</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Director KYC (DIR-3 KYC), DPT-3 Return of Deposits &amp; MSME-1</li>
                  </ul>
                  <div className="pt-3">
                    <CTAButton variant="primary" size="default" onClick={() => navigateTo('contact')}>
                      Consult Corporate Secretary
                    </CTAButton>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-2xl overflow-hidden border border-white/80 shadow-lg aspect-[16/10] backdrop-blur-md">
                    <img alt="Corporate conference room meeting" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAmiH9i8fsEBMK-t1w1nT-N0kOSnoaI8mqKuDOZs5q7Tqmgfs6ozYV5Sqhg31jWCpCX7vDFHECsCtdvE101CO3yoSCicHsBkPEsijlvWJ3_XPdcC90rY-ruWgGX3yfPqQvXcv2o2H97HF3j_CYgWUPX-Ikx2lD45CqVKLGqEdyx7PJKZQSE2snlKc5ls1SGq2rCR1Dl-fQBqvsgfVmpuBuK3-wUq97Gv68Aa8fzh090fHoKygc3-Rlw" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 4: AUDIT & ASSURANCE */}
        {activeView === 'audit' && (
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-audit">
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
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Statutory Audit &amp; Assurance</h1>
                  <p className="text-sm text-[#64748B]">Rigorous audit mechanisms complying with ICAI Standards on Auditing (SAs) and Companies (Auditor's Report) Order (CARO 2020).</p>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-700 pt-2">
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Section 44AB Income Tax Audit &amp; Form 3CA/3CB-3CD Filing</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Section 139 Companies Act Statutory Financial Audit</li>
                    <li className="flex items-center gap-2"><svg className="w-4 h-4 text-[#2563EB] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path></svg> Internal Financial Controls (IFC) &amp; Forensic Review</li>
                  </ul>
                  <div className="pt-3">
                    <CTAButton variant="primary" size="default" onClick={() => navigateTo('contact')}>
                      Request Audit Engagement
                    </CTAButton>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-2xl overflow-hidden border border-white/80 shadow-lg aspect-[16/10] backdrop-blur-md">
                    <img alt="Audit review handshake and documents" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDBAsmVKxxA63JkM7_a5L8g9PyMfPm-k3SLYRiUo6881qGfphtIrpm2YFbfloTuMoJndWV-A08efcer1o-WV30rN821q7osW8jmtTo6RCuQlV8cfXDZBlK9dYXRfd1XtVRQz-DS315zCblokZr23knR_PCD9kjHAJBoIf_EVExI7rxsjFu2Q_htvTJQN3z5amCvDNroFhVmtNImYyDL3mFSaxPM0wp_XyfvRiaHZS8ZvULYDdlqBp8b" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 5: PAYROLL SERVICES */}
        {activeView === 'payroll' && (
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-payroll">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="text-xs text-[#64748B] mb-6 flex items-center gap-2">
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('home')}>Home</button>
                <span>›</span>
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('services')}>Services</button>
                <span>›</span>
                <span className="text-[#0B1528] font-semibold">Payroll &amp; Labour Compliance</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Payroll, EPF, ESIC &amp; TDS 24Q</h1>
                  <p className="text-sm text-[#64748B]">Complete payroll automation: salary slips generation, EPF Electronic Challan-cum-Return (ECR), ESIC monthly returns, and Form 16 Part A &amp; B issuance.</p>
                  <div className="pt-3">
                    <CTAButton variant="primary" size="default" onClick={() => navigateTo('contact')}>
                      Automate Business Payroll
                    </CTAButton>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-2xl overflow-hidden border border-white/80 shadow-lg aspect-[16/10] backdrop-blur-md">
                    <img alt="Payroll calculation and team meeting" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDhOflZWcQx3ezEmfSxbQ1OxfoT4zXvl5WRXK-2M_9LeGzPYligKElf0cW3505Ffm9QEbimXsVnstI461PJOVshnWZ9dA-avWtHjEgxpGVG0EZNWMWgBWsK9SG1PpfmfcYZqX8xdR9qRQH0PsrhX5Gl0sYev3AMEBs-bW6i7qbPrLZykxKVEcf_nakU3Otrfzoi5XB32kurq1xlbjqwbgOu4WqGqc6p-wRpZeumklGETuDLih6FnqwQ" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 6: STARTUP SERVICES */}
        {activeView === 'startup' && (
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-startup">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="text-xs text-[#64748B] mb-6 flex items-center gap-2">
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('home')}>Home</button>
                <span>›</span>
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('services')}>Services</button>
                <span>›</span>
                <span className="text-[#0B1528] font-semibold">Startup India Advisory</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Startup India DPIIT &amp; Section 80-IAC</h1>
                  <p className="text-sm text-[#64748B]">Assistance with DPIIT recognition, 3-year 100% tax holiday under Section 80-IAC of the IT Act, Seed Fund Scheme (SISFS), and intellectual property fast-tracking.</p>
                  <div className="pt-3">
                    <CTAButton variant="primary" size="default" onClick={() => navigateTo('contact')}>
                      Register Startup India
                    </CTAButton>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-2xl overflow-hidden border border-white/80 shadow-lg aspect-[16/10] backdrop-blur-md">
                    <img alt="Startup team collaborating around computer" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDkv2E09EuFNtR0vEZB4uej5BGyZQQzSeAXqsB4FtL8gqmDZPFPJoNBFCoTY99vKEbSXXr5Kg57pu3EML247lJLR10d1kREBmQJi2LsfqopzyWF8diElDodAz1BiEWcbGwYmkHbByOtpEwfcytNNOhaZOO3e6ELAvJPgNt-uK7EzIV4-vm-KqBOx04xhReocoJj-mdoWDb4qXobY-nse-UnhRhjaRzHKsvU-qdBm_FXCbpmYvFK686s" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 7: INTERNATIONAL TAXATION */}
        {activeView === 'intl-tax' && (
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-intl-tax">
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
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Cross-Border Tax &amp; Form 15CA/CB</h1>
                  <p className="text-sm text-[#64748B]">Double Taxation Avoidance Agreement (DTAA) tax credits, NRI property sale 195 Lower TDS certificates, and RBI FEMA compliances.</p>
                  <div className="pt-3">
                    <CTAButton variant="primary" size="default" onClick={() => navigateTo('contact')}>
                      Get Cross-Border Tax Plan
                    </CTAButton>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-2xl overflow-hidden border border-white/80 shadow-lg aspect-[16/10] backdrop-blur-md">
                    <img alt="World globe on desk representing international taxation" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBlWipI3YaFZ-9W1RCsz2W1MWq4kzFcNoIo5b7mJ2Fcl2Lbiv5z9H9MLY6TSTjk58TfKaWe1Awuf7wR0hqPAZ57exlxzo4GnyIQCz68uKgcLxZOTgIoEYVJgRwNXQ7AfeNu8TwVSiKJfpiBluHSgy7amWZIwqIXzFYEckA_dM9T58v_rP7J-8teaVW1n2NyoPHz1ZAYXzmFD59HTdLkbUw4YbLU3sGsGrrsp0j45QMtl5zXpQSWBPNi" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGE 8: OTHER SERVICES */}
        {activeView === 'other-services' && (
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-other-services">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="text-xs text-[#64748B] mb-6 flex items-center gap-2">
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('home')}>Home</button>
                <span>›</span>
                <button className="hover:text-[#2563EB]" onClick={() => navigateTo('services')}>Services</button>
                <span>›</span>
                <span className="text-[#0B1528] font-semibold">Other Statutory Services</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Trademark, FSSAI, MSME &amp; 12A/80G</h1>
                  <p className="text-sm text-[#64748B]">Complete IP protection, food safety licensing, Udyam MSME priority sector lending registration, and NGO trust exemptions.</p>
                  <div className="pt-3">
                    <CTAButton variant="primary" size="default" onClick={() => navigateTo('contact')}>
                      Consult on Licenses
                    </CTAButton>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-2xl overflow-hidden border border-white/80 shadow-lg aspect-[16/10] backdrop-blur-md">
                    <img alt="Consultants discussing contract document" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB3U6--hQtVA7gg5zF2BUPY8b8qDkZN9qWvx6xlAhwbS1_YJG1gbYfxdDTDB_mCSzUO-Oq9AWhQhoyN_rC8SxHkawog9p500dPbBwziCk77YjItyYCsAPxgGizrShHaT9euxqB3Rp9OSzt8ZoXS4WGtoNGzZXtHmSD78kDYe4YoFplEkmuWU-h1ydceJ85c7tpurymff6mvYsMyKbXNp1F78y3FdeL3YU9Bbz6zrpLJ-k-Y_B10EDc0" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}


        {/* VIEW 3: PRICING PLANS */}
        {activeView === 'pricing' && (
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-pricing">
            <Pricing onSelectPlan={() => navigateTo('contact')} />
          </div>
        )}

        {/* VIEW 4: ABOUT US */}
        {activeView === 'about' && (
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-about">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">ABOUT VFINFIT</span>
                  <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">About Us</h1>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    vFINFIT (operated by FINT FIT TAXEX TAX SOLUTION OPC PVT LTD) is a team of qualified Chartered Accountants, legal advocates, and tax compliance engineers dedicated to simplifying taxation and corporate governance for businesses across India.
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    We combine algorithmic tax computation with human CA verification to deliver accurate, timely, and compliant solutions.
                  </p>
                  <div className="pt-2">
                    <CTAButton
                      variant="primary"
                      size="default"
                      onClick={() => navigateTo('contact')}
                    >
                      Speak with a Tax Expert
                    </CTAButton>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-2xl overflow-hidden border border-white/60 shadow-xl backdrop-blur-md aspect-[4/3]">
                    <img alt="Professional modern executive headquarters" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuANgObBCStCNZ7qwZwhZziCaeYn3QuMiGunjIIVovjZnBAWxeLsmgKBNkDH3lHW_W6ZsJBTxadZh7RKYASlzdQ8IVvL6sR68rq5ay9DzsuxXh3kUt0dFYCCcel7SXUH2676CGSnbUNQad3xFzhMO60RKt8NTThzjjNCvb0_b-076JfKA3CsMYJfOMGJxjrlwKZqtLD1v0RzmWKGxWWYTCVeLNpc8_ANl2auJgT-WcfP01Hduc5tebes" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 5: RESOURCES */}
        {activeView === 'resources' && (
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-resources">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="max-w-2xl mb-8">
                <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Tax Knowledge &amp; Regulatory Tools</h1>
                <p className="text-xs sm:text-sm text-[#64748B] mt-2">Real-time statutory updates, income tax slab tables (FY 2024-25 / FY 2025-26), and corporate filing calculators.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
                <div className="bg-white/90 backdrop-blur-md border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between hover:shadow-md transition">
                  <div>
                    <span className="font-bold text-[#2563EB] uppercase tracking-wider text-[10px] bg-blue-50 px-2 py-0.5 rounded">TAX UPDATE</span>
                    <h3 className="font-bold text-sm text-[#0B1528] mt-3">GST Return Filing Due Dates</h3>
                    <p className="text-xs text-[#64748B] mt-2">Stay updated with the latest GSTR-1, GSTR-3B &amp; GSTR-9 annual filing deadlines.</p>
                  </div>
                </div>
                <div className="bg-white/90 backdrop-blur-md border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between hover:shadow-md transition">
                  <div>
                    <span className="font-bold text-emerald-600 uppercase tracking-wider text-[10px] bg-emerald-50 px-2 py-0.5 rounded">GUIDE</span>
                    <h3 className="font-bold text-sm text-[#0B1528] mt-3">New vs Old Tax Regime Slabs</h3>
                    <p className="text-xs text-[#64748B] mt-2">Compare Section 115BAC slabs and calculate ₹75,000 standard deduction benefits.</p>
                  </div>
                </div>
                <div className="bg-white/90 backdrop-blur-md border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between hover:shadow-md transition">
                  <div>
                    <span className="font-bold text-purple-600 uppercase tracking-wider text-[10px] bg-purple-50 px-2 py-0.5 rounded">CORPORATE</span>
                    <h3 className="font-bold text-sm text-[#0B1528] mt-3">MCA ROC Annual Compliance</h3>
                    <p className="text-xs text-[#64748B] mt-2">Complete checklist for AOC-4, MGT-7, DIR-3 KYC, and DPT-3 statutory filings.</p>
                  </div>
                </div>
                <div className="bg-white/90 backdrop-blur-md border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between hover:shadow-md transition">
                  <div>
                    <span className="font-bold text-amber-600 uppercase tracking-wider text-[10px] bg-amber-50 px-2 py-0.5 rounded">STARTUP</span>
                    <h3 className="font-bold text-sm text-[#0B1528] mt-3">DPIIT &amp; 80-IAC Tax Exemption</h3>
                    <p className="text-xs text-[#64748B] mt-2">Unlock 3-year 100% income tax exemption and angel tax exemptions under Section 56(2)(viib).</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 6: CONTACT US */}
        {activeView === 'contact' && (
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-contact">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="max-w-xl mb-10">
                <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#0B1528]">Contact Us</h1>
                <p className="text-xs sm:text-sm text-[#64748B] mt-2">Connect with our CA team in Patna or schedule a 1-on-1 virtual compliance consult.</p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* Contact Information */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="flex items-start space-x-3.5 bg-white/80 backdrop-blur-md p-4 rounded-xl border border-white/60 shadow-xs">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#0B1528]">Phone &amp; Toll-Free</div>
                      <div className="text-xs text-[#64748B] mt-0.5 font-semibold text-blue-700">1800-266-3456 (Toll Free)</div>
                      <div className="text-xs text-[#64748B] mt-0.5">+91 9155790632 / +91 9905358035</div>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3.5 bg-white/80 backdrop-blur-md p-4 rounded-xl border border-white/60 shadow-xs">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#0B1528]">Email &amp; Support</div>
                      <div className="text-xs text-[#64748B] mt-0.5">support@finfit.in / finfitmr@gmail.com</div>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3.5 bg-white/80 backdrop-blur-md p-4 rounded-xl border border-white/60 shadow-xs">
                    <div className="w-9 h-9 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#0B1528]">Patna HQ Office</div>
                      <div className="text-xs text-[#64748B] mt-0.5">54/Bhub, 5th Floor, Maurya Lok Complex, Block C, Patna, Bihar — 800001, India</div>
                    </div>
                  </div>
                </div>

                {/* Right Message Form Column */}
                <div className="lg:col-span-7">
                  <div className="bg-white/95 backdrop-blur-md border border-white/80 rounded-2xl p-6 sm:p-8 shadow-md">
                    <h3 className="text-base font-bold text-[#0B1528] mb-5">Send us a message</h3>

                    {contactStatus && (
                      <div className={`p-3.5 mb-4 rounded-lg text-xs font-medium ${contactStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'}`}>
                        {contactStatus.msg}
                      </div>
                    )}

                    <form onSubmit={handleContactSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <input
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] focus:ring-1 focus:ring-[#2563EB] focus:border-[#2563EB] text-xs bg-white"
                            placeholder="Your Name"
                            required
                            type="text"
                            value={contactForm.name}
                            onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                          />
                        </div>
                        <div>
                          <input
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] focus:ring-1 focus:ring-[#2563EB] focus:border-[#2563EB] text-xs bg-white"
                            placeholder="Email Address"
                            type="email"
                            value={contactForm.email}
                            onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <input
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] focus:ring-1 focus:ring-[#2563EB] focus:border-[#2563EB] text-xs bg-white"
                            placeholder="Phone Number"
                            required
                            type="tel"
                            value={contactForm.phone}
                            onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                          />
                        </div>
                        <div>
                          <select
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] focus:ring-1 focus:ring-[#2563EB] focus:border-[#2563EB] text-xs bg-white"
                            value={contactForm.subject}
                            onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                          >
                            <option value="">Select Subject</option>
                            <option>GST Registration &amp; Returns</option>
                            <option>Income Tax Filing &amp; Planning</option>
                            <option>Company Incorporation &amp; ROC</option>
                            <option>Audit &amp; Assurance</option>
                            <option>TDS &amp; Payroll Structuring</option>
                            <option>Virtual CFO Services</option>
                            <option>Other Services</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <textarea
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] focus:ring-1 focus:ring-[#2563EB] focus:border-[#2563EB] text-xs bg-white"
                          placeholder="Your Message"
                          required
                          rows="4"
                          value={contactForm.message}
                          onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                        ></textarea>
                      </div>
                      <div className="pt-2">
                        <CTAButton
                          variant="primary"
                          size="lg"
                          className="w-full h-12 text-sm font-bold tracking-tight shadow-md"
                          type="submit"
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? 'Transmitting to Dashboard...' : 'Send Message'}
                        </CTAButton>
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
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-client-login">
            <div className="min-h-[75vh] flex flex-col items-center justify-center px-4 py-12">
              <div className="w-full max-w-md dreamy-pastel-bg border border-white/80 rounded-3xl shadow-[0_20px_60px_rgba(29,36,171,0.14)] p-8 text-slate-900 ring-1 ring-white/70 animate-slide-in-blur">
                
                {/* Header with Logo */}
                <div className="text-center mb-6">
                  <img src="/vfinfit-logo-blue.png" alt="vFINFIT" className="h-12 w-auto mx-auto mb-3 object-contain" />
                  <h1 className="text-2xl font-bold font-bai text-[#1D24AB] tracking-[-0.02em]">
                    {clientMode === 'login' ? 'Customer Portal Login' : 'Create Vault Account'}
                  </h1>
                  <p className="text-xs text-slate-600 mt-1 font-medium">
                    {clientMode === 'login'
                      ? 'Access your account to manage your statutory compliance, filings, and vault.'
                      : 'Open your DICGC protected statutory compliance account (India).'}
                  </p>
                </div>

                {/* Mode Segmented Toggle: Sign In / Login via OTP / Create Account */}
                <div className="mb-6 p-1 bg-white/60 rounded-xl flex items-center border border-white/80 text-xs font-medium shadow-xs">
                  <button
                    type="button"
                    className={`flex-1 py-2 px-2.5 rounded-lg font-bold text-xs transition duration-200 cursor-pointer ${
                      clientMode === 'login'
                        ? 'bg-[#1D24AB] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    onClick={() => { setClientMode('login'); setOtpSent(false); setClientAuthStatus(null); }}
                  >
                    Password
                  </button>
                  <button
                    type="button"
                    className={`flex-1 py-2 px-2.5 rounded-lg font-bold text-xs transition duration-200 cursor-pointer ${
                      clientMode === 'otp'
                        ? 'bg-[#1D24AB] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    onClick={() => { setClientMode('otp'); setOtpSent(false); setClientAuthStatus(null); }}
                  >
                    Login via OTP
                  </button>
                  <button
                    type="button"
                    className={`flex-1 py-2 px-2.5 rounded-lg font-bold text-xs transition duration-200 cursor-pointer ${
                      clientMode === 'signup'
                        ? 'bg-[#1D24AB] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    onClick={() => { setClientMode('signup'); setOtpSent(false); setClientAuthStatus(null); }}
                  >
                    Create Account
                  </button>
                </div>

                {clientAuthStatus && (
                  <div className={`p-3 mb-4 rounded-xl text-xs font-semibold ${clientAuthStatus.type === 'success' ? 'bg-emerald-100/90 text-emerald-900 border border-emerald-300' : 'bg-rose-100/90 text-rose-900 border border-rose-300'}`}>
                    {clientAuthStatus.msg}
                    {clientMode === 'signup' && clientAuthStatus.type === 'success' && <button type="button" className="block underline mt-2" onClick={async () => {
                      const result = await authService.resendVerification(clientAuth.emailOrPhone);
                      setClientAuthStatus({ type: result.success ? 'success' : 'error', msg: result.success ? 'If eligible, a verification email will arrive shortly.' : result.error });
                    }}>Resend verification email</button>}
                  </div>
                )}

                <form className="space-y-4 text-xs" onSubmit={handleClientLoginSubmit}>
                  {clientMode === 'signup' && (
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Full Name</label>
                      <input
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300/80 bg-white/90 text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-[#1D24AB] focus:border-[#1D24AB] text-xs outline-none shadow-xs font-medium"
                        placeholder="e.g. Vikram Malhotra"
                        required
                        type="text"
                        value={clientAuth.name}
                        onChange={(e) => setClientAuth({ ...clientAuth, name: e.target.value })}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      {clientMode === 'signup' || clientMode === 'otp' ? 'Registered Email Address' : 'Email Address / Mobile Number'}
                    </label>
                    <input
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300/80 bg-white/90 text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-[#1D24AB] focus:border-[#1D24AB] text-xs outline-none shadow-xs font-medium"
                      placeholder={clientMode === 'signup' || clientMode === 'otp' ? 'name@example.com' : 'Enter your email or mobile number'}
                      required
                      type={clientMode === 'signup' || clientMode === 'otp' ? 'email' : 'text'}
                      disabled={clientMode === 'otp' && otpSent}
                      value={clientAuth.emailOrPhone}
                      onChange={(e) => setClientAuth({ ...clientAuth, emailOrPhone: e.target.value })}
                    />
                  </div>

                  {clientMode === 'signup' && (
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Mobile Number (Optional)</label>
                      <input
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300/80 bg-white/90 text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-[#1D24AB] focus:border-[#1D24AB] text-xs outline-none shadow-xs font-medium"
                        placeholder="+91 98765 43210"
                        type="tel"
                        value={clientAuth.phone}
                        onChange={(e) => setClientAuth({ ...clientAuth, phone: e.target.value })}
                      />
                    </div>
                  )}

                  {clientMode === 'otp' && otpSent && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-slate-700 font-bold">6-Digit Verification Code</label>
                        <button
                          type="button"
                          className="text-[11px] text-[#1D24AB] hover:underline cursor-pointer font-bold"
                          onClick={() => { setOtpSent(false); setOtpCode(''); setClientAuthStatus(null); }}
                        >
                          Change Email / Resend
                        </button>
                      </div>
                      <input
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#1D24AB]/50 bg-white text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-[#1D24AB] text-center text-base tracking-[6px] font-mono font-bold outline-none shadow-xs"
                        placeholder="••••••"
                        maxLength={6}
                        required
                        type="text"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                        autoFocus
                      />
                      <p className="text-[11px] text-slate-500 mt-1.5 font-medium text-center">
                        Code sent via vFinfit email gateway. Valid for 5 minutes.
                      </p>
                    </div>
                  )}

                  {(clientMode === 'login' || clientMode === 'signup') && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-slate-700 font-bold">
                          {clientMode === 'signup' ? 'Create Password (min. 8 characters)' : 'Password'}
                        </label>
                        {clientMode === 'login' && (
                          <button
                            type="button"
                            className="text-[11px] text-[#1D24AB] hover:underline cursor-pointer font-bold"
                            onClick={handleForgotPassword}
                          >
                            Forgot Password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300/80 bg-white/90 text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-[#1D24AB] focus:border-[#1D24AB] text-xs outline-none shadow-xs font-medium"
                          placeholder={clientMode === 'signup' ? 'At least 8 characters' : '••••••••'}
                          required
                          minLength={clientMode === 'signup' ? 8 : 1}
                          type={showClientPassword ? 'text' : 'password'}
                          value={clientAuth.password}
                          onChange={(e) => setClientAuth({ ...clientAuth, password: e.target.value })}
                        />
                        <button
                          type="button"
                          onClick={() => setShowClientPassword(!showClientPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showClientPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {clientMode !== 'otp' && (
                    <div className="flex items-center justify-between pt-1">
                      {clientMode === 'login' ? (
                        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 select-none font-medium">
                          <input
                            type="checkbox"
                            checked={clientAuth.rememberMe}
                            onChange={(e) => setClientAuth({ ...clientAuth, rememberMe: e.target.checked })}
                            className="w-3.5 h-3.5 rounded border-slate-300 accent-[#1D24AB]"
                          />
                          <span>Remember me</span>
                        </label>
                      ) : (
                        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 select-none font-medium">
                          <input
                            type="checkbox"
                            checked={clientAuth.agreeTerms}
                            onChange={(e) => setClientAuth({ ...clientAuth, agreeTerms: e.target.checked })}
                            className="w-3.5 h-3.5 rounded border-slate-300 accent-[#1D24AB]"
                          />
                          <span>I agree to Terms &amp; Privacy Policy</span>
                        </label>
                      )}
                    </div>
                  )}

                  <div className="pt-2">
                    <CTAButton
                      variant="primary"
                      size="lg"
                      className="w-full h-12 text-sm font-bold tracking-tight shadow-md"
                      type="submit"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <span>Connecting...</span>
                      ) : (
                        <span>
                          {clientMode === 'otp'
                            ? (otpSent ? 'Verify OTP & Access Vault' : 'Send One-Time Code')
                            : clientMode === 'login'
                            ? 'Sign In to Customer Portal'
                            : 'Create Vault Account'}
                        </span>
                      )}
                    </CTAButton>
                  </div>
                </form>

                {/* Instant Google OAuth Divider & Button */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-300/80"></div>
                  </div>
                  <div className="relative flex justify-center text-[11px]">
                    <span className="bg-white/95 px-2.5 text-slate-500 font-semibold uppercase tracking-wider">Or</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmitting}
                  className="w-full h-11 flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-xs transition duration-200 cursor-pointer disabled:opacity-60"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                    <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <div className="text-center text-xs text-slate-600 mt-5 font-medium">
                  {clientMode === 'login' ? (
                    <>
                      Don't have an account?{' '}
                      <button
                        type="button"
                        className="text-[#1D24AB] font-bold hover:underline cursor-pointer"
                        onClick={() => { setClientMode('signup'); setOtpSent(false); setClientAuthStatus(null); }}
                      >
                        Create an account.
                      </button>
                    </>
                  ) : clientMode === 'otp' ? (
                    <>
                      Prefer password login?{' '}
                      <button
                        type="button"
                        className="text-[#1D24AB] font-bold hover:underline cursor-pointer"
                        onClick={() => { setClientMode('login'); setOtpSent(false); setClientAuthStatus(null); }}
                      >
                        Sign in with password.
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        className="text-[#1D24AB] font-bold hover:underline cursor-pointer"
                        onClick={() => { setClientMode('login'); setOtpSent(false); setClientAuthStatus(null); }}
                      >
                        Sign in here.
                      </button>
                    </>
                  )}
                </div>

                <div className="mt-8 pt-6 border-t border-slate-300/80 text-center">
                  <div className="text-xs font-bold text-slate-900">Kiosk / Employee Login</div>
                  <div className="text-xs text-slate-600 mt-0.5 font-medium">
                    Staff or Franchisee?{' '}
                    <button className="text-[#1D24AB] font-bold hover:underline cursor-pointer" onClick={() => navigateTo('kiosk-login')}>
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
          <div className="page-view active dreamy-pastel-bg min-h-screen" id="view-kiosk-login">
            <div className="min-h-[75vh] flex flex-col items-center justify-center px-4 py-12">
              <div className="w-full max-w-md dreamy-pastel-bg border border-white/80 rounded-3xl shadow-[0_20px_60px_rgba(29,36,171,0.14)] p-8 text-slate-900 ring-1 ring-white/70 animate-slide-in-blur">
                
                <div className="text-center mb-6">
                  <img src="/vfinfit-logo-blue.png" alt="vFINFIT" className="h-12 w-auto mx-auto mb-3 object-contain" />
                  <h1 className="text-2xl font-bold font-bai text-[#1D24AB] tracking-[-0.02em]">
                    {staffMode === 'employee' ? 'Employee Login' : 'Kiosk Login'}
                  </h1>
                  <p className="text-xs text-slate-600 mt-1 font-medium">
                    {staffMode === 'employee'
                      ? 'Access staff portal to review cases, filings, and client tasks.'
                      : 'Access terminal dashboard to manage on-premise client check-ins.'}
                  </p>
                </div>

                {/* Segmented Toggle */}
                <div className="mb-6 p-1 bg-white/60 rounded-xl flex items-center border border-white/80 text-xs font-medium shadow-xs">
                  <button
                    type="button"
                    className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs transition duration-200 cursor-pointer ${
                      staffMode === 'kiosk'
                        ? 'bg-[#1D24AB] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    onClick={() => setStaffMode('kiosk')}
                  >
                    Kiosk Login
                  </button>
                  <button
                    type="button"
                    className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs transition duration-200 cursor-pointer ${
                      staffMode === 'employee'
                        ? 'bg-[#1D24AB] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    onClick={() => setStaffMode('employee')}
                  >
                    Employee Login
                  </button>
                </div>

                {kioskAuthStatus && (
                  <div className={`p-3 mb-4 rounded-xl text-xs font-semibold ${kioskAuthStatus.type === 'success' ? 'bg-emerald-100/90 text-emerald-900 border border-emerald-300' : 'bg-rose-100/90 text-rose-900 border border-rose-300'}`}>
                    {kioskAuthStatus.msg}
                  </div>
                )}

                <form className="space-y-4 text-xs" onSubmit={handleKioskLoginSubmit}>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      {staffMode === 'employee' ? 'Employee ID / Email' : 'Kiosk ID'}
                    </label>
                    <input
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300/80 bg-white/90 text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-[#1D24AB] focus:border-[#1D24AB] text-xs outline-none shadow-xs font-medium"
                      placeholder={staffMode === 'employee' ? 'Enter your employee ID or email' : 'Enter your Kiosk ID'}
                      required
                      type="text"
                      value={kioskAuth.employeeId}
                      onChange={(e) => setKioskAuth({ ...kioskAuth, employeeId: e.target.value })}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-slate-700 font-bold">
                        {staffMode === 'employee' ? 'Password' : 'Kiosk PIN / Password'}
                      </label>
                      <button
                        type="button"
                        className="text-[11px] text-[#1D24AB] hover:underline cursor-pointer font-bold"
                        onClick={async () => {
                          const result = await authService.resetPasswordForEmail(kioskAuth.employeeId);
                          setKioskAuthStatus({ type: result.success ? 'success' : 'error', msg: result.success ? 'If the account exists, recovery instructions will arrive by email.' : result.error });
                        }}
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <input
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300/80 bg-white/90 text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-[#1D24AB] focus:border-[#1D24AB] text-xs outline-none shadow-xs font-medium"
                      placeholder={staffMode === 'employee' ? 'Enter your password' : 'Enter your Kiosk PIN'}
                      required
                      type="password"
                      value={kioskAuth.password}
                      onChange={(e) => setKioskAuth({ ...kioskAuth, password: e.target.value })}
                    />
                  </div>
                  <div className="pt-2">
                    <CTAButton
                      variant="primary"
                      size="lg"
                      className="w-full h-12 text-sm font-bold tracking-tight shadow-md"
                      type="submit"
                      disabled={isSubmitting}
                    >
                      {isSubmitting
                        ? 'Authenticating...'
                        : (staffMode === 'employee' ? 'Login to Employee Portal' : 'Login to Kiosk Portal')}
                    </CTAButton>
                  </div>
                </form>

                <div className="mt-6 pt-4 border-t border-slate-300/80 text-center">
                  <button className="text-xs text-[#1D24AB] hover:underline font-bold inline-flex items-center gap-1.5 transition cursor-pointer" onClick={() => navigateTo('client-login')}>
                    <span>←</span> Back to Customer Login
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}


      </main>

      {/* BEGIN: Interactive Cinematic Motion Footer - HOMEPAGE ONLY */}
      {activeView === 'home' && (
        <CinematicFooter onNavigate={navigateTo} />
      )}
      {/* END: Interactive Cinematic Motion Footer */}

    </div>
  );
}
