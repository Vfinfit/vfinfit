import React from 'react';
import { AlertCircle } from 'lucide-react';

export default function MarqueeBanner() {
  const updates = [
    "New Income Tax Return (ITR) filing deadline for FY 2024-25 updated. E-file today with our CA experts.",
    "GST Registration process simplified for MSMEs & sole proprietors with fast turnaround.",
    "Important: Link your PAN and Aadhaar before deadline to avoid penalties and bank freezes.",
    "Revised capital gains tax structures introduced in the latest budget. Consult our experts.",
    "Company Registration & MSME Udyam Certificate issued within 48 hours."
  ];

  return (
    <div className="bg-amber-950/40 border-b border-amber-500/20 py-2.5 overflow-hidden whitespace-nowrap relative flex items-center">
      <div className="flex items-center pl-4 pr-6 z-20 bg-slate-950/90 h-full border-r border-amber-500/30 shrink-0">
        <AlertCircle className="w-4 h-4 text-amber-400 mr-2 animate-pulse" />
        <span className="text-xs font-bold tracking-wider text-amber-400 uppercase font-mono">
          LATEST UPDATES:
        </span>
      </div>

      <div className="inline-flex animate-marquee items-center text-sm font-medium text-amber-200/90">
        {updates.concat(updates).map((item, index) => (
          <span key={index} className="mx-6 flex items-center gap-2">
            <span className="text-amber-500 font-bold">•</span>
            <span>{item}</span>
          </span>
        ))}
      </div>

      {/* Fade overlays */}
      <div className="absolute right-0 top-0 bottom-0 z-10 bg-gradient-to-l from-slate-950 to-transparent w-12 pointer-events-none" />
    </div>
  );
}
