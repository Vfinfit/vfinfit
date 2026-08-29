import React,{useState} from "react";
import Layout from "../components/Layout";
import {PageHero,Section} from "../components/PagePrimitives";
import {Search,ChevronDown} from "lucide-react";

const qs=["How is my money protected?","What fees do you charge?","How long does it take to file ITR?","Is my data secure?","What documents are required?","Can I track my refund?","How do I contact support?"];
export default function FAQPage(){
 const [open,setOpen]=useState(null);
 return <Layout><main><PageHero eyebrow="HELP CENTER" title="Frequently Asked Questions" description="Find clear answers to common tax, security and support questions."/><Section eyebrow="KNOWLEDGE BASE" title="What can we help you with?"><div className="search-box"><Search size={17}/><input placeholder="Search questions..."/></div><div className="faq">{qs.map((q,i)=><div className="faq-item" key={q}><button onClick={()=>setOpen(open===i?null:i)}><span>{q}</span><ChevronDown className={open===i?"rot":""}/></button>{open===i&&<p>VFINFIT provides structured guidance and digital workflows for this area. Contact an expert for advice specific to your circumstances.</p>}</div>)}</div></Section></main></Layout>;
}