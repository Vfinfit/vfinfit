import React from "react";
import { FileText, Building2, ShieldCheck, BarChart3, Headphones, UserRound } from "lucide-react";

function Phone({ back=false }) {
  return (
    <div className={"phone " + (back ? "phone-back" : "phone-front")}>
      <div className="phone-frame">
        <div className="phone-screen">
          <div className="island"/>
          <div className="phone-status"><span>9:41</span><span>◉  〰  ▰</span></div>
          <div className="phone-header"><span className="mini-brand">▣ VFINFIT</span><span>☰</span></div>
          {back ? <BackScreen/> : <FrontScreen/>}
        </div>
      </div>
    </div>
  );
}

function FrontScreen() {
  const services = [
    [FileText,"ITR Filing"],[FileText,"GST Services"],[FileText,"TDS Services"],
    [Building2,"Business Registration"],[ShieldCheck,"Audit & Assurance"],[BarChart3,"Financial Consultation"]
  ];
  return <div className="app-screen">
    <div className="phone-hero"><h2>Smart Taxes.<br/><b>Stronger Tomorrow.</b></h2><p>Professional tax solutions tailored for you and your business.</p><div className="tax-art">TAX<br/><small>▮ ▮▮ ▮▮▮</small></div></div>
    <h3>Our Services</h3>
    <div className="phone-services">{services.map(([I,t])=><div key={t}><span><I size={15}/></span><small>{t}</small></div>)}</div>
    <div className="phone-consult"><strong>Need Expert Tax Advice?</strong><small>Book a consultation with our experts today.</small><b>›</b></div>
    <h3>Why Choose VFINFIT?</h3>
    <div className="phone-benefits"><span><ShieldCheck/>Expert<br/>Professionals</span><span><ShieldCheck/>100%<br/>Compliance</span><span><Headphones/>Timely<br/>Support</span></div>
    <PhoneNav/>
  </div>;
}

function BackScreen() {
  return <div className="app-screen">
    <h2 className="welcome">Welcome back,<br/><i>Let's simplify taxes for you.</i></h2>
    <div className="overview-card"><small>Your Overview</small><div><span><b>02</b>Upcoming Due</span><span><b>12</b>Documents</span><span><em>In Progress</em>Refund Status</span></div></div>
    <h3>Recent Activity</h3>
    {["ITR Filing AY 2024-25","GST Return - April 2024","TDS Return Q4"].map((x,i)=><div className="activity" key={x}><FileText size={15}/><span><b>{x}</b><small>10 May 2024</small></span><em className={i===2?"pending":"done"}>{i===2?"Pending":"Filed"}</em></div>)}
    <div className="phone-consult"><strong>Have Questions?</strong><small>Talk to our tax expert now.</small><button>Book Consultation</button></div>
    <PhoneNav/>
  </div>;
}

function PhoneNav() { return <div className="phone-nav"><span>⌂<small>Home</small></span><span>⊞<small>Services</small></span><b>+</b><span>▱<small>Documents</small></span><span>♙<small>Profile</small></span></div>; }

export default function PhoneShowcase() {
  return <div className="phone-stage"><div className="stage-glow"/><Phone back/><Phone/></div>;
}