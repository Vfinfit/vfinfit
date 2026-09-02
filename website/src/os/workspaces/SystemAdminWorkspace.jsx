import React, { useState } from 'react';
import { useOS } from '../context/OSContext';
import {
  ShieldAlert,
  Users,
  Key,
  Database,
  RefreshCw,
  Sliders,
  FileCheck,
  CheckCircle2,
  Lock,
  Plus,
} from 'lucide-react';

export default function SystemAdminWorkspace() {
  const {
    organization,
    users,
    roles,
    integrations,
    auditLogs,
    dispatchEvent,
  } = useOS();

  const [activeTab, setActiveTab] = useState('users'); // 'users', 'permissions', 'integrations', 'audit'

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* ─── Top Admin Header ─── */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 rounded-2xl p-6 text-white shadow-xl border border-slate-700">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5 mb-1.5">
              <span className="px-2.5 py-0.5 text-[10px] font-bold tracking-widest uppercase bg-rose-500/20 text-rose-300 border border-rose-400/30 rounded-full">
                System Administration & Security Hub
              </span>
              <span className="text-xs text-slate-400">• Security Posture: Strict Server-Side RBAC</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Platform Governance & System Settings
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Manage multi-role user provisioning, granular access permissions, third-party connectors, and compliance audit ledgers.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <span className="px-3 py-1.5 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold rounded-xl flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Database RLS Enforced</span>
            </span>
          </div>
        </div>
      </div>

      {/* ─── Navigation Tabs ─── */}
      <div className="flex border-b border-slate-200 space-x-6 text-sm font-bold">
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 border-b-2 transition-all ${
            activeTab === 'users' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          User Accounts & Multi-Roles ({users.length})
        </button>
        <button
          onClick={() => setActiveTab('permissions')}
          className={`pb-3 border-b-2 transition-all ${
            activeTab === 'permissions' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Role × Permission Matrix
        </button>
        <button
          onClick={() => setActiveTab('integrations')}
          className={`pb-3 border-b-2 transition-all ${
            activeTab === 'integrations' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Integration Connectors ({integrations.length})
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`pb-3 border-b-2 transition-all ${
            activeTab === 'audit' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Security Audit Trail ({auditLogs.length})
        </button>
      </div>

      {/* ─── Tab 1: User Accounts & Multi-Roles ─── */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Staff Directory & Role Bindings
            </h3>
            <span className="text-xs text-slate-500">{users.length} Active Profiles</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase">
                  <th className="px-6 py-3">User</th>
                  <th className="py-3">Department</th>
                  <th className="py-3">Assigned Roles</th>
                  <th className="py-3">Primary Role</th>
                  <th className="py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3.5 flex items-center space-x-3">
                      <img src={u.avatar} alt={u.name} className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                      <div>
                        <span className="font-bold text-slate-900 block">{u.name}</span>
                        <span className="text-slate-500 text-[11px]">{u.email}</span>
                      </div>
                    </td>
                    <td className="py-3.5 text-slate-700 font-semibold">{u.department}</td>
                    <td className="py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {u.roles.map((r) => (
                          <span key={r} className="px-2 py-0.5 font-bold rounded-md bg-blue-50 text-blue-700 text-[10px]">
                            {r}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 font-bold text-slate-900">{u.primaryRole}</td>
                    <td className="py-3.5">
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                        {u.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button className="text-blue-600 hover:underline font-bold">Edit Roles</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Tab 2: Role Permission Matrix ─── */}
      {activeTab === 'permissions' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Role-Based Access Control (RBAC) Governance Matrix
            </h3>
            <span className="text-xs text-slate-500 font-mono">Enforced at API & DB Layer</span>
          </div>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase">
                  <th className="py-2.5">Domain / Capability</th>
                  <th className="py-2.5 text-center">CEO</th>
                  <th className="py-2.5 text-center">CTO</th>
                  <th className="py-2.5 text-center">MARKETING</th>
                  <th className="py-2.5 text-center">OPERATIONS</th>
                  <th className="py-2.5 text-center">KIOSK</th>
                  <th className="py-2.5 text-center">CLIENT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  { domain: 'Executive Financials & Revenue', ceo: 'Full', cto: 'Tech Only', mktg: 'Spend', ops: 'Billing', kiosk: 'Commission', client: 'Own' },
                  { domain: 'Universal Task Creation & Assignment', ceo: 'All', cto: 'Tech & Team', mktg: 'Mktg & Ops', ops: 'Ops & Kiosk', kiosk: 'Self', client: 'None' },
                  { domain: 'Executive Sign-offs / Approvals', ceo: 'Full', cto: 'Releases', mktg: 'None', ops: 'Escalations', kiosk: 'None', client: 'None' },
                  { domain: 'Service Applications Pipeline', ceo: 'View All', cto: 'Read-only', mktg: 'Funnel', ops: 'Full Processing', kiosk: 'Own Kiosk', client: 'Own Apps' },
                  { domain: 'Document Vault Downloads', ceo: 'All', cto: 'All', mktg: 'Assets', ops: 'Deliver', kiosk: 'Intake Only', client: 'Own Vault' },
                  { domain: 'Projects, Bugs & GitHub Code', ceo: 'Milestones', cto: 'Full Control', mktg: 'None', ops: 'None', kiosk: 'None', client: 'None' },
                  { domain: 'Google Analytics & GSC Sync', ceo: 'Summary', cto: 'Perf', mktg: 'Full Control', ops: 'None', kiosk: 'None', client: 'None' },
                ].map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3 font-semibold text-slate-900">{row.domain}</td>
                    <td className="py-3 text-center font-bold text-blue-700">{row.ceo}</td>
                    <td className="py-3 text-center text-slate-700">{row.cto}</td>
                    <td className="py-3 text-center text-purple-700">{row.mktg}</td>
                    <td className="py-3 text-center text-emerald-700">{row.ops}</td>
                    <td className="py-3 text-center text-amber-700">{row.kiosk}</td>
                    <td className="py-3 text-center text-slate-500">{row.client}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Tab 3: Integration Connectors ─── */}
      {activeTab === 'integrations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {integrations.map((intg) => (
            <div key={intg.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm">{intg.name}</span>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-800">
                  {intg.health}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono">Account Property: {intg.accountId}</p>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-400">Last Synced: {new Date(intg.lastSyncAt).toLocaleString()}</span>
                <button
                  onClick={() => dispatchEvent('integration.sync_triggered', { integrationId: intg.id })}
                  className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-semibold flex items-center space-x-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Sync Now</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ─── Tab 4: Security Audit Trail ─── */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Immutable Security Audit Ledger
            </h3>
            <span className="text-xs text-slate-500 font-mono">Append-Only • Non-Repudiable</span>
          </div>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase">
                  <th className="px-6 py-3">Timestamp</th>
                  <th className="py-3">Actor / Role</th>
                  <th className="py-3">Action</th>
                  <th className="py-3">Entity</th>
                  <th className="py-3">IP Address</th>
                  <th className="px-6 py-3">Audit Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {auditLogs.map((aud) => (
                  <tr key={aud.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 text-slate-500">{new Date(aud.timestamp).toLocaleTimeString()}</td>
                    <td className="py-3 font-bold text-blue-700">{aud.actor} ({aud.actorRole})</td>
                    <td className="py-3 font-bold text-slate-900">{aud.action}</td>
                    <td className="py-3 text-slate-700">{aud.entity} #{aud.entityId}</td>
                    <td className="py-3 text-slate-500">{aud.ip}</td>
                    <td className="px-6 py-3 text-slate-600 font-sans">{aud.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
