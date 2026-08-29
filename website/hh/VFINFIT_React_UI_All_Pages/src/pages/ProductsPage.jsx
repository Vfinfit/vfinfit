import React from "react";
import Layout from "../components/Layout";
import { PageHero, Section, Card, StatStrip, CTA, TrustBanner } from "../components/PagePrimitives";

export default function ProductsPage() {
 return <Layout><main>
  <PageHero eyebrow="PRODUCTS" title="Our Products" description="A structured directory of tax, business and treasury-oriented services."><CTA/></PageHero>
  <StatStrip items={[["Personal Tax Vault","Secure tax filing and compliance workspace."],["MSME Business Suite","Compliance tools for growing businesses."],["Global Corporate Trust","Cross-border corporate support."],["Treasury Yield","Government-backed treasury-oriented offering."]]}/>
  <Section eyebrow="OVERVIEW" title="Clear information, without the clutter."><div className="card-grid three"><Card title="Personal Tax Vault">Secure tax filing and compliance workspace.</Card><Card title="MSME Business Suite">Compliance tools for growing businesses.</Card><Card title="Global Corporate Trust">Cross-border corporate support.</Card><Card title="Treasury Yield">Government-backed treasury-oriented offering.</Card></div></Section>
  <Section eyebrow="WHY VFINFIT" title="Designed around clarity and confidence."><TrustBanner/></Section>
 </main></Layout>;
}