import React from "react";
import Layout from "../components/Layout";
import { PageHero, Section, Card, StatStrip, CTA, TrustBanner } from "../components/PagePrimitives";

export default function TrustCenterPage() {
 return <Layout><main>
  <PageHero eyebrow="TRUST CENTER" title="Proof, audits and transparency." description="A single place to review operational status, reports and trust evidence."><CTA/></PageHero>
  <StatStrip items={[["System Status","All systems operational"],["Proof of Reserves","Review current verification"],["Audit Reports","Security and assurance reports"],["Regulatory Filings","Compliance records"]]}/>
  <Section eyebrow="OVERVIEW" title="Clear information, without the clutter."><div className="card-grid three"><Card title="System Status">All systems operational</Card><Card title="Proof of Reserves">Review current verification</Card><Card title="Audit Reports">Security and assurance reports</Card><Card title="Regulatory Filings">Compliance records</Card></div></Section>
  <Section eyebrow="WHY VFINFIT" title="Designed around clarity and confidence."><TrustBanner/></Section>
 </main></Layout>;
}