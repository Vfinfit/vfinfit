import React from 'react';
import { Users, Briefcase, MapPin, Award } from 'lucide-react';

export default function StatsSection() {
  const stats = [
    {
      icon: Users,
      value: "10,000+",
      label: "Happy Clients",
      description: "Across Bihar, Delhi & Karnataka"
    },
    {
      icon: Briefcase,
      value: "31+",
      label: "Services Offered",
      description: "Tax, Compliance & Registrations"
    },
    {
      icon: MapPin,
      value: "3",
      label: "Office Locations",
      description: "Patna, Delhi & Bengaluru Hubs"
    },
    {
      icon: Award,
      value: "100%",
      label: "Commitment",
      description: "Accurate & Timely Tax Filing"
    }
  ];

  return (
    <section id="about" className="py-20 bg-slate-950 border-b border-slate-800/80 relative">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-white tracking-tight">
            Numbers That Speak for Us
          </h2>
          <p className="text-base sm:text-lg text-slate-400">
            We let our track record speak for itself. Here is a quick snapshot of what we have achieved together with our clients.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div 
                key={idx}
                className="glass-card rounded-2xl p-6 sm:p-8 text-center group hover:bg-slate-900/90"
              >
                <div className="mx-auto mb-4 h-12 w-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all">
                  <Icon className="w-6 h-6" />
                </div>
                <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-mono text-white mb-2 text-gradient-accent">
                  {stat.value}
                </div>
                <h3 className="text-base font-bold text-slate-200 mb-1">{stat.label}</h3>
                <p className="text-xs text-slate-400 font-medium">{stat.description}</p>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
