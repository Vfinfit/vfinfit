import React, { useState, useEffect } from 'react';
import { useOS } from '../context/OSContext';
import { authService } from '../../services/supabaseAuth';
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
  Eye,
  UserCheck,
  UserX,
  KeyRound,
  RotateCcw,
  Search,
  Filter,
  X,
  AlertTriangle,
  ExternalLink
} from 'lucide-react';

export default function SystemAdminWorkspace() {
  const {
    organization,
    roles,
    integrations,
    dispatchEvent,
  } = useOS();

  const [activeTab, setActiveTab] = useState('users'); // 'users', 'permissions', 'integrations', 'audit'

  // Live Admin User Management State
  const [adminUsers, setAdminUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userError, setUserError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Modals & Action States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'CUSTOMER',
    phone: '',
    kioskName: ''
  });
  const [creatingUser, setCreatingUser] = useState(false);
  const [resetModalUser, setResetModalUser] = useState(null);
  const [newPasswordValue, setNewPasswordValue] = useState('');
  const [resettingPassword, setResettingPassword] = useState(false);
  const [actionNotice, setActionNotice] = useState({ type: '', message: '' });

  // Live Audit Logs State
  const [liveAuditLogs, setLiveAuditLogs] = useState([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  // Fetch users on mount or tab change
  const fetchUsers = async () => {
    setLoadingUsers(true);
    setUserError('');
    try {
      const headers = await authService.getAuthHeaders();
      const res = await fetch('/api/admin/users', { headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load users.');
      setAdminUsers(data.users || []);
    } catch (err) {
      setUserError(err.message);
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchAuditLogs = async () => {
    setLoadingAudit(true);
    try {
      const headers = await authService.getAuthHeaders();
      const res = await fetch('/api/admin/audit-logs', { headers });
      const data = await res.json();
      if (res.ok && Array.isArray(data.auditLogs)) {
        setLiveAuditLogs(data.auditLogs);
      }
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoadingAudit(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    } else if (activeTab === 'audit') {
      fetchAuditLogs();
    }
  }, [activeTab]);

  const showNotice = (type, message) => {
    setActionNotice({ type, message });
    setTimeout(() => setActionNotice({ type: '', message: '' }), 5000);
  };

  // Impersonate User ("View as User")
  const handleImpersonate = async (user) => {
    try {
      const confirmed = window.confirm(
        `Start Impersonation Session as ${user.name || user.email} (${user.role})?\n\nYou will be navigated to their workspace with full audit logging active.`
      );
      if (!confirmed) return;

      const res = await authService.startImpersonation(user.id);
      if (!res.success) {
        showNotice('error', res.error || 'Could not start impersonation.');
        return;
      }

      // Route to target workspace
      const target = user.role === 'CUSTOMER' ? '/client' : user.role === 'AGENT' ? '/kiosk' : '/admin';
      window.location.href = target;
    } catch (err) {
      showNotice('error', err.message);
    }
  };

  // Toggle Account Enable / Disable
  const handleToggleStatus = async (user) => {
    const isDisable = user.status !== 'DISABLED';
    const endpoint = isDisable ? 'disable' : 'enable';
    try {
      const headers = await authService.getAuthHeaders();
      const res = await fetch(`/api/admin/users/${user.id}/${endpoint}`, {
        method: 'POST',
        headers
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to ${endpoint} user.`);
      showNotice('success', `User ${user.email} has been ${isDisable ? 'disabled' : 'enabled'}.`);
      await fetchUsers();
    } catch (err) {
      showNotice('error', err.message);
    }
  };

  // Reset User Password
  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!resetModalUser || !newPasswordValue) return;
    setResettingPassword(true);
    try {
      const headers = await authService.getAuthHeaders();
      const res = await fetch(`/api/admin/users/${resetModalUser.id}/reset-password`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ newPassword: newPasswordValue })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset password.');
      showNotice('success', `Password successfully reset for ${resetModalUser.email}.`);
      setResetModalUser(null);
      setNewPasswordValue('');
    } catch (err) {
      showNotice('error', err.message);
    } finally {
      setResettingPassword(false);
    }
  };

  // Revoke All Sessions
  const handleRevokeSessions = async (user) => {
    try {
      const confirmed = window.confirm(`Revoke all active sessions for ${user.email}? They will be logged out everywhere immediately.`);
      if (!confirmed) return;

      const headers = await authService.getAuthHeaders();
      const res = await fetch(`/api/admin/users/${user.id}/revoke-sessions`, {
        method: 'POST',
        headers
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to revoke sessions.');
      showNotice('success', `All active sessions revoked for ${user.email}.`);
    } catch (err) {
      showNotice('error', err.message);
    }
  };

  // Create User
  const handleCreateUserSubmit = async (e) => {
    e.preventDefault();
    setCreatingUser(true);
    try {
      const headers = await authService.getAuthHeaders();
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers,
        body: JSON.stringify(newUser)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create user account.');
      showNotice('success', `Account created successfully for ${newUser.email} as ${newUser.role}.`);
      setIsCreateModalOpen(false);
      setNewUser({ name: '', email: '', password: '', role: 'CUSTOMER', phone: '', kioskName: '' });
      await fetchUsers();
    } catch (err) {
      showNotice('error', err.message);
    } finally {
      setCreatingUser(false);
    }
  };

  // Filter users
  const filteredUsers = adminUsers.filter((u) => {
    const matchesSearch =
      !searchTerm ||
      (u.name && u.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (u.email && u.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (u.id && u.id.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* ─── Top Admin Header ─── */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 rounded-2xl p-6 text-white shadow-xl border border-slate-700">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5 mb-1.5">
              <span className="px-2.5 py-0.5 text-[10px] font-bold tracking-widest uppercase bg-rose-500/20 text-rose-300 border border-rose-400/30 rounded-full">
                System Administration &amp; Security Hub
              </span>
              <span className="text-xs text-slate-400">• Strict 3-Way Role Segregation &amp; Impersonation</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Platform Governance &amp; Access Control
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Manage client, kiosk, and staff user provisioning, session revocations, password updates, and secure administrator impersonation with non-repudiable audit trails.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <span className="px-3 py-1.5 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold rounded-xl flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Production RBAC Active</span>
            </span>
          </div>
        </div>
      </div>

      {/* ─── Global Action Notification ─── */}
      {actionNotice.message && (
        <div
          className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between shadow-md transition-all ${
            actionNotice.type === 'error'
              ? 'bg-rose-50 border border-rose-200 text-rose-800'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="flex items-center space-x-2">
            {actionNotice.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{actionNotice.message}</span>
          </div>
          <button onClick={() => setActionNotice({ type: '', message: '' })} className="text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ─── Navigation Tabs ─── */}
      <div className="flex border-b border-slate-200 space-x-6 text-sm font-bold">
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 border-b-2 transition-all flex items-center space-x-2 ${
            activeTab === 'users' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Accounts &amp; Live Directory ({adminUsers.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('permissions')}
          className={`pb-3 border-b-2 transition-all flex items-center space-x-2 ${
            activeTab === 'permissions' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Role × Permission Matrix</span>
        </button>
        <button
          onClick={() => setActiveTab('integrations')}
          className={`pb-3 border-b-2 transition-all flex items-center space-x-2 ${
            activeTab === 'integrations' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Integration Connectors ({integrations.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`pb-3 border-b-2 transition-all flex items-center space-x-2 ${
            activeTab === 'audit' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Security Audit Trail ({liveAuditLogs.length})</span>
        </button>
      </div>

      {/* ─── Tab 1: Live User Accounts & Impersonation ─── */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm space-y-4">
          {/* Header Controls */}
          <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-1 items-center space-x-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search by name, email, or user ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
                />
              </div>

              {/* Role Filter Selector */}
              <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                {['ALL', 'ADMIN', 'AGENT', 'CUSTOMER'].map((r) => (
                  <button
                    key={r}
                    onClick={() => setRoleFilter(r)}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      roleFilter === r
                        ? 'bg-white text-blue-700 shadow-xs font-extrabold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {r === 'AGENT' ? 'KIOSK' : r === 'CUSTOMER' ? 'CLIENT' : r}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={fetchUsers}
                disabled={loadingUsers}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5"
                title="Refresh user list"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>

              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 transition-all flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Create User</span>
              </button>
            </div>
          </div>

          {userError && (
            <div className="mx-6 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700">
              {userError}
            </div>
          )}

          {/* User Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase bg-slate-50/50">
                  <th className="px-6 py-3">User &amp; Email</th>
                  <th className="py-3">Role</th>
                  <th className="py-3">Associated Account</th>
                  <th className="py-3">Status</th>
                  <th className="py-3">Created</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingUsers && !adminUsers.length ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-slate-400 font-medium">
                      Loading authoritative users from Supabase...
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-slate-400 font-medium">
                      No users match your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const roleColor =
                      u.role === 'ADMIN'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : u.role === 'AGENT'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200';

                    const isSelf = u.email === 'admin@finfit.in';
                    const isDisabled = u.status === 'DISABLED';

                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-3.5">
                          <div>
                            <span className="font-bold text-slate-900 block text-sm">
                              {u.name || 'Unnamed User'}
                            </span>
                            <span className="text-slate-500 font-mono text-[11px] block">
                              {u.email}
                            </span>
                            <span className="text-slate-400 font-mono text-[9px] block">
                              ID: {u.id}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5">
                          <span
                            className={`px-2.5 py-1 font-bold rounded-lg border text-[10px] uppercase tracking-wider ${roleColor}`}
                          >
                            {u.role === 'AGENT' ? 'KIOSK / AGENT' : u.role === 'CUSTOMER' ? 'CLIENT' : u.role}
                          </span>
                        </td>

                        <td className="py-3.5 text-slate-600 font-mono text-[11px]">
                          {u.kiosks && u.kiosks.length > 0 ? (
                            <span className="font-semibold text-emerald-700">
                              Kiosk: {u.kiosks[0].name || u.kiosks[0].code}
                            </span>
                          ) : u.customers && u.customers.length > 0 ? (
                            <span className="text-slate-600">
                              Client: {u.customers[0].name || u.customers[0].phone || 'Customer Profile'}
                            </span>
                          ) : (
                            <span className="text-slate-400">Headquarters / Staff</span>
                          )}
                        </td>

                        <td className="py-3.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isDisabled
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {isDisabled ? 'DISABLED' : 'ACTIVE'}
                          </span>
                        </td>

                        <td className="py-3.5 text-slate-500 font-mono text-[11px]">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN') : '—'}
                        </td>

                        <td className="px-6 py-3.5 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            {/* Impersonation Button */}
                            {!isSelf && (
                              <button
                                onClick={() => handleImpersonate(u)}
                                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300/60 rounded-lg font-bold text-[11px] flex items-center space-x-1 transition-all"
                                title="Log in as this user and inspect their workspace"
                              >
                                <Eye className="w-3.5 h-3.5 text-amber-700" />
                                <span>View as User</span>
                              </button>
                            )}

                            {/* Reset Password Button */}
                            <button
                              onClick={() => {
                                setResetModalUser(u);
                                setNewPasswordValue('');
                              }}
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                              title="Set New Password"
                            >
                              <KeyRound className="w-4 h-4" />
                            </button>

                            {/* Revoke Sessions Button */}
                            {!isSelf && (
                              <button
                                onClick={() => handleRevokeSessions(u)}
                                className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                                title="Revoke all active sessions"
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                            )}

                            {/* Enable/Disable Toggle */}
                            {!isSelf && (
                              <button
                                onClick={() => handleToggleStatus(u)}
                                className={`p-1.5 rounded-lg transition-all ${
                                  isDisabled
                                    ? 'text-emerald-600 hover:bg-emerald-50'
                                    : 'text-rose-600 hover:bg-rose-50'
                                }`}
                                title={isDisabled ? 'Enable user account' : 'Disable user account'}
                              >
                                {isDisabled ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Tab 2: Role Permission Matrix ─── */}
      {activeTab === 'permissions' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Authoritative Role Segregation &amp; RBAC Matrix
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Every request is authenticated server-side against Supabase tables and JWT claims.
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono bg-slate-100 px-3 py-1 rounded-lg">
              Enforced at API &amp; DB Layer
            </span>
          </div>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase">
                  <th className="py-2.5">Domain / Capability</th>
                  <th className="py-2.5 text-center">ADMIN / OS</th>
                  <th className="py-2.5 text-center">KIOSK / AGENT</th>
                  <th className="py-2.5 text-center">CLIENT PORTAL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  { domain: 'Company OS Workspace (/admin)', admin: 'Full Access', kiosk: '403 Forbidden', client: '403 Forbidden' },
                  { domain: 'Kiosk / Employee Workspace (/kiosk)', admin: 'Full / Impersonate', kiosk: 'Assigned Kiosk Only', client: '403 Forbidden' },
                  { domain: 'Client Portal (/client)', admin: 'Full / Impersonate', kiosk: 'Read Walk-ins', client: 'Own Profile & Requests' },
                  { domain: 'Admin APIs (/api/admin/*)', admin: 'Full Authoritative', kiosk: '403 Forbidden', client: '403 Forbidden' },
                  { domain: 'Kiosk APIs (/api/kiosk/*)', admin: 'Full Access', kiosk: 'Scoped to Kiosk ID', client: '403 Forbidden' },
                  { domain: 'Client APIs (/api/portal/*)', admin: 'Full / Impersonate', kiosk: '403 Forbidden', client: 'Strict IDOR Verified' },
                  { domain: 'User Account Provisioning & Roles', admin: 'Create & Modify', kiosk: 'Register Walk-in', client: 'Self Register' },
                  { domain: 'Admin Impersonation Mode', admin: 'Full Audit Trail', kiosk: 'None', client: 'None' },
                ].map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3 font-semibold text-slate-900">{row.domain}</td>
                    <td className="py-3 text-center font-bold text-blue-700 bg-blue-50/30">{row.admin}</td>
                    <td className="py-3 text-center font-bold text-emerald-700 bg-emerald-50/30">{row.kiosk}</td>
                    <td className="py-3 text-center font-bold text-slate-700">{row.client}</td>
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
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm space-y-4">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Live Security &amp; Impersonation Audit Ledger
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tracks logins, role modifications, session revocations, and impersonations in real time.
              </p>
            </div>
            <button
              onClick={fetchAuditLogs}
              disabled={loadingAudit}
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAudit ? 'animate-spin' : ''}`} />
              <span>Refresh Ledger</span>
            </button>
          </div>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase bg-slate-50/50">
                  <th className="px-6 py-3">Timestamp</th>
                  <th className="py-3">Actor &amp; Role</th>
                  <th className="py-3">Action</th>
                  <th className="py-3">Target Entity</th>
                  <th className="py-3">IP Address</th>
                  <th className="px-6 py-3">Audit Payload</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {loadingAudit && !liveAuditLogs.length ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-slate-400 font-sans">
                      Loading audit records...
                    </td>
                  </tr>
                ) : liveAuditLogs.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-slate-400 font-sans">
                      No audit events logged yet.
                    </td>
                  </tr>
                ) : (
                  liveAuditLogs.map((aud) => (
                    <tr key={aud.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3 text-slate-500 whitespace-nowrap">
                        {aud.createdAt ? new Date(aud.createdAt).toLocaleString('en-IN') : '—'}
                      </td>
                      <td className="py-3 font-bold text-blue-700">
                        {aud.user?.email || aud.userId || 'SYSTEM'}
                      </td>
                      <td className="py-3 font-bold text-slate-900">
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px]">
                          {aud.action}
                        </span>
                      </td>
                      <td className="py-3 text-slate-700">
                        {aud.entityType} #{aud.entityId ? aud.entityId.slice(0, 8) : ''}
                      </td>
                      <td className="py-3 text-slate-500">{aud.ipAddress || '127.0.0.1'}</td>
                      <td className="px-6 py-3 text-slate-600 font-sans text-[11px] max-w-xs truncate">
                        {typeof aud.details === 'object' ? JSON.stringify(aud.details) : String(aud.details || '')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Modal: Create New User ─── */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-slate-900">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold tracking-tight">Provision New User Account</h3>
                <span className="text-[11px] text-slate-300">Creates user in Supabase Auth &amp; DB tables</span>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUserSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  placeholder="e.g. John Doe"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  placeholder="e.g. user@finfit.in"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Initial Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  placeholder="Min 8 characters"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Assigned Role</label>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white font-bold"
                >
                  <option value="CUSTOMER">CLIENT (Client Portal Access Only)</option>
                  <option value="AGENT">KIOSK / EMPLOYEE (Kiosk Workspace Only)</option>
                  <option value="ADMIN">ADMIN (Full Company OS &amp; Governance)</option>
                </select>
              </div>

              {newUser.role === 'AGENT' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kiosk Branch Name</label>
                  <input
                    type="text"
                    value={newUser.kioskName}
                    onChange={(e) => setNewUser({ ...newUser, kioskName: e.target.value })}
                    placeholder="e.g. Patna Maurya Lok Kiosk"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
              )}

              {newUser.role === 'CUSTOMER' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mobile Phone (Optional)</label>
                  <input
                    type="tel"
                    value={newUser.phone}
                    onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white font-mono"
                  />
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingUser}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow transition-all disabled:opacity-75"
                >
                  {creatingUser ? 'Creating Account...' : 'Confirm Provisioning'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Modal: Reset Password ─── */}
      {resetModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-slate-900">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold tracking-tight">Direct Password Override</h3>
                <span className="text-[11px] text-slate-300">{resetModalUser.email}</span>
              </div>
              <button
                onClick={() => setResetModalUser(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleResetPasswordSubmit} className="p-6 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                As an administrator, you can directly set a new password for this account. This update takes effect immediately across all devices.
              </p>

              <div>
                <label className="block font-bold text-slate-700 mb-1">New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPasswordValue}
                  onChange={(e) => setNewPasswordValue(e.target.value)}
                  placeholder="Min 8 characters"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white font-mono"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setResetModalUser(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resettingPassword}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow transition-all disabled:opacity-75"
                >
                  {resettingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
