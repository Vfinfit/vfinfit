import React, { useState } from 'react';
import { useOS } from '../context/OSContext';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Upload,
  ExternalLink,
  Plus,
  ArrowRight,
  Filter,
  User,
  ShieldCheck,
} from 'lucide-react';

export default function OperationsWorkspace() {
  const {
    applications,
    dispatchEvent,
    setIsTaskModalOpen,
    setSelectedTaskForEdit,
    setSelectedClientFor360,
  } = useOS();

  const [filterStage, setFilterStage] = useState('ALL');
  const [selectedApp, setSelectedApp] = useState(applications[0] || null);

  const filteredApps = applications.filter((app) => {
    if (filterStage === 'ALL') return true;
    if (filterStage === 'DELAYED') return app.slaStatus === 'OVERDUE' || app.slaStatus === 'AT_RISK';
    if (filterStage === 'COMPLETED') return app.status === 'COMPLETED';
    return app.status === filterStage;
  });

  const handleAdvanceStage = (app) => {
    let nextStageNum = (app.currentStageNumber || 1) + 1;
    let nextStageName = 'Processing';
    let progress = Math.min(100, (app.stageProgressPercent || 25) + 25);

    if (nextStageNum === 2) nextStageName = 'AIS & 26AS Reconciliation';
    if (nextStageNum === 3) nextStageName = 'CA Filing on Portal';
    if (nextStageNum === 4 || progress === 100) {
      nextStageNum = 4;
      nextStageName = 'ITR-V Acknowledgement Delivered';
      progress = 100;
    }

    dispatchEvent('application.stage_advanced', {
      appId: app.id,
      nextStageNumber: nextStageNum,
      nextStageName,
      progressPercent: progress,
      notes: `Advanced by Operations CA team to stage ${nextStageName}.`,
    });
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* ─── Top Operations Header ─── */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl border border-blue-900/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5 mb-1.5">
              <span className="px-2.5 py-0.5 text-[10px] font-bold tracking-widest uppercase bg-blue-500/20 text-blue-300 border border-blue-400/30 rounded-full">
                Tax Operations & CA Filing Engine
              </span>
              <span className="text-xs text-slate-400">• ITR + GST + MCA Live Filing Queues</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Service Workflow & Document Vaulting
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Filing pipelines, automated SLA countdown timers, split-screen document verification, and final vault delivery.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => {
                setSelectedTaskForEdit(null);
                setIsTaskModalOpen(true);
              }}
              className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-600/30 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create Operations Task</span>
            </button>
          </div>
        </div>

        {/* Operational Radar Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-blue-900/40">
          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Active Queue</span>
            <span className="text-lg font-extrabold text-white mt-1 block">{applications.length} Requests</span>
            <span className="text-[10px] text-blue-400 font-semibold">Real-time sync</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Under CA Review</span>
            <span className="text-lg font-extrabold text-white mt-1 block">
              {applications.filter((a) => a.status === 'IN_REVIEW').length}
            </span>
            <span className="text-[10px] text-slate-400">Docs verification</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Govt Portal Filing</span>
            <span className="text-lg font-extrabold text-indigo-400 mt-1 block">
              {applications.filter((a) => a.status === 'PROCESSING').length}
            </span>
            <span className="text-[10px] text-indigo-300">Ready for JSON upload</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">SLA At-Risk / Overdue</span>
            <span className="text-lg font-extrabold text-rose-400 mt-1 block">
              {applications.filter((a) => a.slaStatus === 'OVERDUE' || a.slaStatus === 'AT_RISK').length}
            </span>
            <span className="text-[10px] text-rose-300">Escalated to CEO</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Completed Filings</span>
            <span className="text-lg font-extrabold text-emerald-400 mt-1 block">
              {applications.filter((a) => a.status === 'COMPLETED').length}
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold">100% Vault Delivered</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Avg Turnaround</span>
            <span className="text-lg font-extrabold text-white mt-1 block">28.4 hrs</span>
            <span className="text-[10px] text-emerald-400 font-semibold">SLA Target: 48 hrs</span>
          </div>
        </div>
      </div>

      {/* ─── Two-Column Operations Layout ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side: Service Requests Queue (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            {/* Filter Tabs */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Service Queue ({filteredApps.length})
              </h3>
              <div className="flex space-x-1.5 text-xs">
                {['ALL', 'IN_REVIEW', 'PROCESSING', 'COMPLETED', 'DELAYED'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilterStage(f)}
                    className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                      filterStage === f ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Applications List */}
            <div className="space-y-3">
              {filteredApps.map((app) => (
                <div
                  key={app.id}
                  onClick={() => setSelectedApp(app)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    selectedApp?.id === app.id
                      ? 'border-blue-500 bg-blue-50/40 shadow-sm ring-1 ring-blue-500'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-blue-700">{app.id}</span>
                      <span className="text-sm font-bold text-slate-900">{app.customerName}</span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                        app.slaStatus === 'OVERDUE'
                          ? 'bg-rose-100 text-rose-800'
                          : app.slaStatus === 'AT_RISK'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {app.slaStatus}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-1">{app.serviceName}</p>

                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-1">
                      <span>Stage: <strong>{app.currentStageName}</strong></span>
                      <span>{app.stageProgressPercent}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          app.stageProgressPercent === 100 ? 'bg-emerald-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${app.stageProgressPercent}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>CA: <strong>{app.assignedEmployeeName}</strong></span>
                    <span>Fee: <strong className="text-slate-900">₹{app.feeAmount.toLocaleString()}</strong> ({app.paymentStatus})</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Selected Application Detail & Document Reviewer (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {selectedApp ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <span className="font-mono text-xs font-bold text-blue-700">{selectedApp.id}</span>
                  <h3 className="text-base font-bold text-slate-900">{selectedApp.customerName}</h3>
                  <p className="text-xs text-slate-500">{selectedApp.serviceName}</p>
                </div>
                <button
                  onClick={() => setSelectedClientFor360({ name: selectedApp.customerName, email: selectedApp.customerEmail, phone: selectedApp.customerPhone })}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
                >
                  Client 360
                </button>
              </div>

              {/* Stage Advancer Button */}
              <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-blue-900">Current Filing Stage:</span>
                  <span className="font-bold text-blue-700">{selectedApp.stageProgressPercent}% Complete</span>
                </div>
                <p className="text-xs text-blue-950 font-semibold">{selectedApp.currentStageName}</p>

                {selectedApp.stageProgressPercent < 100 ? (
                  <button
                    onClick={() => handleAdvanceStage(selectedApp)}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center justify-center space-x-1.5 transition-all"
                  >
                    <span>Advance to Next Stage</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <div className="flex items-center space-x-1.5 text-xs text-emerald-700 font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Filing completed & Deliverables in Vault</span>
                  </div>
                )}
              </div>

              {/* Uploaded Documents Review List */}
              <div>
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                  Client Uploaded Intake Documents ({selectedApp.documents?.length || 0})
                </h4>
                <div className="space-y-2">
                  {(selectedApp.documents || []).map((doc) => (
                    <div key={doc.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-4 h-4 text-blue-600" />
                        <div>
                          <span className="font-bold text-slate-900 block">{doc.name}</span>
                          <span className="text-[10px] text-slate-500">{doc.reviewedBy ? `Reviewed by ${doc.reviewedBy}` : 'Pending Verification'}</span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 font-bold rounded bg-emerald-100 text-emerald-800 text-[10px]">
                        {doc.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Deliverable Publish Box */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                  Publish Final Deliverable to Client Vault
                </h4>
                <p className="text-xs text-slate-500 mb-3">
                  Delivering files (ITR-V, GST Ack, MCA SRN) automatically triggers signed client download links via WhatsApp and Email.
                </p>
                <button
                  onClick={() => {
                    handleAdvanceStage(selectedApp);
                  }}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center space-x-2 shadow-sm"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload & Deliver to Vault</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs shadow-sm">
              Select an application from the queue to review documents and update stages.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
