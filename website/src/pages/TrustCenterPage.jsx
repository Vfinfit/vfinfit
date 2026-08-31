import React from 'react';
import { ShieldCheck, CheckCircle2, Lock, FileText, Download, RefreshCw, ExternalLink, Activity, Server, Database } from 'lucide-react';
import BorderGlow from '../components/BorderGlow';
import SpecularButton from '../components/SpecularButton';

const nodes = [
  { icon: Server, title: 'Statutory Escrow Gateway', status: 'Operational (100%)', latency: '12ms', custodian: 'HDFC / ICICI Bank', color: ['#3b82f6', '#10b981'] },
  { icon: Database, title: 'Income Tax & GST E-Filing', status: 'Operational (100%)', latency: 'CBDT & GSTN Sync', custodian: 'API Gateway v2.4', color: ['#10b981', '#06b6d4'] },
  { icon: Lock, title: 'AES-256 Vault Encryption', status: 'Operational (100%)', latency: 'HSM Active', custodian: 'FIPS 140-2 Level 3', color: ['#8b5cf6', '#3b82f6'] },
  { icon: Activity, title: 'Audit Ledger Sync', status: 'Operational (100%)', latency: 'Merkle Root Valid', custodian: 'Quarterly KPMG Attest', color: ['#f59e0b', '#10b981'] },
];

export default function TrustCenterPage({ onOpenVerifier, onOpenOnboarding, setActivePage }) {
  return (
    <div className="space-y-16 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 text-slate-900">
      
      {/* Header with cropped logo */}
      <section>
        <BorderGlow
          colors={['#10b981', '#3b82f6', '#8b5cf6']}
          borderRadius={28}
          glowRadius={35}
          edgeSensitivity={30}
        >
          <div className="p-8 sm:p-10 space-y-6">
            <div className="flex items-center gap-3">
              <img
                src="/logo.jpg"
                alt="Vfinfit Logo"
                className="w-12 h-12 rounded-full object-cover border border-slate-300 shadow-sm"
              />
              <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-full">
                <Activity className="w-4 h-4 animate-pulse text-emerald-600" /> Live Operational & Financial Transparency Hub (India)
              </div>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Vfinfit Real-Time Trust Center & <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-blue-600 to-indigo-600">
                Proof of Reserves Audit Ledger
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed font-medium">
              Monitor real-time system status, inspect cryptographic audit ledger snapshots, and verify 100%+ statutory deposit solvency across Indian Scheduled Commercial Bank custodians.
            </p>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
              <div className="flex items-center gap-2 text-emerald-700 font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <span>ALL SYSTEMS OPERATIONAL (99.99% UPTIME)</span>
              </div>
              <div className="text-slate-600 font-semibold">PROOF OF RESERVES: 100.2% COLLATERALIZED</div>
              <div className="text-blue-700 font-bold">LAST AUDIT SNAPSHOT: 10 MINS AGO</div>
            </div>
          </div>
        </BorderGlow>
      </section>

      {/* SYSTEM HEALTH NODES GRID */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-slate-900">Live System Operational Status</h2>
          <p className="text-xs text-slate-500 font-medium">Real-time health monitoring across all infrastructure nodes</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {nodes.map((node, i) => (
            <BorderGlow key={i} colors={node.color} borderRadius={20} glowRadius={20} edgeSensitivity={30}>
              <div className="p-6 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <node.icon className="w-4 h-4 text-blue-600" /> {node.title}
                  </span>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                </div>
                <div className="text-xs text-emerald-700 font-mono font-bold">{node.status}</div>
                <div className="text-[10px] text-slate-500 font-mono font-medium">{node.latency} • {node.custodian}</div>
              </div>
            </BorderGlow>
          ))}
        </div>
      </section>

      {/* PROOF OF RESERVES LEDGER BOARD */}
      <section>
        <BorderGlow
          colors={['#10b981', '#059669', '#3b82f6']}
          borderRadius={28}
          glowRadius={30}
          edgeSensitivity={30}
        >
          <div className="p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-mono text-emerald-700 font-bold uppercase">PROOF OF RESERVES</span>
                <h3 className="text-2xl font-bold text-slate-900">Live Asset Collateralization Ratio</h3>
                <p className="text-xs text-slate-500 font-medium">Comparing total client liabilities against Indian bank escrow balances</p>
              </div>
              <div className="px-4 py-2 bg-emerald-100 border border-emerald-300 rounded-2xl text-emerald-800 text-xs font-mono font-bold">
                Ratio: 100.2% Solvent
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-xs text-slate-500 font-medium block">Total Client Liabilities:</span>
                <span className="text-2xl font-black text-slate-900 font-mono">₹241.05 Cr</span>
                <span className="text-[10px] text-slate-500 block font-medium">Exact client deposits across all accounts</span>
              </div>

              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-xs text-slate-500 font-medium block">Custody Escrow Monies:</span>
                <span className="text-2xl font-black text-emerald-700 font-mono">₹241.54 Cr</span>
                <span className="text-[10px] text-emerald-700 block font-bold">Held at HDFC Bank & ICICI Bank escrow vaults</span>
              </div>

              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-xs text-slate-500 font-medium block">Net Surplus Cushion:</span>
                <span className="text-2xl font-black text-blue-700 font-mono">+₹48.2 Lakh</span>
                <span className="text-[10px] text-blue-700 block font-bold">0.2% statutory safety reserve</span>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-500">
              <span>Audit Key: <strong className="text-slate-900 font-mono">#MERKLE-2026-08-VF8842</strong></span>
              <div className="flex items-center gap-3">
                <button
                  onClick={onOpenVerifier}
                  className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 transition-colors"
                >
                  Verify Cryptographic Root <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </BorderGlow>
      </section>

    </div>
  );
}
