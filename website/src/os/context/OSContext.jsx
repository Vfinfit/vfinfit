import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { authService } from '../../services/supabaseAuth';
import {
  INITIAL_ORGANIZATION,
  ROLES,
  DEPARTMENTS,
  USERS,
  KIOSKS,
  SERVICES,
  CUSTOMERS,
  LEADS,
  APPLICATIONS,
  INVOICES,
  TASKS,
  PROJECTS,
  BUGS,
  APPROVALS,
  MARKETING_CAMPAIGNS,
  SEO_KEYWORDS,
  GOOGLE_REVIEWS,
  MARKETING_ALERTS,
  INTEGRATIONS,
  ACTIVITY_LOGS,
  AUDIT_LOGS,
  NOTIFICATIONS,
} from '../types/seedData';

const OSContext = createContext(null);

export function OSProvider({ children }) {
  // ─── 1. Identity & Active Role State ───
  const [organization, setOrganization] = useState(INITIAL_ORGANIZATION);
  const [users, setUsers] = useState(USERS);
  const [currentUserId, setCurrentUserId] = useState('usr_ceo_01');
  const [sessionUser, setSessionUser] = useState(() => {
    try {
      const stored = localStorage.getItem('finfit_auth_session');
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    return null;
  });

  // Read role from URL query param if present, or from session
  const [activeRole, setActiveRole] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const roleParam = (params.get('role') || '').toUpperCase();
      const stored = localStorage.getItem('finfit_auth_session');
      const session = stored ? JSON.parse(stored) : null;

      // Strict role boundary: If logged in as customer, only CLIENT role is permitted
      if (session?.role === 'CUSTOMER') {
        return 'CLIENT';
      }
      if (session?.role === 'AGENT' && roleParam !== 'CLIENT') {
        return 'KIOSK';
      }
      if (['CEO', 'CTO', 'MARKETING', 'OPERATIONS', 'KIOSK', 'CLIENT', 'SYSTEM_ADMIN'].includes(roleParam)) {
        return roleParam;
      }
    } catch (e) {}
    return 'CEO';
  });

  // ─── 2. Core Business Entities ───
  const [kiosks, setKiosks] = useState(KIOSKS);
  const [services, setServices] = useState(SERVICES);
  const [customers, setCustomers] = useState(CUSTOMERS);
  const [leads, setLeads] = useState(LEADS);
  const [applications, setApplications] = useState(APPLICATIONS);
  const [invoices, setInvoices] = useState(INVOICES);

  // ─── 3. Work, Projects & Approvals ───
  const [tasks, setTasks] = useState(TASKS);
  const [projects, setProjects] = useState(PROJECTS);
  const [bugs, setBugs] = useState(BUGS);
  const [approvals, setApprovals] = useState(APPROVALS);

  // ─── 4. Marketing & SEO Intelligence ───
  const [marketingCampaigns, setMarketingCampaigns] = useState(MARKETING_CAMPAIGNS);
  const [seoKeywords, setSeoKeywords] = useState(SEO_KEYWORDS);
  const [googleReviews, setGoogleReviews] = useState(GOOGLE_REVIEWS);
  const [marketingAlerts, setMarketingAlerts] = useState(MARKETING_ALERTS);

  // ─── 5. Integrations & System ───
  const [integrations, setIntegrations] = useState(INTEGRATIONS);
  const [notifications, setNotifications] = useState(NOTIFICATIONS);
  const [activityLogs, setActivityLogs] = useState(ACTIVITY_LOGS);
  const [auditLogs, setAuditLogs] = useState(AUDIT_LOGS);

  // ─── 6. Global Modals & Dock Visibility ───
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isFinBotOpen, setIsFinBotOpen] = useState(false);
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const [selectedTaskForEdit, setSelectedTaskForEdit] = useState(null);
  const [selectedClientFor360, setSelectedClientFor360] = useState(null);

  // Current active user object
  const currentUser = useMemo(() => {
    return users.find((u) => u.id === currentUserId) || users[0];
  }, [users, currentUserId]);

  // Available roles for switcher (strictly filtered by session privileges to prevent privilege escalation)
  const availableRoles = useMemo(() => {
    if (sessionUser?.role === 'CUSTOMER') {
      return ROLES.filter((r) => r.code === 'CLIENT');
    }
    if (sessionUser?.role === 'AGENT') {
      return ROLES.filter((r) => ['KIOSK', 'CLIENT'].includes(r.code));
    }
    return ROLES;
  }, [sessionUser]);

  // Sign out helper
  const handleSignOut = useCallback(async () => {
    try {
      await authService.signOut();
    } catch (e) {}
    localStorage.removeItem('finfit_auth_session');
    setSessionUser(null);
  }, []);

  // ─── 7. Permission Engine ───
  const hasPermission = useCallback((capability) => {
    switch (activeRole) {
      case 'CEO':
        return true; // Executive overview of all departments
      case 'CTO':
        return ['TECH', 'PROJECTS', 'BUGS', 'GITHUB', 'DEPLOYMENTS', 'INTEGRATIONS', 'SECURITY', 'TASKS', 'REPORTS'].includes(capability);
      case 'MARKETING':
        return ['MARKETING', 'CAMPAIGNS', 'SEO', 'ADS', 'LEADS', 'REVIEWS', 'TASKS', 'REPORTS'].includes(capability);
      case 'OPERATIONS':
        return ['OPERATIONS', 'APPLICATIONS', 'DOCUMENTS', 'VERIFICATION', 'DELIVERABLES', 'TASKS', 'INVOICING', 'REPORTS'].includes(capability);
      case 'KIOSK':
        return ['KIOSK', 'NEW_CUSTOMER', 'NEW_APPLICATION', 'COUNTER_PAYMENT', 'MY_COMMISSION', 'TASKS'].includes(capability);
      case 'CLIENT':
        return ['CLIENT', 'MY_APPLICATIONS', 'MY_DOCUMENTS', 'MY_INVOICES', 'VAULT', 'SUPPORT'].includes(capability);
      case 'SYSTEM_ADMIN':
        return ['ADMIN', 'USERS', 'ROLES', 'PERMISSIONS', 'INTEGRATIONS', 'AUDIT_LOGS', 'SETTINGS'].includes(capability);
      default:
        return false;
    }
  }, [activeRole]);

  // ─── 8. Universal Event Dispatcher & Handlers ───
  const logActivity = useCallback((action, entityType, entityId) => {
    const newEntry = {
      id: `act_${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      actor: `${currentUser.name} (${activeRole})`,
      action,
      entityType,
      entityId,
    };
    setActivityLogs((prev) => [newEntry, ...prev]);
  }, [currentUser, activeRole]);

  const logAudit = useCallback((action, entity, entityId, details) => {
    const newAudit = {
      id: `aud_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: currentUser.id,
      actorRole: activeRole,
      action,
      entity,
      entityId,
      ip: '103.21.244.18',
      details,
    };
    setAuditLogs((prev) => [newAudit, ...prev]);
  }, [currentUser, activeRole]);

  const pushNotification = useCallback((title, message, category, actionUrl = '#') => {
    const newNotif = {
      id: `notif_${Date.now()}`,
      title,
      message,
      category,
      actionUrl,
      isRead: false,
      timestamp: 'Just now',
    };
    setNotifications((prev) => [newNotif, ...prev]);
  }, []);

  const dispatchEvent = useCallback((eventType, payload) => {
    console.log(`[VFinFit Event Bus] Dispatched: ${eventType}`, payload);

    switch (eventType) {
      case 'task.created': {
        const { task } = payload;
        setTasks((prev) => [task, ...prev]);
        logActivity(`Created task "${task.title}" for ${task.assignedTo}`, 'TASK', task.id);
        logAudit('TASK_CREATED', 'Task', task.id, `Priority: ${task.priority}, Assigned to: ${task.assignedTo}`);
        pushNotification('New Task Assigned', `Task "${task.title}" assigned to ${task.assignedTo}`, 'TASK', '#tasks');
        break;
      }

      case 'task.status_changed': {
        const { taskId, newStatus, comment } = payload;
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
        );
        logActivity(`Updated task #${taskId} status to ${newStatus}`, 'TASK', taskId);
        logAudit('TASK_STATUS_UPDATED', 'Task', taskId, `New status: ${newStatus}`);
        break;
      }

      case 'application.stage_advanced': {
        const { appId, nextStageNumber, nextStageName, progressPercent, notes } = payload;
        setApplications((prev) =>
          prev.map((app) =>
            app.id === appId
              ? {
                  ...app,
                  currentStageNumber: nextStageNumber,
                  currentStageName: nextStageName,
                  stageProgressPercent: progressPercent,
                  status: progressPercent === 100 ? 'COMPLETED' : app.status,
                  notes: notes || app.notes,
                }
              : app
          )
        );
        logActivity(`Advanced Application #${appId} to stage "${nextStageName}" (${progressPercent}%)`, 'APPLICATION', appId);
        logAudit('APPLICATION_STAGE_CHANGED', 'ServiceRequest', appId, `Stage: ${nextStageName}`);
        pushNotification('Application Updated', `Application #${appId} moved to ${nextStageName}`, 'APPLICATION', '#applications');
        break;
      }

      case 'payment.received': {
        const { invoiceId, appId, amount, method, paymentRef } = payload;
        setInvoices((prev) =>
          prev.map((inv) => (inv.id === invoiceId ? { ...inv, status: 'PAID', paidAmount: amount, balanceAmount: 0 } : inv))
        );
        setApplications((prev) =>
          prev.map((app) => (app.id === appId ? { ...app, paymentStatus: 'PAID' } : app))
        );
        logActivity(`Payment of ₹${amount.toLocaleString()} received via ${method} (${paymentRef})`, 'PAYMENT', invoiceId);
        logAudit('PAYMENT_CAPTURED', 'Payment', invoiceId, `Amount: ₹${amount}`);
        pushNotification('Payment Confirmed', `₹${amount.toLocaleString()} received for Invoice #${invoiceId}`, 'PAYMENT', '#payments');
        break;
      }

      case 'approval.decided': {
        const { approvalId, decision, decisionNote } = payload;
        setApprovals((prev) =>
          prev.map((appr) =>
            appr.id === approvalId
              ? {
                  ...appr,
                  status: decision,
                  decidedBy: `${currentUser.name} (${activeRole})`,
                  decisionNote: decisionNote || (decision === 'APPROVED' ? 'Approved by leadership' : 'Rejected'),
                  decidedAt: new Date().toISOString(),
                }
              : appr
          )
        );
        logActivity(`Marked Approval #${approvalId} as ${decision}`, 'APPROVAL', approvalId);
        logAudit('APPROVAL_DECISION', 'Approval', approvalId, `Status: ${decision}, Note: ${decisionNote}`);
        pushNotification(`Approval ${decision}`, `Approval request #${approvalId} was ${decision.toLowerCase()}`, 'APPROVAL', '#approvals');
        break;
      }

      case 'review.response_approved': {
        const { reviewId, responseText } = payload;
        setGoogleReviews((prev) =>
          prev.map((rev) =>
            rev.id === reviewId
              ? {
                  ...rev,
                  status: 'PUBLISHED',
                  publishedResponse: responseText,
                  publishedAt: new Date().toISOString(),
                }
              : rev
          )
        );
        logActivity(`Published approved response for Google Review #${reviewId}`, 'REVIEW', reviewId);
        logAudit('REVIEW_RESPONSE_PUBLISHED', 'GoogleReview', reviewId, `Response: ${responseText.slice(0, 50)}...`);
        break;
      }

      case 'integration.sync_triggered': {
        const { integrationId } = payload;
        setIntegrations((prev) =>
          prev.map((intg) =>
            intg.id === integrationId
              ? { ...intg, lastSyncAt: new Date().toISOString(), health: '100% HEALTHY' }
              : intg
          )
        );
        logActivity(`Manual sync completed for ${integrationId}`, 'INTEGRATION', integrationId);
        logAudit('INTEGRATION_SYNCED', 'Integration', integrationId, 'Manual refresh OK');
        pushNotification('Integration Synced', `Successfully refreshed ${integrationId}`, 'SYSTEM');
        break;
      }

      default:
        break;
    }
  }, [currentUser, activeRole, logActivity, logAudit, pushNotification]);

  // ─── 9. Core Business Actions ───

  // Universal Task Creation
  const createTask = useCallback((taskData) => {
    const newTask = {
      id: `tsk_${Date.now()}`,
      title: taskData.title,
      description: taskData.description || '',
      createdBy: `${currentUser.name} (${activeRole})`,
      assignedTo: taskData.assignedTo || 'Unassigned',
      assignedToRole: taskData.assignedToRole || 'OPERATIONS',
      department: taskData.department || 'OPS',
      priority: taskData.priority || 'MEDIUM',
      status: 'NOT_STARTED',
      dueDate: taskData.dueDate || new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
      relatedEntityType: taskData.relatedEntityType || 'NONE',
      relatedEntityId: taskData.relatedEntityId || null,
      relatedClient: taskData.relatedClient || null,
      relatedCampaign: taskData.relatedCampaign || null,
      commentsCount: 0,
      createdAt: new Date().toISOString(),
      comments: [],
    };
    dispatchEvent('task.created', { task: newTask });
    return newTask;
  }, [currentUser, activeRole, dispatchEvent]);

  // Quick Customer Registration (Kiosk / Ops)
  const registerCustomer = useCallback((customerData) => {
    const newCustomer = {
      id: `cust_${Date.now()}`,
      name: customerData.name,
      email: customerData.email,
      phone: customerData.phone,
      panNumber: customerData.panNumber || 'PENDING',
      gstin: customerData.gstin || 'N/A',
      entityType: customerData.entityType || 'Individual',
      homeKioskId: customerData.kioskId || 'ksk_patna_01',
      referralSource: customerData.referralSource || 'Kiosk Walk-in',
      totalSpent: 0,
      activeApplicationsCount: 1,
      completedApplicationsCount: 0,
      vaultBalance: 0,
      createdDate: new Date().toISOString().slice(0, 10),
      status: 'VERIFIED',
    };
    setCustomers((prev) => [newCustomer, ...prev]);
    logActivity(`Registered new customer ${newCustomer.name} (${newCustomer.phone})`, 'CUSTOMER', newCustomer.id);
    logAudit('CUSTOMER_REGISTERED', 'Customer', newCustomer.id, `Name: ${newCustomer.name}`);
    return newCustomer;
  }, [logActivity, logAudit]);

  // Quick Application Creation
  const createApplication = useCallback((appData) => {
    const srv = services.find((s) => s.id === appData.serviceId) || services[0];
    const newApp = {
      id: `VF-APP-${Math.floor(1000 + Math.random() * 9000)}`,
      customerId: appData.customerId,
      customerName: appData.customerName,
      customerEmail: appData.customerEmail,
      customerPhone: appData.customerPhone,
      serviceId: srv.id,
      serviceName: srv.name,
      serviceCategory: srv.category,
      kioskId: appData.kioskId || 'ksk_patna_01',
      kioskName: appData.kioskName || 'Maurya Lok Main Kiosk (Patna)',
      assignedEmployeeId: 'usr_ops_01',
      assignedEmployeeName: 'CA Amit Verma',
      status: 'IN_REVIEW',
      currentStageNumber: 1,
      currentStageName: srv.workflow.stages[0]?.name || 'Intake',
      stageProgressPercent: 25,
      priority: appData.priority || 'MEDIUM',
      startedAt: new Date().toISOString(),
      slaDueAt: new Date(Date.now() + (srv.slaHours || 24) * 3600000).toISOString(),
      slaStatus: 'ON_TIME',
      slaHoursTotal: srv.slaHours || 24,
      slaHoursRemaining: srv.slaHours || 24,
      feeAmount: srv.basePrice,
      paymentStatus: 'PAID',
      invoiceNumber: `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      documents: (srv.requiredDocuments || []).map((docName, idx) => ({
        id: `doc_${Date.now()}_${idx}`,
        name: docName,
        status: 'PENDING_REVIEW',
        fileUrl: 'https://vfinfit.com/vault/sample-upload.pdf',
        submittedAt: new Date().toISOString(),
      })),
      deliverables: [],
      notes: appData.notes || 'Intake filed via VFinFit Terminal.',
      activityHistory: [
        {
          timestamp: new Date().toISOString(),
          actor: `${currentUser.name} (${activeRole})`,
          action: `Initiated application for ${srv.name}`,
        },
      ],
    };

    setApplications((prev) => [newApp, ...prev]);
    logActivity(`Created new Application #${newApp.id} for ${newApp.customerName}`, 'APPLICATION', newApp.id);
    logAudit('APPLICATION_CREATED', 'ServiceRequest', newApp.id, `Service: ${srv.name}`);
    pushNotification('New Application Intake', `Application #${newApp.id} created for ${newApp.customerName}`, 'APPLICATION', '#applications');
    return newApp;
  }, [services, currentUser, activeRole, logActivity, logAudit, pushNotification]);

  // ─── 10. Global Search Indexer (Permission-Aware) ───
  const searchEverything = useCallback((query) => {
    if (!query || query.trim().length < 2) return [];
    const q = query.toLowerCase().trim();
    const results = [];

    // Search Customers / Clients
    if (hasPermission('OPERATIONS') || hasPermission('KIOSK') || activeRole === 'CEO') {
      customers.forEach((c) => {
        if (c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q)) {
          results.push({ type: 'Customer', id: c.id, title: c.name, subtitle: `${c.phone} • ${c.email}`, badge: c.status, target: 'customers', data: c });
        }
      });
    }

    // Search Applications
    applications.forEach((app) => {
      if (activeRole === 'CLIENT' && app.customerEmail !== currentUser.email) return;
      if (app.id.toLowerCase().includes(q) || app.customerName.toLowerCase().includes(q) || app.serviceName.toLowerCase().includes(q)) {
        results.push({ type: 'Application', id: app.id, title: `${app.id} — ${app.customerName}`, subtitle: `${app.serviceName} (${app.stageProgressPercent}%)`, badge: app.status, target: 'applications', data: app });
      }
    });

    // Search Tasks
    tasks.forEach((t) => {
      if (activeRole === 'CLIENT') return;
      if (t.title.toLowerCase().includes(q) || t.assignedTo.toLowerCase().includes(q) || t.department.toLowerCase().includes(q)) {
        results.push({ type: 'Task', id: t.id, title: t.title, subtitle: `Assigned to: ${t.assignedTo} • Due: ${t.dueDate}`, badge: t.priority, target: 'tasks', data: t });
      }
    });

    // Search Marketing Campaigns
    if (hasPermission('MARKETING') || activeRole === 'CEO') {
      marketingCampaigns.forEach((cmp) => {
        if (cmp.name.toLowerCase().includes(q) || cmp.platform.toLowerCase().includes(q)) {
          results.push({ type: 'Campaign', id: cmp.id, title: cmp.name, subtitle: `${cmp.platform} • Spend: ₹${cmp.spend.toLocaleString()}`, badge: cmp.status, target: 'campaigns', data: cmp });
        }
      });
    }

    // Search Projects & Bugs (Tech)
    if (hasPermission('TECH') || activeRole === 'CEO') {
      projects.forEach((prj) => {
        if (prj.name.toLowerCase().includes(q) || prj.description.toLowerCase().includes(q)) {
          results.push({ type: 'Project', id: prj.id, title: prj.name, subtitle: `${prj.description.slice(0, 60)}...`, badge: `${prj.progress}%`, target: 'projects', data: prj });
        }
      });
      bugs.forEach((b) => {
        if (b.title.toLowerCase().includes(q)) {
          results.push({ type: 'Bug', id: b.id, title: b.title, subtitle: `Severity: ${b.severity} • Assigned: ${b.assignedTo}`, badge: b.status, target: 'bugs', data: b });
        }
      });
    }

    return results;
  }, [customers, applications, tasks, marketingCampaigns, projects, bugs, activeRole, currentUser, hasPermission]);

  // ─── 11. Role-Aware FinBot AI Copilot ───
  const askFinBot = useCallback((prompt) => {
    const p = prompt.toLowerCase();

    // 1. CEO context
    if (activeRole === 'CEO') {
      if (p.includes('attention') || p.includes('urgent') || p.includes('delayed')) {
        const delayedApps = applications.filter((a) => a.slaStatus === 'OVERDUE' || a.slaStatus === 'AT_RISK');
        const pendingApprovals = approvals.filter((a) => a.status === 'PENDING');
        return {
          answer: `Here is what needs your immediate executive attention today:\n\n1. **Delayed Applications**: Application #${delayedApps[0]?.id || 'VF-APP-1025'} for Priya Mukherjee is overdue by 24h due to a 2B vendor ITC mismatch.\n2. **Pending Approvals**: ${pendingApprovals.length} requests waiting, including Meta Ads Q3 expansion (+₹50,000).\n3. **Marketing Alert**: Instagram Reel CPL increased by 28% in Tier-2 city ad sets. Task #tsk_102 is currently in progress.`,
          suggestions: ['Open Task #tsk_101', 'Review Approvals', 'View Revenue Funnel'],
        };
      }
      if (p.includes('revenue') || p.includes('performance') || p.includes('summary')) {
        return {
          answer: `**VFinFit Company Performance Snapshot (Q3 2026)**:\n- **Total Revenue Inflow**: ₹5,12,000 (Collections: 100% on schedule)\n- **Active Applications**: ${applications.length} (${applications.filter((a) => a.status === 'COMPLETED').length} completed)\n- **Marketing ROAS**: 3.07x on Meta Ads (186 leads, 52 paid conversions)\n- **Team Velocity**: 12 tasks completed this sprint, 1 overdue.`,
          suggestions: ['Generate Weekly CEO Report', 'Assign Strategy Task'],
        };
      }
    }

    // 2. CTO context
    if (activeRole === 'CTO') {
      return {
        answer: `**Technical Infrastructure Status**:\n- **Build & Deployments**: Production live on Vercel (` +
          projects[0]?.deploymentUrl +
          `) with 0 errors.\n- **Asset Optimization**: WebP chunk-splitting deployed, LCP < 2s.\n- **Open Bugs**: 1 Low severity (iOS scroll-lock), 1 High in dev (MCA V3 504 timeout handler).\n- **Integration Sync**: GSC, GA4, Meta Ads, and GitHub webhooks healthy.`,
        suggestions: ['View Open Bugs', 'Check Deployment Logs', 'Sync GitHub Issues'],
      };
    }

    // 3. Marketing context
    if (activeRole === 'MARKETING') {
      return {
        answer: `**Growth & SEO Summary**:\n- **Organic Traffic**: 24.6k clicks (+14% WoW), 540k impressions.\n- **Top Keyword Gain**: "opc company annual roc filing service" jumped +6 positions to #8.\n- **Paid Acquisition**: Meta Ads ROAS 3.07x; Google Ads ROAS 2.58x.\n- **Local Reviews**: 1 new 5-star review from Patna Kiosk customer pending response approval.`,
        suggestions: ['Review Google Review Response', 'Analyze CPL Spike', 'Explore High-Opportunity Keywords'],
      };
    }

    // 4. Operations context
    if (activeRole === 'OPERATIONS') {
      return {
        answer: `**Operations & CA Filing Queue**:\n- **Active Queue**: ${applications.length} service requests.\n- **Needs Document Verification**: 1 application awaiting vendor GSTIN resubmission.\n- **Ready for Portal Filing**: Application #VF-APP-1024 (Rahul Sharma) 26AS reconciled, ready for IT Portal JSON upload.\n- **Average Turnaround**: 28.4 hours.`,
        suggestions: ['Open Application #VF-APP-1024', 'View Document Reviewer', 'Export Filing Batch'],
      };
    }

    // 5. Kiosk context
    if (activeRole === 'KIOSK') {
      return {
        answer: `**Patna Kiosk Status**:\n- **Today's Walk-in Customers**: 14 customers assisted.\n- **Applications Filed**: 4 new ITR filings.\n- **Collections Collected**: ₹3,996 (UPI QR & Cash).\n- **Your Commission Accrued This Month**: ₹34,140 (Withdrawable balance: ₹18,500).`,
        suggestions: ['+ New Customer Intake', 'Check Application Status', 'View Wallet & Payouts'],
      };
    }

    // Default general response
    return {
      answer: `Hello! I am **FinBot**, your VFinFit AI Copilot. I have live, role-permissioned access to company workflows, tasks, applications, marketing funnels, and technical health. How may I assist you today?`,
      suggestions: ['What needs attention today?', 'Summarize active tasks', 'Check application status'],
    };
  }, [activeRole, applications, approvals, projects]);

  // Keyboard shortcut listener for Global Search (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const value = {
    organization,
    setOrganization,
    users,
    currentUser,
    currentUserId,
    setCurrentUserId,
    activeRole,
    setActiveRole,
    availableRoles,
    hasPermission,

    // Entities
    kiosks,
    services,
    customers,
    leads,
    applications,
    invoices,
    tasks,
    projects,
    bugs,
    approvals,
    marketingCampaigns,
    seoKeywords,
    googleReviews,
    marketingAlerts,
    integrations,
    notifications,
    activityLogs,
    auditLogs,

    // Business Methods & Event Dispatches
    dispatchEvent,
    createTask,
    registerCustomer,
    createApplication,
    logActivity,
    logAudit,
    pushNotification,
    searchEverything,
    askFinBot,

    // Identity & SignOut
    sessionUser,
    handleSignOut,

    // UI Modals
    isSearchOpen,
    setIsSearchOpen,
    isTaskModalOpen,
    setIsTaskModalOpen,
    isFinBotOpen,
    setIsFinBotOpen,
    isActivityOpen,
    setIsActivityOpen,
    selectedTaskForEdit,
    setSelectedTaskForEdit,
    selectedClientFor360,
    setSelectedClientFor360,
  };

  return <OSContext.Provider value={value}>{children}</OSContext.Provider>;
}

export function useOS() {
  const context = useContext(OSContext);
  if (!context) {
    throw new Error('useOS must be used within an OSProvider');
  }
  return context;
}
