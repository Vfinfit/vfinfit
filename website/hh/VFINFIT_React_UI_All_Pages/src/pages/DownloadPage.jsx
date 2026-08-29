import React from "react";
import Layout from "../components/Layout";
import {PageHero,Section,Card} from "../components/PagePrimitives";
import {Apple,Download,ShieldCheck,Smartphone} from "lucide-react";

export default function DownloadPage(){
 return <Layout><main><PageHero eyebrow="DOWNLOAD CENTER" title="Everything you need, wherever you are." description="Access VFINFIT from your preferred device and keep your tax workflow close."><div className="download-buttons"><button className="store"><Apple/> App Store</button><button className="store"><Download/> Android</button></div></PageHero><Section eyebrow="MOBILE EXPERIENCE" title="Your tax workspace in your pocket."><div className="card-grid three"><Card icon={Smartphone} title="Mobile access">Review documents, tasks and filing status from anywhere.</Card><Card icon={ShieldCheck} title="Biometric security">Secure sign-in and protected account access.</Card><Card icon={Download} title="Fast downloads">Access important forms and documents whenever you need them.</Card></div></Section></main></Layout>;
}