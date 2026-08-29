import React from "react";
import Layout from "../components/Layout";
import { PageHero, Section, Card, StatStrip, CTA, TrustBanner } from "../components/PagePrimitives";

export default function LicensingPage() {
 return <Layout><main>
  <PageHero eyebrow="REGULATORY LICENSING" title="Licensed. Regulated. Always Verifiable." description="Review regulatory relationships and verification status in one transparent directory."><CTA/></PageHero>
  <StatStrip items={[["FCA","Financial Conduct Authority"],["MCA","Ministry of Corporate Affairs"],["CBDT","Central Board of Direct Taxes"],["GSTN","Goods and Services Tax Network"]]}/>
  <Section eyebrow="OVERVIEW" title="Clear information, without the clutter."><div className="card-grid three"><Card title="FCA">Financial Conduct Authority</Card><Card title="MCA">Ministry of Corporate Affairs</Card><Card title="CBDT">Central Board of Direct Taxes</Card><Card title="GSTN">Goods and Services Tax Network</Card></div></Section>
  <Section eyebrow="WHY VFINFIT" title="Designed around clarity and confidence."><TrustBanner/></Section>
 </main></Layout>;
}