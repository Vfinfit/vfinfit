import React from "react";
import Layout from "../components/Layout";
import { PageHero, Section, Card, StatStrip, CTA, TrustBanner } from "../components/PagePrimitives";

export default function RiskDisclosuresPage() {
 return <Layout><main>
  <PageHero eyebrow="RISK DISCLOSURES" title="Important Risk Disclosures" description="Please understand product, market and suitability considerations before making financial commitments."><CTA/></PageHero>
  <StatStrip items={[["Capital at Risk","Some financial products can carry market risk."],["Suitability","Assess whether a product fits your circumstances."],["Read Carefully","Terms and tax treatment can change."]]}/>
  <Section eyebrow="OVERVIEW" title="Clear information, without the clutter."><div className="card-grid three"><Card title="Capital at Risk">Some financial products can carry market risk.</Card><Card title="Suitability">Assess whether a product fits your circumstances.</Card><Card title="Read Carefully">Terms and tax treatment can change.</Card></div><div className="warning-box"><b>⚠ Capital at Risk</b><p>Some products may carry market risk. Review suitability and disclosures before proceeding.</p></div></Section>
  <Section eyebrow="WHY VFINFIT" title="Designed around clarity and confidence."><TrustBanner/></Section>
 </main></Layout>;
}