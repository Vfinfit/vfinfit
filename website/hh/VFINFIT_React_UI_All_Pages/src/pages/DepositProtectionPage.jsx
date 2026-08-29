import React from "react";
import Layout from "../components/Layout";
import { PageHero, Section, Card, StatStrip, CTA, TrustBanner } from "../components/PagePrimitives";

export default function DepositProtectionPage() {
 return <Layout><main>
  <PageHero eyebrow="DEPOSIT PROTECTION" title="Your Deposits. Fully Protected." description="Understand the protection architecture, custody model and pass-through structure behind the platform."><CTA/></PageHero>
  <StatStrip items={[["₹250,000","FDIC coverage per depositor"],["£85,000","FSCS protection per depositor"],["100%","Segregated custody model"]]}/>
  <Section eyebrow="OVERVIEW" title="Clear information, without the clutter."><div className="card-grid three"><Card title="₹250,000">FDIC coverage per depositor</Card><Card title="£85,000">FSCS protection per depositor</Card><Card title="100%">Segregated custody model</Card></div></Section>
  <Section eyebrow="WHY VFINFIT" title="Designed around clarity and confidence."><TrustBanner/></Section>
 </main></Layout>;
}