import React, { useState } from 'react';
import { Lock, Shield, Server, Key, Eye, ShieldCheck, Fingerprint, Globe, CheckCircle } from 'lucide-react';
import BorderGlow from '../components/BorderGlow';
import LineSidebar from '../components/LineSidebar';

const layers = [
  { icon: Globe, title: 'Network Perimeter', desc: 'Cloudflare Enterprise WAF with DDoS mitigation, geo-fencing, and bot management. All traffic routed through PoP nodes.', cert: 'Cloudflare Enterprise', color: 'blue' },
  { icon: Lock, title: 'Transport Encryption', desc: 'TLS 1.3 with HSTS preloading. Certificate pinning on mobile apps. Perfect Forward Secrecy ensures session isolation.', cert: 'SSL Labs A+', color: 'purple' },
  { icon: Key, title: 'Key Management', desc: 'Cryptographic keys stored in FIPS 140-2 Level 3 Hardware Security Modules (HSMs). Key rotation every 90 days.', cert: 'FIPS 140-2 Level 3', color: 'emerald' },
  { icon: Server, title: 'Data at Rest', desc: 'AES-256-GCM encryption for all stored data. Zero-knowledge document architecture — time-limited signed URLs only.', cert: 'AES-256-GCM', color: 'amber' },
  { icon: Fingerprint, title: 'Identity & Access', desc: 'Biometric 2FA, hardware-backed key attestation, role-based access controls. SOC 2 Type II audited access logs.', cert: 'SOC 2 Type II', color: 'rose' },
];

const certifications = [
  { name: 'SOC 2 Type II', auditor: 'KPMG', status: 'Current', date: 'Renewed Q2 2026', color: ['#3b82f6', '#6366f1'] },
  { name: 'ISO/IEC 27001:2022', auditor: 'BSI Group', status: 'Current', date: 'Valid through 2028', color: ['#10b981', '#06b6d4'] },
  { name: 'GDPR Compliant', auditor: 'DPO Assessment', status: 'Current', date: 'Ongoing', color: ['#8b5cf6', '#ec4899'] },
  { name: 'DPDP Act 2023', auditor: 'Internal + Legal', status: 'Current', date: 'Compliant', color: ['#f97316', '#eab308'] },
];

const sections = ['Defense Layers', 'Certifications', 'Penetration Testing', 'Incident Response'];

export default function SecurityPage({ onOpenVerifier, onOpenOnboarding }) {
  const [activeLayer, setActiveLayer] = useState(0);

  return (
    <div className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-slate-900">
      <div className="flex gap-10">
        
        <div className="hidden lg:block w-48 flex-shrink-0 sticky top-24 self-start">
          <LineSidebar
            items={sections}
            accentColor="#7c3aed"
            textColor="#64748b"
            markerColor="#cbd5e1"
            showIndex
            showMarker
            proximityRadius={100}
            maxShift={30}
            falloff="smooth"
            itemGap={20}
            fontSize={0.9}
            smoothing={100}
            defaultActive={0}
          />
        </div>

        <div className="flex-1 space-y-16">
          
          <div className="space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-purple-700">Trust Pillar #4</span>
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">Security Architecture</h1>
            <p className="text-base text-slate-600 max-w-2xl leading-relaxed font-medium">
              Five defense layers. Independently audited by KPMG. Zero critical vulnerabilities in our latest penetration test.
            </p>
          </div>

          {/* 5-layer defense selector */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-slate-900">Five-Layer Defense</h2>

            <div className="flex gap-1.5 bg-slate-100 p-1.5 rounded-2xl overflow-x-auto border border-slate-200">
              {layers.map((l, i) => (
                <button
                  key={i}
                  onClick={() => setActiveLayer(i)}
                  className={`flex-1 min-w-0 px-3 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center justify-center gap-1.5 ${
                    i === activeLayer
                      ? 'bg-white text-purple-800 border border-purple-300 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <l.icon className="w-3.5 h-3.5" />
                  <span>Layer {i + 1}</span>
                </button>
              ))}
            </div>

            <BorderGlow
              colors={['#8b5cf6', '#3b82f6', '#10b981']}
              borderRadius={24}
              glowRadius={30}
              edgeSensitivity={30}
            >
              <div className="p-8 space-y-4 animate-fadeIn" key={activeLayer}>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-200 flex items-center justify-center">
                    {React.createElement(layers[activeLayer].icon, { className: 'w-6 h-6 text-purple-600' })}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{layers[activeLayer].title}</h3>
                    <span className="text-xs font-mono font-bold text-slate-500">LAYER {activeLayer + 1} OF 5</span>
                  </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed font-medium">{layers[activeLayer].desc}</p>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold font-mono text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg">
                  <CheckCircle className="w-3.5 h-3.5" /> {layers[activeLayer].cert}
                </span>
              </div>
            </BorderGlow>
          </div>

          {/* Certification cards */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">Security Certifications</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {certifications.map((c, i) => (
                <BorderGlow key={i} colors={c.color} borderRadius={20} glowRadius={20} edgeSensitivity={40}>
                  <div className="p-6 flex items-center gap-4">
                    <ShieldCheck className="w-9 h-9 text-emerald-600 flex-shrink-0" />
                    <div className="flex-1">
                      <h3 className="text-base font-bold text-slate-900">{c.name}</h3>
                      <p className="text-xs text-slate-500 font-medium">Auditor: {c.auditor}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-md">{c.status}</span>
                      <div className="text-[10px] text-slate-500 font-medium mt-1">{c.date}</div>
                    </div>
                  </div>
                </BorderGlow>
              ))}
            </div>
          </div>

          {/* Pen test results */}
          <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-4 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Eye className="w-5 h-5 text-purple-600" />
              Latest Penetration Test Results
            </h3>
            <div className="grid grid-cols-4 gap-4">
              <div>
                <div className="text-3xl font-black text-emerald-600 font-mono">0</div>
                <div className="text-xs text-slate-500 font-bold">Critical</div>
              </div>
              <div>
                <div className="text-3xl font-black text-emerald-600 font-mono">0</div>
                <div className="text-xs text-slate-500 font-bold">High</div>
              </div>
              <div>
                <div className="text-3xl font-black text-amber-600 font-mono">2</div>
                <div className="text-xs text-slate-500 font-bold">Medium (Remediated)</div>
              </div>
              <div>
                <div className="text-3xl font-black text-blue-600 font-mono">5</div>
                <div className="text-xs text-slate-500 font-bold">Low / Info</div>
              </div>
            </div>
            <p className="text-xs text-slate-500 font-medium">Conducted by CrowdStrike • Q1 2026 • Report available under NDA</p>
          </div>
        </div>
      </div>
    </div>
  );
}
