import React, { useState } from 'react';
import { useOS } from '../../context/OSContext';
import {
  Building2,
  Search,
  Plus,
  Bell,
  Activity,
  Bot,
  User,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  Briefcase,
  Layers,
  FileText,
  DollarSign,
  Megaphone,
  Terminal,
  Store,
  ShieldCheck,
  Sliders,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

// Workspaces
import CEOWorkspace from '../../workspaces/CEOWorkspace';
import CTOWorkspace from '../../workspaces/CTOWorkspace';
import MarketingWorkspace from '../../workspaces/MarketingWorkspace';
import OperationsWorkspace from '../../workspaces/OperationsWorkspace';
import KioskWorkspace from '../../workspaces/KioskWorkspace';
import ClientWorkspace from '../../workspaces/ClientWorkspace';
import SystemAdminWorkspace from '../../workspaces/SystemAdminWorkspace';

// Shared Dialogs
import GlobalSearchModal from '../shared/GlobalSearchModal';
import UniversalTaskModal from '../shared/UniversalTaskModal';
import ActivityStreamFlyout from '../shared/ActivityStreamFlyout';
import Client360Modal from '../shared/Client360Modal';
import FinBotCopilotDock from '../shared/FinBotCopilotDock';

export default function OSShell({ onExitToWebsite }) {
  const {
    organization,
    activeRole,
    setActiveRole,
    availableRoles,
    currentUser,
    notifications,
    setIsSearchOpen,
    setIsTaskModalOpen,
    setIsActivityOpen,
    isFinBotOpen,
    setIsFinBotOpen,
    handleSignOut,
    sessionUser,
  } = useOS();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);

  const handleLogout = async () => {
    if (handleSignOut) {
      await handleSignOut();
    }
    if (onExitToWebsite) {
      onExitToWebsite();
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const renderActiveWorkspace = () => {
    switch (activeRole) {
      case 'CEO': return <CEOWorkspace />;
      case 'CTO': return <CTOWorkspace />;
      case 'MARKETING': return <MarketingWorkspace />;
      case 'OPERATIONS': return <OperationsWorkspace />;
      case 'KIOSK': return <KioskWorkspace />;
      case 'CLIENT': return <ClientWorkspace />;
      case 'SYSTEM_ADMIN': return <SystemAdminWorkspace />;
      default: return <CEOWorkspace />;
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'CEO': return 'bg-blue-600 text-white';
      case 'CTO': return 'bg-indigo-600 text-white';
      case 'MARKETING': return 'bg-purple-600 text-white';
      case 'OPERATIONS': return 'bg-sky-600 text-white';
      case 'KIOSK': return 'bg-emerald-600 text-white';
      case 'CLIENT': return 'bg-slate-800 text-white';
      case 'SYSTEM_ADMIN': return 'bg-rose-700 text-white';
      default: return 'bg-blue-600 text-white';
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* ─── 1. Top Unified Command Bar ─── */}
      <header className="sticky top-0 z-40 bg-slate-900 text-white border-b border-slate-800 shadow-md">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand & Organization */}
          <div className="flex items-center space-x-3 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-extrabold text-white text-base shadow-md">
              VF
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-sm tracking-tight text-white">VFinFit OS</span>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-blue-500/20 text-blue-300 border border-blue-400/30 uppercase">
                  Single Platform
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate hidden sm:block">
                {organization.name}
              </p>
            </div>
          </div>

          {/* Center: Global Search Trigger */}
          <div className="flex-1 max-w-md hidden md:block">
            <button
              onClick={() => setIsSearchOpen(true)}
              className="w-full flex items-center justify-between px-3.5 py-2 bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-xl text-xs text-slate-400 transition-all group"
            >
              <div className="flex items-center space-x-2">
                <Search className="w-4 h-4 text-slate-400 group-hover:text-blue-400" />
                <span>Search clients, applications, tasks, campaigns...</span>
              </div>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-slate-900 text-slate-400 border border-slate-700 rounded shadow-sm">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right Action Icons & Role Switcher */}
          <div className="flex items-center space-x-3">
            {/* Quick Task Creation */}
            <button
              onClick={() => setIsTaskModalOpen(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-sm shadow-blue-600/30 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Task</span>
            </button>

            {/* Activity Stream Drawer Button */}
            <button
              onClick={() => setIsActivityOpen(true)}
              className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors relative"
              title="Company Activity Stream"
            >
              <Activity className="w-4 h-4" />
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsNotifOpen((prev) => !prev)}
                className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors relative"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-slate-900 animate-pulse"></span>
                )}
              </button>

              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 text-slate-900 animate-fadeIn">
                  <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Notifications ({unreadCount})</span>
                    <span className="text-[10px] text-blue-600 font-semibold cursor-pointer">Mark all read</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
                    {notifications.map((n) => (
                      <div key={n.id} className="p-3 hover:bg-slate-50 transition-colors">
                        <span className="font-bold text-slate-900 block">{n.title}</span>
                        <p className="text-slate-600 mt-0.5">{n.message}</p>
                        <span className="text-[10px] text-slate-400 mt-1 block">{n.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* FinBot AI Copilot Trigger */}
            <button
              onClick={() => setIsFinBotOpen((prev) => !prev)}
              className={`p-2 rounded-xl transition-all flex items-center space-x-1 text-xs font-bold ${
                isFinBotOpen
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                  : 'bg-slate-800 text-blue-300 hover:bg-slate-700'
              }`}
            >
              <Bot className="w-4 h-4" />
              <span className="hidden sm:inline">FinBot</span>
            </button>

            {/* Role Switcher Menu */}
            <div className="relative">
              <button
                onClick={() => setIsRoleMenuOpen((prev) => !prev)}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-bold shadow-sm transition-all ${getRoleBadgeColor(activeRole)}`}
              >
                <span>Role: {activeRole}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {isRoleMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 text-slate-900 animate-fadeIn">
                  <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                    Switch Workspace Role
                  </div>
                  {availableRoles.map((r) => (
                    <button
                      key={r.code}
                      onClick={() => {
                        setActiveRole(r.code);
                        setIsRoleMenuOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs font-medium flex items-center justify-between hover:bg-slate-50 transition-colors ${
                        activeRole === r.code ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700'
                      }`}
                    >
                      <span>{r.name} ({r.code})</span>
                      {activeRole === r.code && <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>}
                    </button>
                  ))}
                  <div className="pt-1 mt-1 border-t border-slate-100 space-y-0.5">
                    {onExitToWebsite && (
                      <button
                        onClick={onExitToWebsite}
                        className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg flex items-center space-x-1.5 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Exit to Public Website</span>
                      </button>
                    )}
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-3.5 py-2 text-xs font-semibold text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg flex items-center space-x-1.5 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out &amp; Clear Session</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ─── 2. Main Workspace Viewport ─── */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-4 sm:p-6 lg:p-8">
        {renderActiveWorkspace()}
      </main>

      {/* ─── 3. Shared Global Modals ─── */}
      <GlobalSearchModal />
      <UniversalTaskModal />
      <ActivityStreamFlyout />
      <Client360Modal />
      <FinBotCopilotDock />
    </div>
  );
}
