import React, { useState } from 'react';
import { useOS } from '../../context/OSContext';
import { X, User, Phone, Mail, FileText, CheckCircle2, ShieldCheck, DollarSign, Calendar, MessageSquare, Plus, ExternalLink } from 'lucide-react';

export default function Client360Modal() {
  const {
    selectedClientFor360,
    setSelectedClientFor360,
    applications,
    invoices,
    setIsTaskModalOpen,
    setSelectedTaskForEdit,
  } = useOS();

  const [activeTab, setActiveTab] = useState('applications'); // 'applications', 'documents', 'finance'

  if (!selectedClientFor360) return null;
  const client = selectedClientFor360;

  // Filter linked objects
  const clientApps = applications.filter((a) => a.customerId === client.id || a.customerEmail === client.email);
  const clientInvoices = invoices.filter((i) => i.customerId === client.id || i.customerName === client.name);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header Profile Bar */}
        <div className="p-6 bg-gradient-to-r from-slate-900 to-blue-950 text-white flex items-start justify-between">
          <div className="flex items-start space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-300 font-bold text-xl shadow-inner">
              {client.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center space-x-2.5">
                <h2 className="text-xl font-bold text-white">{client.name}</h2>
                <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {client.status || 'VERIFIED'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">{client.entityType || 'Individual / Taxpayer'}</p>
              <div className="flex flex-wrap gap-4 mt-3 text-xs text-slate-300">
                <span className="flex items-center"><Mail className="w-3.5 h-3.5 mr-1 text-blue-400" /> {client.email}</span>
                <span className="flex items-center"><Phone className="w-3.5 h-3.5 mr-1 text-blue-400" /> {client.phone}</span>
                <span className="flex items-center"><ShieldCheck className="w-3.5 h-3.5 mr-1 text-blue-400" /> PAN: {client.panNumber || 'N/A'}</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => setSelectedClientFor360(null)}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lead Attribution & Stats Strip */}
        <div className="grid grid-cols-4 gap-px bg-slate-200 border-b border-slate-200 text-xs">
          <div className="p-3 bg-slate-50 text-center">
            <span className="text-slate-500 block">Referral Attribution</span>
            <span className="font-semibold text-slate-800">{client.referralSource || 'Direct Organic'}</span>
          </div>
          <div className="p-3 bg-slate-50 text-center">
            <span className="text-slate-500 block">Total Lifetime Billing</span>
            <span className="font-bold text-slate-900">₹{(client.totalSpent || 0).toLocaleString()}</span>
          </div>
          <div className="p-3 bg-slate-50 text-center">
            <span className="text-slate-500 block">Escrow Vault Balance</span>
            <span className="font-bold text-blue-600">₹{(client.vaultBalance || 0).toLocaleString()}</span>
          </div>
          <div className="p-3 bg-slate-50 text-center">
            <span className="text-slate-500 block">Active Applications</span>
            <span className="font-bold text-emerald-600">{clientApps.length}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-6 py-3 bg-white border-b border-slate-100 flex items-center justify-between">
          <div className="flex space-x-2">
            <button
              onClick={() => setActiveTab('applications')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'applications' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Applications ({clientApps.length})
            </button>
            <button
              onClick={() => setActiveTab('finance')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'finance' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Invoices & Payments ({clientInvoices.length})
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <a
              href={`https://wa.me/${client.phone.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-lg text-xs font-semibold"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp Message</span>
            </a>
            <button
              onClick={() => {
                setSelectedTaskForEdit(null);
                setIsTaskModalOpen(true);
              }}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-lg text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Assign Task</span>
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'applications' && (
            <div className="space-y-3">
              {clientApps.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">No applications filed yet for this client.</div>
              ) : (
                clientApps.map((app) => (
                  <div key={app.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xs font-bold text-blue-700">{app.id}</span>
                        <span className="text-sm font-bold text-slate-900">{app.serviceName}</span>
                      </div>
                      <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-blue-100 text-blue-800">
                        {app.status} ({app.stageProgressPercent}%)
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Stage: <strong>{app.currentStageName}</strong></span>
                      <span>Assigned CA: <strong>{app.assignedEmployeeName}</strong></span>
                      <span>SLA Status: <strong className={app.slaStatus === 'OVERDUE' ? 'text-rose-600' : 'text-emerald-600'}>{app.slaStatus}</strong></span>
                    </div>

                    {/* Documents List */}
                    <div className="pt-2 border-t border-slate-200/60">
                      <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                        Uploaded Documents ({app.documents?.length || 0})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {(app.documents || []).map((doc) => (
                          <div key={doc.id} className="flex items-center space-x-1.5 px-2.5 py-1 bg-white border border-slate-200 rounded-md text-xs">
                            <FileText className="w-3.5 h-3.5 text-blue-600" />
                            <span className="font-medium text-slate-800">{doc.name}</span>
                            <span className="text-[10px] text-emerald-600 font-bold">({doc.status})</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'finance' && (
            <div className="space-y-3">
              {clientInvoices.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">No invoices generated yet for this client.</div>
              ) : (
                clientInvoices.map((inv) => (
                  <div key={inv.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xs font-bold text-slate-900">{inv.invoiceNumber}</span>
                        <span className="text-xs font-medium text-slate-600">{inv.serviceName}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">Issued: {inv.issueDate} • Payment Method: {inv.paymentMethod}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-bold text-slate-900 block">₹{inv.totalAmount.toLocaleString()}</span>
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-700 uppercase">
                        {inv.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
