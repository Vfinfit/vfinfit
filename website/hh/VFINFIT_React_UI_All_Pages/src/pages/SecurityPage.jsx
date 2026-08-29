import React from "react";
import Layout from "../components/Layout";
import { PageHero, Section, Card, StatStrip, CTA, TrustBanner } from "../components/PagePrimitives";

export default function SecurityPage() {
 return <Layout><main>
  <PageHero eyebrow="SECURITY" title="Security You Can Prove. Trust You Can Verify." description="Layered controls, encryption and operational monitoring designed around sensitive financial workflows."><CTA/></PageHero>
  <StatStrip items={[["SOC 2","Type II"],["ISO 27001","Certified"],["AES-256","GCM encryption"],["24/7","Monitoring"]]}/>
  <Section eyebrow="OVERVIEW" title="Clear information, without the clutter."><div className="card-grid three"><Card title="SOC 2">Type II</Card><Card title="ISO 27001">Certified</Card><Card title="AES-256">GCM encryption</Card><Card title="24/7">Monitoring</Card></div><div className="security-health"><span>Security Health</span><b>100%</b><small>All systems operational</small></div></Section>
  <Section eyebrow="WHY VFINFIT" title="Designed around clarity and confidence."><TrustBanner/></Section>
 </main></Layout>;
}