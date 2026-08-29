import React from "react";
import Layout from "../components/Layout";
import {PageHero,Section,CTA} from "../components/PagePrimitives";
import {Phone,Mail,MapPin} from "lucide-react";

export default function ContactPage(){
 return <Layout><main><PageHero eyebrow="CONTACT" title="We're here to help. Get in touch." description="Reach the VFINFIT team for tax, compliance and support questions."/>
 <Section eyebrow="DIRECT SUPPORT" title="Start a conversation."><div className="contact-layout"><form className="contact-form" onSubmit={e=>e.preventDefault()}><label>Full Name<input placeholder="Enter your name"/></label><label>Email Address<input placeholder="Enter your email"/></label><label>Subject<select><option>Select subject</option><option>Tax consultation</option><option>Compliance</option><option>Support</option></select></label><label>Message<textarea placeholder="Describe your concern"/></label><button className="primary-btn">Submit enquiry</button></form><div className="contact-side"><div><Phone/><b>+91 98765 43210</b><small>Available for urgent requests</small></div><div><Mail/><b>support@vfinfit.com</b><small>Response during business hours</small></div><div><MapPin/><b>India</b><small>Professional tax consultancy</small></div></div></div></Section></main></Layout>;
}