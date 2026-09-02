import React, { useState } from 'react';
import { useOS } from '../context/OSContext';
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Users,
  FileText,
  DollarSign,
  Plus,
  ArrowUpRight,
  Clock,
  Briefcase,
  Layers,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import ApprovalModal from '../components/shared/ApprovalModal';

export default function CEOWorkspace() {
  const {
    organization,
    applications,
    leads,
    customers,
    tasks,
    invoices,
    approvals,
    marketingCampaigns,
    setIsTaskModalOpen,
    setSelectedTaskForEdit,
    setSelectedClientFor360,
  } = useOS();

  const [selectedApproval, setSelectedApproval] = useState(null);

  // Executive Metrics Calculations
  const totalRevenue = invoices.reduce((acc, inv) => acc + (inv.paidAmount || 0), 0);
  const activeApplications = applications.filter((a) => a.status !== 'COMPLETED');
  const delayedApplications = applications.filter((a) => a.slaStatus === 'OVERDUE' || a.slaStatus === 'AT_RISK');
  const pendingApprovalsList = approvals.filter((a) => a.status === 'PENDING');
  const overdueTasks = tasks.filter((t) => t.status !== 'COMPLETED' && t.dueDate < new Date().toISOString().slice(0, 10));
  const totalMarketingSpend = marketingCampaigns.reduce((acc, c) => acc + c.spend, 0);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* ─── Top Executive Summary Banner ─── */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 rounded-2xl p-6 text-white shadow-xl border border-blue-900/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5 mb-1.5">
              <span className="px-2.5 py-0.5 text-[10px] font-bold tracking-widest uppercase bg-blue-500/20 text-blue-300 border border-blue-400/30 rounded-full">
                CEO Strategic Command Center
              </span>
              <span className="text-xs text-slate-400">• CIN: {organization.cin}</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Company Operating Overview
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Live cross-department visibility connecting Leads, Applications, Revenue, Filing Operations, and Executive Sign-offs.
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
              <span>Assign Company Task</span>
            </button>
          </div>
        </div>

        {/* Executive KPI Radar Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-blue-900/40">
          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Total Revenue Inflow</span>
            <div className="flex items-baseline space-x-1 mt-1">
              <span className="text-lg font-extrabold text-white">₹{totalRevenue.toLocaleString()}</span>
            </div>
            <span className="text-[10px] text-emerald-400 font-semibold flex items-center mt-1">
              <TrendingUp className="w-3 h-3 mr-0.5" /> +18.4% MoM
            </span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Active Leads (CRM)</span>
            <div className="flex items-baseline space-x-1 mt-1">
              <span className="text-lg font-extrabold text-white">{leads.length}</span>
            </div>
            <span className="text-[10px] text-blue-400 font-semibold">92% Qualified</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Active Applications</span>
            <div className="flex items-baseline space-x-1 mt-1">
              <span className="text-lg font-extrabold text-white">{activeApplications.length}</span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium">{applications.length} Total Processed</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Delayed / At-Risk</span>
            <div className="flex items-baseline space-x-1 mt-1">
              <span className={`text-lg font-extrabold ${delayedApplications.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {delayedApplications.length}
              </span>
            </div>
            <span className="text-[10px] text-rose-300 font-semibold">Needs attention</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Pending Approvals</span>
            <div className="flex items-baseline space-x-1 mt-1">
              <span className={`text-lg font-extrabold ${pendingApprovalsList.length > 0 ? 'text-amber-400' : 'text-slate-300'}`}>
                {pendingApprovalsList.length}
              </span>
            </div>
            <span className="text-[10px] text-amber-300 font-semibold">Sign-off required</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Marketing ROAS</span>
            <div className="flex items-baseline space-x-1 mt-1">
              <span className="text-lg font-extrabold text-white">3.07x</span>
            </div>
            <span className="text-[10px] text-emerald-400 font-semibold">Spend: ₹{(totalMarketingSpend / 1000).toFixed(0)}k</span>
          </div>
        </div>
      </div>

      {/* ─── Two-Column Executive Cockpit ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Needs Attention Radar & Approvals */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section: Needs Attention Radar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 bg-rose-100 text-rose-600 rounded-lg">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Needs Your Executive Attention
                </h3>
              </div>
              <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-rose-50 text-rose-700 border border-rose-100">
                {delayedApplications.length + overdueTasks.length + pendingApprovalsList.length} Action Items
              </span>
            </div>

            <div className="space-y-3">
              {/* Delayed Application Item */}
              {delayedApplications.map((app) => (
                <div
                  key={app.id}
                  className="p-4 bg-rose-50/50 border border-rose-200 rounded-xl flex items-center justify-between hover:bg-rose-50 transition-all"
                >
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-rose-100 text-rose-700 rounded-lg mt-0.5">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-mono font-bold text-rose-900">{app.id}</span>
                        <span className="text-sm font-bold text-slate-900">{app.customerName}</span>
                        <span className="px-2 py-0.2 text-[10px] font-bold rounded bg-rose-200 text-rose-800 uppercase">
                          {app.slaStatus}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{app.serviceName} • {app.notes}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedTaskForEdit(null);
                      setIsTaskModalOpen(true);
                    }}
                    className="px-3 py-1.5 bg-white border border-rose-300 text-rose-700 hover:bg-rose-100 text-xs font-semibold rounded-lg shrink-0 ml-4 shadow-sm"
                  >
                    Escalate Task
                  </button>
                </div>
              ))}

              {/* Pending Approval Items */}
              {pendingApprovalsList.map((appr) => (
                <div
                  key={appr.id}
                  className="p-4 bg-amber-50/50 border border-amber-200 rounded-xl flex items-center justify-between hover:bg-amber-50 transition-all"
                >
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-amber-100 text-amber-700 rounded-lg mt-0.5">
                      <DollarSign className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-mono font-bold text-amber-900">{appr.approvalType}</span>
                        <span className="text-sm font-bold text-slate-900">{appr.title}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{appr.reason}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedApproval(appr)}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shrink-0 ml-4 shadow-sm"
                  >
                    Review & Decide
                  </button>
                </div>
              ))}

              {delayedApplications.length === 0 && pendingApprovalsList.length === 0 && (
                <div className="py-6 text-center text-xs text-slate-400">
                  <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1" />
                  All applications and approvals are on schedule. Zero executive blockers!
                </div>
              )}
            </div>
          </div>

          {/* Section: Cross-Department Lead-to-Revenue Funnel */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
              Cross-Department Lead-to-Revenue Funnel
            </h3>
            <div className="grid grid-cols-4 gap-3 text-center">
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="text-xs font-semibold text-slate-500 block mb-1">1. Marketing Leads</span>
                <span className="text-xl font-extrabold text-blue-600">310</span>
                <span className="text-[10px] text-slate-400 block mt-1">Meta Ads & SEO</span>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="text-xs font-semibold text-slate-500 block mb-1">2. Qualified Prospects</span>
                <span className="text-xl font-extrabold text-indigo-600">186</span>
                <span className="text-[10px] text-slate-400 block mt-1">60% Qualification</span>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="text-xs font-semibold text-slate-500 block mb-1">3. Converted Clients</span>
                <span className="text-xl font-extrabold text-emerald-600">52</span>
                <span className="text-[10px] text-slate-400 block mt-1">28% Conversion</span>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="text-xs font-semibold text-slate-500 block mb-1">4. Net Revenue</span>
                <span className="text-xl font-extrabold text-slate-900">₹5.12L</span>
                <span className="text-[10px] text-emerald-600 font-bold block mt-1">3.07x ROAS</span>
              </div>
            </div>
          </div>

          {/* Section: Live Active Applications Pipeline */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Filing Operations Pipeline Oversight
              </h3>
              <span className="text-xs text-slate-500">{applications.length} Total Service Requests</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase">
                    <th className="pb-2">ID</th>
                    <th className="pb-2">Client</th>
                    <th className="pb-2">Service</th>
                    <th className="pb-2">Assigned CA</th>
                    <th className="pb-2">Stage</th>
                    <th className="pb-2">SLA Status</th>
                    <th className="pb-2 text-right">Fee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 font-mono font-bold text-blue-700">{app.id}</td>
                      <td className="py-3 font-semibold text-slate-900">
                        <button
                          onClick={() => setSelectedClientFor360({ name: app.customerName, email: app.customerEmail, phone: app.customerPhone })}
                          className="hover:text-blue-600 hover:underline"
                        >
                          {app.customerName}
                        </button>
                      </td>
                      <td className="py-3 text-slate-700">{app.serviceName}</td>
                      <td className="py-3 text-slate-600">{app.assignedEmployeeName}</td>
                      <td className="py-3">
                        <span className="px-2 py-0.5 font-bold rounded-md bg-blue-50 text-blue-700">
                          {app.currentStageName} ({app.stageProgressPercent}%)
                        </span>
                      </td>
                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 font-bold rounded-md ${
                            app.slaStatus === 'OVERDUE'
                              ? 'bg-rose-100 text-rose-700'
                              : app.slaStatus === 'AT_RISK'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {app.slaStatus}
                        </span>
                      </td>
                      <td className="py-3 text-right font-bold text-slate-900">₹{app.feeAmount.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Executive Task Delegation & Department Performance */}
        <div className="space-y-6">
          {/* Universal Task Delegation Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                CEO Task Assignment
              </h3>
              <button
                onClick={() => {
                  setSelectedTaskForEdit(null);
                  setIsTaskModalOpen(true);
                }}
                className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-semibold flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
            </div>

            <div className="space-y-3">
              {tasks.slice(0, 5).map((t) => (
                <div
                  key={t.id}
                  onClick={() => {
                    setSelectedTaskForEdit(t);
                    setIsTaskModalOpen(true);
                  }}
                  className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-100 rounded-xl cursor-pointer transition-all"
                >
                  <div className="flex items-start justify-between">
                    <span className="text-xs font-bold text-slate-900 line-clamp-1">{t.title}</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase shrink-0 ml-2 ${
                        t.priority === 'CRITICAL'
                          ? 'bg-rose-100 text-rose-700'
                          : t.priority === 'HIGH'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {t.priority}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                    <span>To: <strong>{t.assignedTo}</strong></span>
                    <span>Due: <strong>{t.dueDate}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Department Workload Summary */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
              Department Workload & Health
            </h3>
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900 block">Tax Operations (OPS)</span>
                  <span className="text-slate-500">CA Amit Verma • 24 Applications Active</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">96% SLA</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900 block">Growth & Marketing (MKTG)</span>
                  <span className="text-slate-500">Rhea Sharma • 3 Active Campaigns</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">3.07x ROAS</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900 block">Engineering & Tech (TECH)</span>
                  <span className="text-slate-500">Aakash Verma • WebP & OS Core</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 font-bold">100% UPTIME</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Decision Modal if opened */}
      {selectedApproval && (
        <ApprovalModal approval={selectedApproval} onClose={() => setSelectedApproval(null)} />
      )}
    </div>
  );
}
