import React from "react";
import { ArrowRight, CheckCircle2, ShieldCheck, FileText, LockKeyhole, Headphones, Building2, Globe2 } from "lucide-react";
import { Link } from "react-router-dom";

export function PageHero({eyebrow,title,description,children}) {
  return <section className="page-hero"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p>{children}</section>;
}
export function CTA({to="/contact", children="Talk to an expert"}) { return <Link className="primary-btn" to={to}>{children}<ArrowRight size={16}/></Link>; }
export function Card({icon:Icon=ShieldCheck,title,children,accent=false}) { return <div className={"info-card "+(accent?"accent-card":"")}><div className="card-icon"><Icon size={19}/></div><h3>{title}</h3><div className="card-copy">{children}</div></div>; }
export function Section({eyebrow,title,children}) { return <section className="content-section"><div className="eyebrow">{eyebrow}</div><h2>{title}</h2>{children}</section>; }
export const Pillars = () => <div className="pillar-grid">{[["Licensed","Regulatory oversight"],["Protected","Pass-through structure"],["Secure","Modern encryption"],["Transparent","Clear pricing"],["Supported","Human experts"]].map(([a,b])=><div className="pillar" key={a}><CheckCircle2 size={17}/><b>{a}</b><small>{b}</small></div>)}</div>;
export const StatStrip = ({items}) => <div className="stat-strip">{items.map(([a,b])=><div key={a}><strong>{a}</strong><small>{b}</small></div>)}</div>;
export const FeatureList = ({items}) => <div className="feature-list">{items.map(x=><div key={x}><CheckCircle2 size={16}/><span>{x}</span></div>)}</div>;
export const TrustBanner = () => <div className="trust-banner"><ShieldCheck/><div><b>Built around verifiable trust</b><small>Security, transparency and responsive support across every workflow.</small></div><CTA to="/trust-center">Open Trust Center</CTA></div>;