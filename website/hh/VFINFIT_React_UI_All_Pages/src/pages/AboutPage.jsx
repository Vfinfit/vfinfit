import React from "react";
import Layout from "../components/Layout";
import { PageHero, Section, Card, StatStrip, CTA, TrustBanner } from "../components/PagePrimitives";

export default function AboutPage() {
 return <Layout><main>
  <PageHero eyebrow="ABOUT VFINFIT" title="Built for verifiable financial trust." description="Our mission is to make tax, compliance and financial decisions easier to understand and easier to verify."><CTA/></PageHero>
  <StatStrip items={[["Mission","Make professional financial support more transparent."],["Principles","Clarity, responsibility and responsive support."],["People","Tax and compliance professionals working alongside technology."]]}/>
  <Section eyebrow="OVERVIEW" title="Clear information, without the clutter."><div className="card-grid three"><Card title="Mission">Make professional financial support more transparent.</Card><Card title="Principles">Clarity, responsibility and responsive support.</Card><Card title="People">Tax and compliance professionals working alongside technology.</Card></div></Section>
  <Section eyebrow="WHY VFINFIT" title="Designed around clarity and confidence."><TrustBanner/></Section>
 </main></Layout>;
}