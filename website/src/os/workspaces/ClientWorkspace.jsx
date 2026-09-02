import React, { useState } from 'react';
import { useOS } from '../context/OSContext';
import {
  ShieldCheck,
  FileText,
  Download,
  MessageSquare,
  CheckCircle2,
  Clock,
  ArrowRight,
  ExternalLink,
  DollarSign,
  Lock,
} from 'lucide-react';

export default function ClientWorkspace() {
  const {
    organization,
    applications,
    invoices,
    currentUser,
  } = useOS();

  // Find applications matching current client
  const myApps = applications.filter(
    (a) => a.customerId === 'cust_rahul_01' || a.customerEmail === currentUser.email
  );

  const activeApp = myApps[0] || applications[0];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* ─── Top Client Welcome Banner ─── */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 rounded-2xl p-6 text-white shadow-xl border border-blue-800/40">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5 mb-1.5">
              <span className="px-2.5 py-0.5 text-[10px] font-bold tracking-widest uppercase bg-blue-500/20 text-blue-300 border border-blue-400/30 rounded-full">
                VFinFit Client Portal
              </span>
              <span className="text-xs text-slate-400">• Welcome, {currentUser.name}</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Tax Compliance & Statutory Vault Portal
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Track your e-filing progress in real time, view official government acknowledgements, and access your encrypted document vault.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <a
              href="https://wa.me/919155790632"
              target="_blank"
              rel="noreferrer"
              className="flex items-center space-x-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-600/30 transition-all"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Contact Assigned CA</span>
            </a>
          </div>
        </div>

        {/* Statutory Escrow Protection Strip */}
        <div className="mt-6 pt-4 border-t border-blue-800/40 flex items-center justify-between text-xs text-blue-200">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-blue-400" />
            <span>
              All tax escrow deposits protected under DICGC coverage up to <strong>₹50,00,000</strong> per depositor with Scheduled Commercial Banks (HDFC, ICICI, SBI).
            </span>
          </div>
          <span className="font-mono text-emerald-400 font-bold hidden sm:inline">100% SECURE VAULT</span>
        </div>
      </div>

      {/* ─── Active Application Live Milestone Stepper ─── */}
      {activeApp && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-mono text-xs font-bold text-blue-700">{activeApp.id}</span>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">{activeApp.serviceName}</h2>
              <p className="text-xs text-slate-500">Assigned Partner: {activeApp.assignedEmployeeName}</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500 block">Current Status</span>
              <span className="px-3 py-1 text-xs font-bold rounded-full bg-blue-100 text-blue-800 uppercase">
                {activeApp.status}
              </span>
            </div>
          </div>

          {/* 4-Stage Visual Milestone Stepper */}
          <div className="py-4">
            <div className="grid grid-cols-4 gap-2 text-center relative">
              {/* Progress Line */}
              <div className="absolute top-4 left-1/8 right-1/8 h-1 bg-slate-100 z-0">
                <div
                  className="h-full bg-blue-600 transition-all duration-500"
                  style={{ width: `${activeApp.stageProgressPercent}%` }}
                ></div>
              </div>

              {[
                { step: 1, title: '1. Documents Intake', desc: 'Form 16 & PAN Uploaded' },
                { step: 2, title: '2. 26AS Verification', desc: 'CA Tax Computation' },
                { step: 3, title: '3. Govt Portal Filing', desc: 'Income Tax E-Filing' },
                { step: 4, title: '4. ITR-V Delivered', desc: 'Final Ack in Vault' },
              ].map((st) => {
                const isPassed = (activeApp.currentStageNumber || 1) >= st.step;
                const isCurrent = (activeApp.currentStageNumber || 1) === st.step;
                return (
                  <div key={st.step} className="relative z-10 flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-sm ${
                        isPassed
                          ? 'bg-blue-600 text-white'
                          : 'bg-white border-2 border-slate-200 text-slate-400'
                      } ${isCurrent ? 'ring-4 ring-blue-100' : ''}`}
                    >
                      {isPassed ? <CheckCircle2 className="w-4 h-4" /> : st.step}
                    </div>
                    <span className={`text-xs font-bold mt-2 ${isPassed ? 'text-slate-900' : 'text-slate-400'}`}>
                      {st.title}
                    </span>
                    <span className="text-[10px] text-slate-400 hidden sm:block mt-0.5">{st.desc}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ─── Two-Column Document Vault & Billing ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left: Document Vault */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Lock className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                My Encrypted Document Vault
              </h3>
            </div>
            <span className="text-xs text-slate-500">AES-256 GCM</span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <FileText className="w-4 h-4 text-blue-600" />
                <div>
                  <span className="font-bold text-slate-900 block">Form 16 Part A & B</span>
                  <span className="text-[10px] text-slate-500">Uploaded 31 Aug 2026</span>
                </div>
              </div>
              <button
                onClick={() => window.open('https://vfinfit.com/vault/sample-form16.pdf', '_blank')}
                className="p-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <FileText className="w-4 h-4 text-blue-600" />
                <div>
                  <span className="font-bold text-slate-900 block">Capital Gains Zerodha Tax P&L</span>
                  <span className="text-[10px] text-slate-500">Uploaded 31 Aug 2026</span>
                </div>
              </div>
              <button
                onClick={() => window.open('https://vfinfit.com/vault/sample-cg.pdf', '_blank')}
                className="p-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <div>
                  <span className="font-bold text-slate-900 block">Official ITR-V Ack (Previous Year)</span>
                  <span className="text-[10px] text-emerald-700 font-semibold">Verified by Income Tax Dept</span>
                </div>
              </div>
              <button
                onClick={() => window.open('https://vfinfit.com/vault/aoc4-srn-receipt.pdf', '_blank')}
                className="p-1.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Invoices & Tax Receipts */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Invoices & Official Receipts
              </h3>
            </div>
            <span className="text-xs text-slate-500">GST Input Credit Eligible</span>
          </div>

          <div className="space-y-2.5 text-xs">
            {invoices.map((inv) => (
              <div key={inv.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-slate-900">{inv.invoiceNumber}</span>
                    <span className="px-2 py-0.2 text-[10px] font-bold rounded bg-emerald-100 text-emerald-700">
                      {inv.status}
                    </span>
                  </div>
                  <p className="text-slate-500 mt-1">{inv.serviceName}</p>
                </div>
                <div className="text-right">
                  <span className="font-bold text-slate-900 block text-sm">₹{inv.totalAmount.toLocaleString()}</span>
                  <a
                    href={inv.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline text-[11px] font-semibold"
                  >
                    Download Invoice PDF
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
