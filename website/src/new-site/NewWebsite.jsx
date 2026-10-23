import React, { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Building2, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, ExternalLink, FileCheck2, FileText, LockKeyhole, Mail, MapPin, Menu, Newspaper, Phone, ReceiptText, ShieldCheck, Users, X } from 'lucide-react';
import { contact, questions, services } from './content';
import PublicAssistant from '../components/PublicAssistant';
import SocialDock from '../components/SocialDock';
import SubscriptionPlans from './SubscriptionPlans.jsx';
import './tax-news.css';

const ClientAccess = lazy(() => import('./ClientAccess.jsx'));
const Consultation = lazy(() => import('./Consultation.jsx'));
const EmailVerified = lazy(() => import('../pages/EmailVerified.jsx'));
const icons = { file: FileText, receipt: ReceiptText, book: BookOpen, building: Building2, shield: ShieldCheck, users: Users };

const newsFallback = [{ id: 'latest-tax-news', source: 'Income Tax Department', source_url: 'https://www.incometax.gov.in', headline: 'Latest income-tax news, circulars and taxpayer campaigns', link: 'https://www.incometax.gov.in/iec/foportal/latest-news', published_at: null, tag: 'OFFICIAL UPDATE' }];

function TaxNewsCutout() {
  const [items, setItems] = useState(newsFallback);
  const [active, setActive] = useState(0);
  const [updatedAt, setUpdatedAt] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/tax-news', { signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject(new Error('News unavailable')))
      .then(data => { if (Array.isArray(data.news) && data.news.length) { setItems(data.news); setUpdatedAt(data.updated_at); } })
      .catch(error => { if (error.name !== 'AbortError') console.warn('[tax-news]', error.message); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (items.length < 2) return undefined;
    const timer = window.setInterval(() => setActive(index => (index + 1) % items.length), 8000);
    return () => window.clearInterval(timer);
  }, [items.length]);

  const article = items[active] || items[0];
  const published = article.published_at ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(article.published_at)) : 'Official source';
  let providerDomain = '';
  try { providerDomain = new URL(article.source_url || article.link).hostname; } catch { providerDomain = ''; }
  const move = direction => setActive(index => (index + direction + items.length) % items.length);

  return <aside className="tax-news-board" aria-label="Latest tax news">
    <div className="news-board-head"><span><i aria-hidden="true" /> LIVE TAX DESK</span><small>{updatedAt ? `Updated ${new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(new Date(updatedAt))}` : 'Loading latest news'}</small></div>
    <article className="news-cutout" key={article.id}>
      <div className="news-provider">
        {providerDomain ? <img src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(providerDomain)}&sz=64`} width="30" height="30" alt="" /> : <Newspaper size={26} />}
        <div><strong>{article.source}</strong><span>Independent news source</span></div>
      </div>
      <span className="news-tag">{article.tag || 'TAX UPDATE'}</span>
      <h2>{article.headline}</h2>
      <div className="news-meta"><span><Clock3 size={14} /> {published}</span><span>{active + 1} / {items.length}</span></div>
      <a className="news-link" href={article.link} target="_blank" rel="noopener noreferrer">Read original article <ExternalLink size={16} /></a>
    </article>
    <div className="news-controls"><button type="button" onClick={() => move(-1)} aria-label="Previous tax news"><ChevronLeft /></button><div>{items.map((item, index) => <button key={item.id} className={index === active ? 'active' : ''} onClick={() => setActive(index)} aria-label={`Show article ${index + 1}`} aria-current={index === active ? 'true' : undefined} />)}</div><button type="button" onClick={() => move(1)} aria-label="Next tax news"><ChevronRight /></button></div>
    <p className="news-disclaimer">Headlines supplied by third-party publishers. Opens original source.</p>
  </aside>;
}

export default function NewWebsite() {
  const isEmailVerified = window.location.pathname.startsWith('/email-verified');
  if (isEmailVerified) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#F7F8FC] flex items-center justify-center"><div className="w-8 h-8 rounded-full border-2 border-[#1739B8] border-t-transparent animate-spin" /></div>}>
        <EmailVerified />
      </Suspense>
    );
  }

  const params = new URLSearchParams(window.location.search);
  const requestedLogin = params.get('login');
  const googleReturn = !window.location.pathname.startsWith('/reset-password') && !window.location.pathname.startsWith('/email-verified') && !window.location.hash.includes('type=recovery') && !window.location.hash.includes('type=signup') && !params.has('reset') && (params.get('auth') === 'google' || (window.location.hash.includes('access_token=') && !window.location.hash.includes('type=')) || params.has('error_description') || (params.has('error') && params.get('auth') === 'google'));
  const requestedRole = requestedLogin === 'staff' ? 'employee' : ['client', 'admin', 'employee', 'kiosk'].includes(requestedLogin) ? requestedLogin : 'client';
  const [menuOpen, setMenuOpen] = useState(false);
  const isPasswordRecovery = window.location.pathname.startsWith('/reset-password') || params.has('reset') || window.location.hash.includes('type=recovery') || window.location.hash.includes('otp_expired');
  const [authMode, setAuthMode] = useState(isPasswordRecovery ? 'reset' : (requestedLogin || googleReturn) ? 'login' : params.has('signup') ? 'signup' : null);
  const [authRole, setAuthRole] = useState(requestedRole);
  const [consultation, setConsultation] = useState(null);
  const [audience, setAudience] = useState('All services');
  const [policy, setPolicy] = useState(false);

  useEffect(() => {
    const handleEscape = (event) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  const openConsultation = (topic = 'Help choosing a service') => { setMenuOpen(false); setConsultation(topic); };
  const openAccess = (role = 'client', mode = 'login') => { setMenuOpen(false); setAuthRole(role); setAuthMode(mode); };
  const openClient = (mode = 'login') => openAccess('client', mode);
  const shownServices = audience === 'All services' ? services : services.filter((service) => service.category === audience);

  return (
    <>
      <SocialDock />
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="utility-bar"><div className="container utility-inner"><span>Finance fit. Business hit.</span><a href={contact.phoneHref}><Phone size={13} /> {contact.phone}</a></div></div>
      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="/" aria-label="vFINFIT home"><img src="/new-site/logo-icon.png" alt="" width="43" height="43" /><span>vFINFIT<small>TAX & BUSINESS SOLUTIONS</small></span></a>
          <nav className="desktop-nav" aria-label="Main navigation"><a href="#services">Our services</a><a href="#pricing">Plans</a><a href="#approach">How it works</a><a href="#about">Why vFINFIT</a></nav>
          <div className="header-actions"><button className="text-button client-button" onClick={() => openClient()}><LockKeyhole size={15} /> Client portal</button><button className="button button-small" onClick={() => openConsultation()}>Talk to an expert <ArrowUpRight size={16} /></button></div>
          <button className="icon-button menu-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
        </div>
        {menuOpen && <nav className="mobile-nav container" id="mobile-menu" aria-label="Mobile navigation"><a onClick={() => setMenuOpen(false)} href="#services">Our services</a><a onClick={() => setMenuOpen(false)} href="#pricing">Plans</a><a onClick={() => setMenuOpen(false)} href="#approach">How it works</a><a onClick={() => setMenuOpen(false)} href="#about">Why vFINFIT</a><button className="text-button" onClick={() => openClient()}>Client portal</button><button className="button" onClick={() => openConsultation()}>Talk to an expert <ArrowRight size={16} /></button></nav>}
      </header>

      <main id="main">
        <section className="hero container" aria-labelledby="hero-heading">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-line" /> YOUR PARTNER IN TAX & COMPLIANCE</p>
            <h1 id="hero-heading">You grow your business.<br /><span>We handle the paperwork.</span></h1>
            <p className="hero-description">Tax, accounting and compliance made clear. Personal support for individuals, startups and growing businesses, all in one place.</p>
            <div className="hero-actions"><button className="button" onClick={() => openConsultation()}>Book a consultation <ArrowUpRight size={19} /></button><a className="button button-outline" href="#services">Explore our services</a></div>
            <p className="hero-note"><Check size={16} /> Understand the scope. Know the fees. Then decide.</p>
          </div>
          <div className="hero-visual">
            <TaxNewsCutout />
          </div>
        </section>

        <div className="reassurance"><div className="container reassurance-inner"><span><Users size={19} /> A person to guide you</span><span><ReceiptText size={19} /> Clear scope & fees</span><span><LockKeyhole size={19} /> Your own client portal</span><span><FileCheck2 size={19} /> Support from start to filing</span></div></div>

        <section className="section container" id="services" aria-labelledby="services-heading">
          <div className="section-heading"><div><p className="eyebrow">WHAT WE CAN HELP WITH</p><h2 id="services-heading">The right support.<br />At every stage.</h2></div><p>Starting up, staying compliant or filing your personal return. Find the service that fits your next step.</p></div>
          <div className="service-filters" role="group" aria-label="Filter services">{['All services', 'Individuals', 'Businesses', 'Startups'].map((item) => <button key={item} aria-pressed={audience === item} onClick={() => setAudience(item)}>{item}</button>)}</div>
          <div className="service-grid" aria-live="polite">{shownServices.map((service) => { const Icon = icons[service.icon]; return <article className="service-card" key={service.title}><div className="service-icon"><Icon size={24} strokeWidth={1.5} /></div><h3>{service.title}</h3><p>{service.description}</p><ul>{service.includes.map((item) => <li key={item}><Check size={14} />{item}</li>)}</ul><button className="service-link" onClick={() => openConsultation(service.title)}>Discuss your requirements <ArrowUpRight size={18} /></button></article>; })}</div>
          <div className="service-help"><span>Not sure which service you need? We’ll help you work it out.</span><button className="text-button" onClick={() => openConsultation()}>Let’s talk <ArrowRight size={17} /></button></div>
        </section>

        <SubscriptionPlans onSelect={openConsultation} />

        <section className="process-section" id="approach" aria-labelledby="process-heading"><div className="container section">
          <div className="section-heading"><div><p className="eyebrow">A SIMPLE WAY FORWARD</p><h2 id="process-heading">Less back and forth.<br />More getting things done.</h2></div><p>You should always know what’s needed, what it costs and where things stand.</p></div>
          <div className="steps">{[
            ['01', 'Let’s understand your needs', 'Tell us about your situation. We’ll explain your options and answer your questions.'],
            ['02', 'Agree the scope & share documents', 'Review your quote, create your client account and upload the documents we request.'],
            ['03', 'We do the work. You stay informed.', 'Follow your service request and access your documents through your client portal.'],
          ].map(([number, title, description]) => <article className="step" key={number}><span className="step-number">{number}</span><h3>{title}</h3><p>{description}</p></article>)}</div>
        </div></section>

        <section className="section container about-section" id="about" aria-labelledby="about-heading">
          <div className="about-blue"><img src="/new-site/logo-horizontal.png" width="163" height="76" alt="vFINFIT" /><blockquote>“You focus on your business. We help you stay compliant.”</blockquote><div className="about-rule" /><p>Finance fit.<br />Business hit.</p></div>
          <div className="about-copy"><p className="eyebrow">WHY vFINFIT</p><h2 id="about-heading">Professional support.<br />A personal approach.</h2><p>We help entrepreneurs, professionals and growing businesses make sense of tax, accounting and compliance. Our approach is simple: listen carefully, explain clearly and take care of the details.</p><div className="values"><div><ShieldCheck /><span><strong>Clarity before commitment</strong><p>Understand the work, the documents and the fees before you get started.</p></span></div><div><Users /><span><strong>People you can speak to</strong><p>A team to answer your questions and guide your next step.</p></span></div><div><FileCheck2 /><span><strong>Everything in one place</strong><p>Your service requests, documents and invoices, available in your client portal.</p></span></div></div></div>
        </section>

        <section className="portal-strip container"><div className="portal-icon"><LockKeyhole size={25} /></div><div><h3>Already part of vFINFIT?</h3><p>Your documents, requests and next steps are in your client portal.</p></div><button className="button button-outline" onClick={() => openClient()}>Sign in to your account <ArrowRight size={17} /></button></section>

        <section className="section container faq-section" aria-labelledby="faq-heading"><div><p className="eyebrow">A LITTLE MORE CLARITY</p><h2 id="faq-heading">Good questions.<br />Straight answers.</h2><p>Still have something on your mind?</p><button className="text-button" onClick={() => openConsultation()}>Speak with our team <ArrowUpRight size={17} /></button></div><div className="faqs">{questions.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={19} /></summary><p>{answer}</p></details>)}</div></section>

        <section className="closing-section" id="contact"><div className="container closing-inner"><div><p className="eyebrow">LET’S TAKE THE NEXT STEP</p><h2>Your next chapter.<br />With the right support.</h2><p>Tell us what you need. We’ll help you take it from there.</p></div><div><button className="button button-yellow" onClick={() => openConsultation()}>Book a consultation <ArrowUpRight size={20} /></button><a href={contact.phoneHref}>Or call {contact.phone}</a></div></div></section>
      </main>

      <footer className="site-footer container"><div className="footer-top"><div><a className="brand" href="/new.html"><img src="/new-site/logo-icon.png" alt="" width="43" height="43" /><span>vFINFIT<small>TAX & BUSINESS SOLUTIONS</small></span></a><p>Tax, accounting and business compliance.<br />Clear advice. Thoughtful support.</p></div><div className="footer-links"><strong>Explore</strong><a href="#services">Our services</a><a href="#approach">How it works</a><a href="#about">About vFINFIT</a><button className="text-button" onClick={() => openClient('signup')}>Create an account</button></div><address><strong>Let’s connect</strong><a href={contact.phoneHref}><Phone size={15} />{contact.phone}</a><a href={`mailto:${contact.email}`}><Mail size={15} />{contact.email}</a><span><MapPin size={16} />{contact.address}</span></address></div><div className="footer-bottom"><span>© {new Date().getFullYear()} vFINFIT. All rights reserved.</span><div><button className="text-button" onClick={() => setPolicy(true)}>Privacy & account information</button><a href="/?login=staff">Staff access <ArrowUpRight size={13} /></a></div></div></footer>

      <Suspense fallback={<div className="modal-loading" role="status">Opening secure form…</div>}>
        {authMode && <ClientAccess initialMode={authMode} initialRole={googleReturn ? 'client' : authRole} oauthReturn={googleReturn} onClose={() => setAuthMode(null)} onPrivacy={() => setPolicy(true)} />}
        {consultation && <Consultation topic={consultation} onClose={() => setConsultation(null)} />}
        {policy && <Consultation policyOnly onClose={() => setPolicy(false)} />}
      </Suspense>
    </>
  );
}
