import React from "react";
import Layout from "../components/Layout";
import PhoneShowcase from "../components/PhoneShowcase";
import { CTA, Pillars, StatStrip, Section, Card } from "../components/PagePrimitives";
import { FileText, Building2, ShieldCheck, BarChart3 } from "lucide-react";

export default function OverviewPage() {
 return <Layout><main>
  <section className="home-hero"><div className="home-copy"><div className="eyebrow">PROFESSIONAL TAX CONSULTING</div><h1>Smart Taxes.<br/><span>Stronger Tomorrow.</span></h1><p>Professional tax solutions tailored for individuals, founders and growing businesses.</p><div className="button-row"><CTA/><CTA to="/products">Explore services</CTA></div><div className="micro-proof">Trusted by clients across tax, compliance and financial workflows.</div></div><PhoneShowcase/></section>
  <StatStrip items={[["01","Expert-led"],["100%","Compliance focus"],["24/7","Digital access"],["01","Trusted workflow"]]}/>
  <Section eyebrow="FIVE PILLARS OF TRUST" title="Everything important, made clear."><Pillars/></Section>
  <Section eyebrow="OUR SERVICES" title="One place for tax and financial support."><div className="card-grid four"><Card icon={FileText} title="Individual Tax">ITR filing, tax planning and document support.</Card><Card icon={Building2} title="MSME & GST">GST, registrations and recurring compliance.</Card><Card icon={ShieldCheck} title="Audit & Assurance">Structured compliance and assurance support.</Card><Card icon={BarChart3} title="Financial Consultation">Practical guidance for business decisions.</Card></div></Section>
  <Section eyebrow="LIVE REGULATORY UPDATES" title="Stay ahead of important deadlines."><div className="marquee">CBDT updates · GST filing windows · TDS reminders · Compliance guidance · Filing deadlines ·</div></Section>
 </main></Layout>;
}