import React from "react";
import Layout from "../components/Layout";
import { PageHero, Section, Card, StatStrip, CTA, TrustBanner } from "../components/PagePrimitives";

export default function BlogPage() {
 return <Layout><main>
  <PageHero eyebrow="VFINFIT INSIGHTS" title="Tax updates. Practical guidance." description="Regulatory explainers, filing guides and financial workflow insights."><CTA/></PageHero>
  <StatStrip items={[["Budget 2024","Key tax updates and what they mean."],["Save Tax","Practical tax-saving guidance."],["GST Compliance","Checklist for businesses."],["TDS","Important deadlines and reminders."]]}/>
  <Section eyebrow="OVERVIEW" title="Clear information, without the clutter."><div className="card-grid three"><Card title="Budget 2024">Key tax updates and what they mean.</Card><Card title="Save Tax">Practical tax-saving guidance.</Card><Card title="GST Compliance">Checklist for businesses.</Card><Card title="TDS">Important deadlines and reminders.</Card></div></Section>
  <Section eyebrow="WHY VFINFIT" title="Designed around clarity and confidence."><TrustBanner/></Section>
 </main></Layout>;
}