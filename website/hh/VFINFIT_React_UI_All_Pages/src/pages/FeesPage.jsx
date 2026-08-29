import React,{useState} from "react";
import Layout from "../components/Layout";
import {PageHero,Section,CTA,Card} from "../components/PagePrimitives";
import {Calculator, CheckCircle2} from "lucide-react";

export default function FeesPage(){
 const [income,setIncome]=useState(500000);
 const base=499, gst=Math.round(base*.18), total=base+gst;
 return <Layout><main>
  <PageHero eyebrow="FEE TRANSPARENCY" title="Zero Hidden Fees. 100% Transparent." description="See how a service fee is structured before you commit.">
   <CTA/>
  </PageHero>
  <Section eyebrow="FEE CALCULATOR" title="Understand the number before you pay.">
   <div className="calculator"><div className="calc-input"><label>Annual income</label><input type="number" value={income} onChange={e=>setIncome(+e.target.value)}/></div><div className="calc-row"><span>Statutory fee</span><b>₹200</b></div><div className="calc-row"><span>Base service fee</span><b>₹{base}</b></div><div className="calc-row"><span>GST (18%)</span><b>₹{gst}</b></div><div className="calc-total"><span>Total payable</span><strong>₹{total}</strong></div><small>No surprise add-ons. You see what you pay and why.</small></div>
  </Section>
  <Section eyebrow="PLANS" title="Choose the right plan."><div className="pricing-grid">{[["Starter","₹499","For individuals"],["Professional","₹999","For professionals"],["Business","₹1,999","For businesses"]].map(([a,b,c],i)=><Card key={a} accent={i===1} title={a}><div className="price">{b}<small>/month</small></div><p>{c}</p><div className="feature-list"><div><CheckCircle2/>Transparent pricing</div><div><CheckCircle2/>Expert support</div><div><CheckCircle2/>Digital documents</div></div><CTA/></Card>)}</div></Section>
 </main></Layout>;
}