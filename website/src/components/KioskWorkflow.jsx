import React from 'react';
import { Store, MessageSquare, CheckCircle2, MapPin, Phone } from 'lucide-react';

export default function KioskWorkflow() {
  const steps = [
    {
      num: "1",
      icon: Store,
      title: "Meet your nearest Kiosk",
      description: "Walk into any of our franchisee locations for on-the-spot document scanning, application intake, and physical assistance."
    },
    {
      num: "2",
      icon: MessageSquare,
      title: "Consult & Submit",
      description: "Discuss your tax or business compliance needs with our kiosk partner. They securely collect your details and push them to our CA experts."
    },
    {
      num: "3",
      icon: CheckCircle2,
      title: "Relax & Done",
      description: "We handle the complex government portal filings, approvals, and compliance. Access final documents directly at your kiosk or digital vault."
    }
  ];

  const offices = [
    {
      title: "Patna Franchise Hub",
      badge: "HQ",
      building: "Maurya Lok Complex, Block C",
      address: "Shop #14, 5th Floor, Patna, Bihar 800001",
      phone: "+91 91557 90032"
    },
    {
      title: "Delhi Financial Center",
      badge: "ACTIVE",
      building: "Connaught Place, Block C",
      address: "Connaught Hub, New Delhi 110001",
      phone: "+91 98112 23344"
    },
    {
      title: "Bengaluru Tech Hub",
      badge: "ACTIVE",
      building: "Indiranagar 100ft Road",
      address: "Startup Hub, Indiranagar, Bengaluru 560038",
      phone: "+91 98765 10003"
    }
  ];

  return (
    <section id="kiosk" className="py-20 bg-slate-900/40 border-b border-slate-800/80 relative">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1 text-xs font-semibold text-indigo-300">
            <span>HYBRID KIOSK FRANCHISE NETWORK</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-white tracking-tight">
            How It Works (Kiosk Model)
          </h2>
          <p className="text-base sm:text-lg text-slate-400">
            Physical Kiosk Franchise Network — combining localized offline assistance with high-speed digital CA processing.
          </p>
        </div>

        {/* 3 Step Workflow */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div 
                key={idx}
                className="glass-card rounded-3xl p-8 relative flex flex-col items-center text-center group"
              >
                <div className="absolute -top-4 left-6 h-8 w-8 rounded-full bg-blue-600 font-mono font-bold text-white text-sm flex items-center justify-center shadow-lg">
                  {step.num}
                </div>
                <div className="my-4 h-16 w-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all">
                  <Icon className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold font-heading text-white mb-3">{step.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{step.description}</p>
              </div>
            );
          })}
        </div>

        {/* Presence Locations */}
        <div id="presence" className="space-y-8 pt-4">
          <h3 className="text-2xl font-bold font-heading text-center text-white">Our Office & Franchise Presence</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {offices.map((office, idx) => (
              <div key={idx} className="glass-card rounded-2xl p-6 hover:border-blue-500/40">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <h4 className="font-bold text-white text-base">{office.title}</h4>
                  </div>
                  <span className={`text-[10px] font-bold font-mono px-2.5 py-1 rounded-full ${
                    office.badge === 'HQ' ? 'bg-blue-600 text-white' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  }`}>
                    {office.badge}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-200">{office.building}</p>
                <p className="text-xs text-slate-400 mb-4">{office.address}</p>
                <a 
                  href={`tel:${office.phone.replace(/\s+/g, '')}`} 
                  className="inline-flex items-center gap-2 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{office.phone}</span>
                </a>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
