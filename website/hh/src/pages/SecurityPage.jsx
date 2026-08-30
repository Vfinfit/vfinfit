import React, { useState } from 'react';
import { 
  Lock, Shield, Server, Key, Eye, ShieldCheck, Fingerprint, 
  Globe, CheckCircle, AlertCircle, FileText, Download, 
  Clock, Activity, RefreshCw, Cpu, ChevronRight, CheckCircle2
} from 'lucide-react';
import BorderGlow from '../components/BorderGlow';
import LineSidebar from '../components/LineSidebar';

const layers = [
  { 
    num: '01',
    icon: Globe, 
    title: 'Network Perimeter & DDoS Defense', 
    desc: 'Cloudflare Enterprise WAF with DDoS mitigation, intelligent geo-fencing, and automated bot management. All incoming traffic is filtered through 300+ global PoP nodes.', 
    cert: 'Cloudflare Enterprise', 
    color: 'blue',
    specs: ['99.999% SLA Uptime', 'Layer 3/4/7 DDoS Protection', 'Zero-Day OWASP Rule Blocking']
  },
  { 
    num: '02',
    icon: Lock, 
    title: 'Transport Layer Encryption', 
    desc: 'Mandatory TLS 1.3 encryption with strict HSTS preloading. Mobile applications utilize cryptographic certificate pinning to eliminate man-in-the-middle risks.', 
    cert: 'SSL Labs A+ Rating', 
    color: 'purple',
    specs: ['TLS 1.3 Exclusive Ciphers', 'ChaCha20-Poly1305 / AES-GCM', 'Perfect Forward Secrecy (PFS)']
  },
  { 
    num: '03',
    icon: Key, 
    title: 'Cryptographic Key Management', 
    desc: 'Master encryption keys reside in FIPS 140-2 Level 3 Hardware Security Modules (HSMs). Automated key rotation every 90 days with multi-party quorum authorization.', 
    cert: 'FIPS 140-2 Level 3', 
    color: 'emerald',
    specs: ['Envelope Encryption Hierarchy', 'Dedicated Cloud HSM Modules', '90-Day Cryptographic Key Rotation']
  },
  { 
    num: '04',
    icon: Server, 
    title: 'Data-at-Rest & Vault Segregation', 
    desc: 'AES-256-GCM encryption applied to all database columns and object storage. Zero-knowledge document architecture generates time-limited signed URLs only.', 
    cert: 'AES-256-GCM Military Grade', 
    color: 'amber',
    specs: ['Zero-Knowledge Storage', 'Per-Record Field-Level Encryption', 'Encrypted Automated Backups']
  },
  { 
    num: '05',
    icon: Fingerprint, 
    title: 'Identity & Zero-Trust Access', 
    desc: 'WebAuthn hardware key biometric 2FA, granular role-based access controls (RBAC), and SOC 2 Type II audited immutable administrative session recordings.', 
    cert: 'SOC 2 Type II Audited', 
    color: 'rose',
    specs: ['FIDO2 / WebAuthn Biometric 2FA', 'Least-Privilege JIT Access', 'Tamper-Evident SIEM Audit Logs']
  },
];

const certifications = [
  { 
    name: 'SOC 2 Type II', 
    auditor: 'KPMG LLP', 
    status: 'Current & Unqualified', 
    date: 'Renewed Q2 2026', 
    scope: 'Security, Availability, Confidentiality, and Processing Integrity',
    color: ['#3b82f6', '#6366f1'] 
  },
  { 
    name: 'ISO/IEC 27001:2022', 
    auditor: 'BSI Group', 
    status: 'Certified Active', 
    date: 'Valid through 2028', 
    scope: 'Information Security Management System (ISMS) across all cloud and office environments',
    color: ['#10b981', '#06b6d4'] 
  },
  { 
    name: 'GDPR Compliance', 
    auditor: 'Independent DPO Assessment', 
    status: 'Fully Compliant', 
    date: 'Ongoing Continuous Audit', 
    scope: 'EU Data Protection Regulation, Data Subject Access Rights, Standard Contractual Clauses',
    color: ['#8b5cf6', '#ec4899'] 
  },
  { 
    name: 'DPDP Act 2023 (India)', 
    auditor: 'Internal + External Legal Audit', 
    status: '100% Compliant', 
    date: 'Enforced & Validated', 
    scope: 'Digital Personal Data Protection Act statutory notices, purpose limitation, and consent tracking',
    color: ['#f97316', '#eab308'] 
  },
];

const incidentSteps = [
  {
    phase: 'Triage & Detection',
    time: '< 15 Minutes',
    desc: 'Automated Datadog/CrowdStrike telemetry flags anomalies. 24/7 Security Operations Center (SOC) engineers initiate immediate triage.',
    icon: Activity
  },
  {
    phase: 'Isolation & Containment',
    time: '< 60 Minutes',
    desc: 'Targeted network segment isolation, revoked session tokens, and automated firewall rules prevent lateral movement.',
    icon: Shield
  },
  {
    phase: 'Remediation & Recovery',
    time: '< 4 Hours',
    desc: 'Clean environment restoration from verified immutable snapshots. Cryptographic key rotation initiated across affected services.',
    icon: RefreshCw
  },
  {
    phase: 'Regulatory Notification',
    time: '< 72 Hours',
    desc: 'Formal notification delivered to CERT-In, ICO (UK), affected depositors, and supervisory authorities as required by law.',
    icon: FileText
  }
];

const sections = [
  'Defense Layers', 
  'Certifications', 
  'Penetration Testing', 
  'Incident Response'
];

export default function SecurityPage({ onOpenVerifier, onOpenOnboarding }) {
  const [activeLayer, setActiveLayer] = useState(0);
  const [activeSection, setActiveSection] = useState(0);

  const handleSectionClick = (index) => {
    setActiveSection(index);
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  return (
    <div className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-slate-900">
      <div className="flex flex-col lg:flex-row gap-10">
        
        {/* Left Interactive LineSidebar */}
        <div className="hidden lg:block w-52 flex-shrink-0 sticky top-24 self-start">
          <div className="p-4 bg-white/70 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="text-[11px] font-extrabold uppercase tracking-widest text-purple-800 px-1">
              Navigation
            </div>
            <LineSidebar
              items={sections}
              activeIndex={activeSection}
              accentColor="#7c3aed"
              textColor="#64748b"
              markerColor="#cbd5e1"
              showIndex
              showMarker
              proximityRadius={120}
              maxShift={25}
              falloff="smooth"
              itemGap={14}
              fontSize={0.88}
              smoothing={120}
              onItemClick={handleSectionClick}
            />
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <button
                onClick={() => onOpenVerifier ? onOpenVerifier() : setActiveSection(1)}
                className="w-full text-center py-2 px-3 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-bold rounded-xl transition-colors border border-purple-200 flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
                Audit Report
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 space-y-12">
          
          {/* Header */}
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-50 border border-purple-200 rounded-full text-xs font-bold text-purple-800">
              <Lock className="w-3.5 h-3.5 text-purple-600" />
              <span>Trust Pillar #4 • Bank-Grade Security Architecture</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">Security Architecture</h1>
            <p className="text-base text-slate-600 max-w-2xl leading-relaxed font-medium">
              Five defense layers. Independently audited by KPMG. Zero critical vulnerabilities in our latest penetration test.
            </p>
          </div>

          {/* Quick Responsive Horizontal Section Tabs */}
          <div className="flex gap-1.5 bg-slate-100/90 p-1.5 rounded-2xl overflow-x-auto border border-slate-200 shadow-inner">
            {sections.map((sec, i) => (
              <button
                key={i}
                onClick={() => handleSectionClick(i)}
                className={`flex-1 min-w-[130px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap text-center ${
                  i === activeSection
                    ? 'bg-white text-purple-800 border border-purple-300 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <span className="font-mono text-[10px] opacity-60 mr-1.5">0{i + 1}</span>
                {sec}
              </button>
            ))}
          </div>

          {/* ════════════════ SECTION 0: DEFENSE LAYERS ════════════════ */}
          {(activeSection === 0) && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Five-Layer Defense System</h2>
                  <p className="text-xs text-slate-500 font-medium">Defense-in-depth isolation protecting every transaction and data asset</p>
                </div>
              </div>

              {/* Layer switch buttons */}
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

              {/* Active Layer Details */}
              <BorderGlow
                colors={['#8b5cf6', '#3b82f6', '#10b981']}
                borderRadius={24}
                glowRadius={30}
                edgeSensitivity={30}
              >
                <div className="p-8 space-y-5 animate-fadeIn bg-white/95 rounded-[24px]" key={activeLayer}>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-200 flex items-center justify-center">
                      {React.createElement(layers[activeLayer].icon, { className: 'w-6 h-6 text-purple-600' })}
                    </div>
                    <div>
                      <span className="text-xs font-mono font-bold text-purple-700">LAYER {layers[activeLayer].num} OF 05</span>
                      <h3 className="text-xl font-bold text-slate-900">{layers[activeLayer].title}</h3>
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed font-medium">{layers[activeLayer].desc}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    {layers[activeLayer].specs.map((sp, idx) => (
                      <div key={idx} className="p-3 bg-purple-50/60 border border-purple-200/70 rounded-xl text-xs font-bold text-purple-900 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-purple-600 flex-shrink-0" />
                        <span>{sp}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold font-mono text-emerald-800 bg-emerald-100 px-3 py-1.5 rounded-lg">
                      <CheckCircle className="w-3.5 h-3.5" /> {layers[activeLayer].cert}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">Independent FIPS & ISO validation</span>
                  </div>
                </div>
              </BorderGlow>
            </div>
          )}

          {/* ════════════════ SECTION 1: CERTIFICATIONS ════════════════ */}
          {(activeSection === 1 || activeSection === 0) && (
            <div className={`space-y-6 ${activeSection !== 0 ? 'animate-fadeIn' : 'pt-4'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Security Certifications & Audits</h2>
                  <p className="text-xs text-slate-500 font-medium">Institutional third-party certifications renewed annually</p>
                </div>
                {activeSection === 0 && (
                  <button onClick={() => setActiveSection(1)} className="text-xs font-bold text-purple-700 hover:underline">
                    View All Certifications →
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {certifications.map((c, i) => (
                  <BorderGlow key={i} colors={c.color} borderRadius={20} glowRadius={20} edgeSensitivity={40}>
                    <div className="p-6 space-y-3 bg-white/95 rounded-[20px]">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <ShieldCheck className="w-7 h-7 text-emerald-600" />
                          <h3 className="text-base font-bold text-slate-900">{c.name}</h3>
                        </div>
                        <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-md">
                          {c.status}
                        </span>
                      </div>
                      
                      <div className="text-xs text-slate-600 font-medium leading-relaxed">
                        <strong>Audit Scope:</strong> {c.scope}
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
                        <span>Auditor: <strong>{c.auditor}</strong></span>
                        <span className="font-mono text-purple-700">{c.date}</span>
                      </div>
                    </div>
                  </BorderGlow>
                ))}
              </div>
            </div>
          )}

          {/* ════════════════ SECTION 2: PENETRATION TESTING ════════════════ */}
          {(activeSection === 2 || activeSection === 0) && (
            <div className={`space-y-6 ${activeSection !== 0 ? 'animate-fadeIn' : 'pt-4'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Penetration Testing & Red Teaming</h2>
                  <p className="text-xs text-slate-500 font-medium">Latest external black-box and gray-box penetration test audit</p>
                </div>
                {activeSection === 0 && (
                  <button onClick={() => setActiveSection(2)} className="text-xs font-bold text-purple-700 hover:underline">
                    View Pen Test Details →
                  </button>
                )}
              </div>

              {/* Pen test results card */}
              <div className="p-6 bg-white/95 border border-slate-200 rounded-2xl space-y-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Eye className="w-5 h-5 text-purple-600" />
                    Latest Penetration Test Matrix (Q1 2026)
                  </h3>
                  <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
                    Conducted by CrowdStrike Falcon Complete
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl">
                    <div className="text-3xl font-black text-emerald-600 font-mono">0</div>
                    <div className="text-xs text-emerald-900 font-bold">Critical Vulnerabilities</div>
                  </div>
                  <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl">
                    <div className="text-3xl font-black text-emerald-600 font-mono">0</div>
                    <div className="text-xs text-emerald-900 font-bold">High Severity</div>
                  </div>
                  <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl">
                    <div className="text-3xl font-black text-amber-600 font-mono">2</div>
                    <div className="text-xs text-amber-900 font-bold">Medium (Remediated)</div>
                  </div>
                  <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-xl">
                    <div className="text-3xl font-black text-blue-600 font-mono">5</div>
                    <div className="text-xs text-blue-900 font-bold">Low / Informational</div>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                  <div className="text-xs font-bold text-slate-800">Test Methodology & Scope:</div>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    Comprehensive assessment covering web applications, mobile APIs, AWS/GCP cloud configurations, IAM policies, and infrastructure resilience. 100% of medium and low items were patched and verified within 14 days.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ════════════════ SECTION 3: INCIDENT RESPONSE ════════════════ */}
          {(activeSection === 3 || activeSection === 0) && (
            <div className={`space-y-6 ${activeSection !== 0 ? 'animate-fadeIn' : 'pt-4'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Incident Response SLA & Protocols</h2>
                  <p className="text-xs text-slate-500 font-medium">Strict time-bound incident containment and disaster recovery targets</p>
                </div>
                {activeSection === 0 && (
                  <button onClick={() => setActiveSection(3)} className="text-xs font-bold text-purple-700 hover:underline">
                    View Protocol →
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {incidentSteps.map((step, i) => (
                  <div key={i} className="p-5 bg-white/95 border border-slate-200 rounded-2xl space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-lg bg-purple-50 border border-purple-200 flex items-center justify-center">
                        <step.icon className="w-4 h-4 text-purple-700" />
                      </div>
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 bg-purple-100 text-purple-900 rounded">
                        {step.time}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{step.phase}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed font-medium">{step.desc}</p>
                  </div>
                ))}
              </div>

              <div className="p-5 bg-slate-900 text-white rounded-2xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-purple-400 text-xs font-bold uppercase tracking-wider">
                    <Clock className="w-4 h-4" /> Disaster Recovery SLA
                  </div>
                  <h4 className="text-sm font-bold">RTO &lt; 15 Minutes • RPO = 0 Seconds</h4>
                  <p className="text-xs text-slate-300">Synchronous multi-region database replication ensures zero data loss during failover.</p>
                </div>
                <button
                  onClick={() => onOpenVerifier ? onOpenVerifier() : null}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl transition-colors whitespace-nowrap"
                >
                  Verify Audit Logs
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
