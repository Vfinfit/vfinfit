/**
 * FinFit Dashboard Main Application Logic
 * Full-screen viewport, Customer DOB/Aadhaar/PAN application workflow, Admin Service Request tab fixes, and Customer Document Manager with inline renaming.
 */

document.addEventListener("DOMContentLoaded", () => {
  FinfitApp.init();
});

const FinfitApp = {
  activeRole: "ADMIN",
  activeTab: "admin-overview",
  requestDetailSubtab: "overview",
  selectedRequestId: "req_99812",

  init() {
    this.bindGlobalEvents();
    this.setupCommandPalette();
    this.switchRole("ADMIN");
  },

  bindGlobalEvents() {
    const roleSelector = document.getElementById("role-selector");
    if (roleSelector) {
      roleSelector.addEventListener("change", (e) => {
        this.switchRole(e.target.value);
      });
    }

    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        FinfitAnimations.toggleCommandMenu(true);
      }
      if (e.key === "Escape") {
        FinfitAnimations.toggleCommandMenu(false);
        this.closeModal();
      }
    });
  },

  switchRole(role) {
    this.activeRole = role;
    FinfitAPI.setCurrentRole(role);

    const userRoleBadge = document.getElementById("user-role-badge");
    const userNameEl = document.getElementById("user-name-el");
    if (userRoleBadge) userRoleBadge.innerText = role === "ADMIN" ? "admin@finfit.io" : role === "AGENT" ? "kiosk@finfit.io" : "customer@finfit.io";
    if (userNameEl) userNameEl.innerText = FinfitAPI.getCurrentUser().name;

    this.renderSidebar();

    if (role === "ADMIN") this.loadTab("admin-overview");
    if (role === "AGENT") this.loadTab("agent-workstation");
    if (role === "CUSTOMER") this.loadTab("customer-portal");

    this.showToast(`Switched to ${role} Mode`, "info");
  },

  renderSidebar() {
    const navContainer = document.getElementById("sidebar-nav");
    if (!navContainer) return;

    let items = [];
    if (this.activeRole === "ADMIN") {
      items = [
        { id: "admin-overview", icon: "fa-chart-pie", label: "Dashboard" },
        { id: "admin-requests", icon: "fa-list-check", label: "Service Requests" },
        { id: "admin-customers", icon: "fa-users-between-lines", label: "Customers" },
        { id: "admin-users", icon: "fa-users", label: "Users & Roles" },
        { id: "admin-kiosks", icon: "fa-store", label: "Kiosks & Agents" },
        { id: "admin-services", icon: "fa-cubes", label: "Catalogue / Services" },
        { id: "admin-documents", icon: "fa-file-lines", label: "Document Schemas" },
        { id: "admin-offers", icon: "fa-tags", label: "Taxes & Offers" },
        { id: "admin-wallet", icon: "fa-wallet", label: "Commissions & Payouts" }
      ];
    } else if (this.activeRole === "AGENT") {
      items = [
        { id: "agent-workstation", icon: "fa-store", label: "Kiosk Workstation" },
        { id: "agent-leads", icon: "fa-user-plus", label: "Clients & Leads" },
        { id: "agent-new-request", icon: "fa-paper-plane", label: "Submit Request" },
        { id: "agent-wallet", icon: "fa-wallet", label: "Commissions Wallet" }
      ];
    } else if (this.activeRole === "CUSTOMER") {
      items = [
        { id: "customer-portal", icon: "fa-bag-shopping", label: "Marketplace" },
        { id: "customer-requests", icon: "fa-clock-rotate-left", label: "My Applications" },
        { id: "customer-vault", icon: "fa-vault", label: "Deliverables Vault" }
      ];
    }

    navContainer.innerHTML = items.map(item => `
      <button onclick="FinfitApp.loadTab('${item.id}')" class="nav-item ${this.activeTab === item.id ? 'active' : ''}" title="${item.label}">
        <i class="fa-solid ${item.icon}"></i>
      </button>
    `).join("");
  },

  async loadTab(tabId) {
    this.activeTab = tabId;
    this.renderSidebar();

    const headerTitle = document.getElementById("header-page-title");
    if (headerTitle) {
      const titles = {
        'admin-overview': 'Dashboard',
        'admin-requests': 'Service Requests',
        'admin-request-detail': 'Request Detail',
        'admin-customers': 'Customer Directory',
        'admin-users': 'User & Role Management',
        'admin-kiosks': 'Kiosks & Agent Network',
        'admin-services': 'Service Catalogue',
        'admin-documents': 'Document Schemas',
        'admin-offers': 'Taxes & Coupon Rules',
        'admin-wallet': 'Commissions & Payouts',
        'agent-workstation': 'Kiosk Workstation',
        'agent-leads': 'Client Pre-Registration',
        'agent-new-request': 'Submit Client Application',
        'agent-wallet': 'Earnings & Wallet',
        'customer-portal': 'Service Marketplace',
        'customer-requests': 'My Applications',
        'customer-vault': 'Deliverables Vault'
      };
      headerTitle.innerText = titles[tabId] || 'Dashboard';
    }

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="p-12 text-center text-[#6B6B70]"><i class="fa-solid fa-circle-notch fa-spin text-2xl"></i></div>`;

    if (tabId === "admin-overview") await this.renderAdminOverview();
    else if (tabId === "admin-requests") await this.renderAdminRequests();
    else if (tabId === "admin-request-detail") await this.renderRequestDetail();
    else if (tabId === "admin-customers") await this.renderAdminCustomers();
    else if (tabId === "admin-users") await this.renderAdminUsers();
    else if (tabId === "admin-kiosks") await this.renderAdminKiosks();
    else if (tabId === "admin-services") await this.renderAdminServices();
    else if (tabId === "admin-documents") await this.renderAdminDocuments();
    else if (tabId === "admin-offers") await this.renderAdminOffers();
    else if (tabId === "admin-wallet") await this.renderAdminWallet();
    else if (tabId === "agent-workstation") await this.renderAgentWorkstation();
    else if (tabId === "agent-leads") await this.renderAgentLeads();
    else if (tabId === "agent-new-request") await this.renderNewRequestForm();
    else if (tabId === "agent-wallet") await this.renderAgentWallet();
    else if (tabId === "customer-portal") await this.renderCustomerMarketplace();
    else if (tabId === "customer-requests") await this.renderCustomerRequests();
    else if (tabId === "customer-vault") await this.renderCustomerVault();

    FinfitAnimations.animateStagger();
  },

  /* ==================== ADMIN OVERVIEW ==================== */

  async renderAdminOverview() {
    const res = await FinfitAPI.fetchAdminDashboard();
    const data = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="grid-row-1">
        <div class="card-panel">
          <div class="card-header">
            <h2 class="card-title">Revenue Overview</h2>
            <div class="segmented-control">
              <button class="segmented-item">Weekly</button>
              <button class="segmented-item active">Monthly</button>
              <button class="segmented-item">Yearly</button>
            </div>
          </div>

          <div class="hero-metric-row">
            <span class="hero-currency">₹</span>
            <span id="hero-revenue-val" class="hero-number tabular-nums">${data.totalRevenue.toLocaleString()}</span>
            <div class="delta-badge"><span>▲</span><span>8.3%</span></div>
            <span class="delta-comparison">vs 24,280 last period</span>
          </div>

          <div class="bar-chart-container">
            <div class="bar-col"><div class="bar-wrapper" style="height:65%;"><div class="bar-cap-marker"></div><div class="bar-inactive hatch" style="height:100%;"></div></div><span class="bar-label">Jan</span></div>
            <div class="bar-col"><div class="bar-wrapper" style="height:75%;"><div class="bar-cap-marker"></div><div class="bar-inactive hatch" style="height:100%;"></div></div><span class="bar-label">Feb</span></div>
            <div class="bar-col"><div class="bar-wrapper" style="height:90%;"><div class="bar-tooltip">▲ ₹128.4k</div><div class="bar-active" style="height:100%;"><span class="bar-active-val font-mono">128k</span></div></div><span class="bar-label" style="color:var(--text-primary);font-weight:600;">Mar</span></div>
            <div class="bar-col"><div class="bar-wrapper" style="height:55%;"><div class="bar-cap-marker"></div><div class="bar-inactive hatch" style="height:100%;"></div></div><span class="bar-label">Apr</span></div>
            <div class="bar-col"><div class="bar-wrapper" style="height:70%;"><div class="bar-cap-marker"></div><div class="bar-inactive hatch" style="height:100%;"></div></div><span class="bar-label">May</span></div>
          </div>
        </div>

        <div class="card-panel">
          <div class="calendar-nav">
            <button class="w-7 h-7 rounded-full bg-[#171719] flex items-center justify-center text-[#6B6B70] text-xs"><i class="fa-solid fa-chevron-left"></i></button>
            <span class="calendar-month">March 2026</span>
            <button class="w-7 h-7 rounded-full bg-[#171719] flex items-center justify-center text-[#6B6B70] text-xs"><i class="fa-solid fa-chevron-right"></i></button>
          </div>
          <div class="calendar-grid">
            <div class="weekday-head">S</div><div class="weekday-head">M</div><div class="weekday-head">T</div><div class="weekday-head">W</div><div class="weekday-head">T</div><div class="weekday-head">F</div><div class="weekday-head">S</div>
            <div class="date-cell hatch"></div><div class="date-cell hatch"></div>
            ${Array.from({length: 17}, (_, i) => `<div class="date-cell">${i + 1}</div>`).join('')}
            <div class="date-cell selected font-bold">18</div>
            ${Array.from({length: 13}, (_, i) => `<div class="date-cell">${i + 19}</div>`).join('')}
          </div>
          <div class="calendar-stat-pill">
            <div>
              <div class="text-[11px] text-[#6B6B70]">Pending Payouts</div>
              <div class="text-xl font-bold text-white font-mono leading-none mt-0.5">₹${data.pendingCommissionPayout.toLocaleString()}</div>
            </div>
            <span class="text-xs font-bold text-[#4BB279]">▲ 12%</span>
          </div>
        </div>
      </div>

      <div class="grid-row-2">
        <div class="card-panel">
          <div class="flex items-center gap-2 mb-2"><i class="fa-solid fa-sparkles text-[#6DA4F8]"></i><h3 class="card-title">AI Summary</h3></div>
          <p class="ai-paragraph">Financial activity is balanced. Service completion rate stands at 88.5% with 0 system rejections logged today.</p>
          <div class="ai-stat-grid">
            <div class="ai-stat-tile"><div class="text-xs text-[#A8A8AD]">Total Users</div><div class="text-2xl font-bold text-white font-mono mt-1">${data.totalUsers}</div></div>
            <div class="ai-stat-tile"><div class="text-xs text-[#A8A8AD]">Total Customers</div><div class="text-2xl font-bold text-white font-mono mt-1">${data.totalCustomers}</div></div>
          </div>
        </div>

        <div class="card-panel">
          <div class="card-header"><h3 class="card-title">Service Requests Breakdown</h3></div>
          <div class="donut-layout">
            <div class="relative w-32 h-32 mx-auto flex items-center justify-center">
              <svg width="120" height="120" viewBox="0 0 42 42" class="transform -rotate-90">
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#171719" stroke-width="5"></circle>
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#00B774" stroke-width="5" stroke-dasharray="50 50" stroke-dashoffset="0"></circle>
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#FB8222" stroke-width="5" stroke-dasharray="50 50" stroke-dashoffset="-50"></circle>
              </svg>
              <div class="donut-center-text"><div class="text-base font-bold text-white font-mono">${data.serviceRequests.total}</div><div class="text-[10px] text-[#6B6B70]">Total</div></div>
            </div>
            <div class="legend-stack">
              <div class="legend-row"><span class="legend-dot" style="background:#00B774;"></span> Completed (${data.serviceRequests.completed})</div>
              <div class="legend-row"><span class="legend-dot" style="background:#FB8222;"></span> Processing (${data.serviceRequests.processing})</div>
            </div>
          </div>
        </div>

        <div class="card-panel">
          <div class="card-header"><h3 class="card-title">Quick Actions</h3></div>
          <div class="space-y-2">
            <button onclick="FinfitApp.openCreateServiceModal()" class="w-full py-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs font-semibold text-white hover:bg-[#1E1E20] flex items-center justify-center gap-2">
              <i class="fa-solid fa-plus text-[#6DA4F8]"></i> Add New Service
            </button>
            <button onclick="FinfitApp.loadTab('admin-requests')" class="w-full py-2.5 bg-white text-[#0A0A0A] rounded-xl font-bold text-xs hover:bg-gray-200">
              View All Service Requests
            </button>
          </div>
        </div>
      </div>
    `;
  },

  /* ==================== ADMIN SERVICE REQUESTS LIST & DETAIL ==================== */

  async renderAdminRequests() {
    const res = await FinfitAPI.fetchRequests();
    const requests = res.data.items || res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h2 class="text-xl font-medium text-white">All Client Service Applications</h2>
          <span class="text-xs text-[#6B6B70]">Total ${requests.length} Requests</span>
        </div>
        
        <div class="card-panel p-0 overflow-hidden">
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${requests.map(r => `
              <div class="p-4 flex items-center justify-between hover:bg-[#171719] transition">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-bold text-white font-mono">#${r.id}</span>
                    <span class="text-sm font-semibold text-[#6DA4F8]">${r.customerName}</span>
                  </div>
                  <div class="text-xs text-[#6B6B70] mt-0.5">${r.serviceName} • Phone: ${r.customerPhone} • Created ${new Date(r.createdAt).toLocaleDateString()}</div>
                </div>
                <div class="flex items-center gap-4">
                  <span class="text-xs px-2.5 py-1 rounded-full font-semibold bg-[#171719] text-[#A8A8AD] border border-[rgba(255,255,255,0.06)]">${r.status}</span>
                  <span class="text-sm font-bold text-white font-mono">₹${(r.totalAmount || r.amount).toLocaleString()}</span>
                  <button onclick="FinfitApp.viewRequestDetail('${r.id}')" class="px-3.5 py-1.5 bg-[#6DA4F8]/20 text-[#6DA4F8] hover:bg-[#6DA4F8]/30 rounded-lg text-xs font-bold transition">
                    Process Request
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  async viewRequestDetail(requestId) {
    this.selectedRequestId = requestId;
    this.loadTab("admin-request-detail");
  },

  async renderRequestDetail() {
    const res = await FinfitAPI.getRequestById(this.selectedRequestId);
    const req = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-4">
          <div class="flex items-center gap-3">
            <button onclick="FinfitApp.loadTab('admin-requests')" class="w-8 h-8 rounded-full bg-[#171719] flex items-center justify-center text-xs text-[#A8A8AD] hover:text-white"><i class="fa-solid fa-arrow-left"></i></button>
            <div>
              <div class="flex items-center gap-2">
                <h2 class="text-xl font-bold text-white">Application #${req.id}</h2>
                <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-[#171719] text-[#6DA4F8] border border-[rgba(255,255,255,0.06)]">${req.status}</span>
              </div>
              <p class="text-xs text-[#6B6B70]">${req.serviceName} • ${req.customerName} (${req.customerPhone})</p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <select id="transition-status-select" onchange="FinfitApp.handleStatusTransition('${req.id}', this.value)" class="h-9 bg-[#171719] text-white text-xs font-semibold rounded-xl px-3 border border-[rgba(255,255,255,0.06)] outline-none cursor-pointer">
              <option value="">Status Transition...</option>
              <option value="IN_REVIEW">Mark IN_REVIEW</option>
              <option value="DOCUMENTS_REQUIRED">Mark DOCUMENTS_REQUIRED</option>
              <option value="PROCESSING">Mark PROCESSING</option>
              <option value="COMPLETED">Mark COMPLETED</option>
              <option value="REJECTED">Mark REJECTED</option>
              <option value="CANCELLED">Mark CANCELLED</option>
            </select>
          </div>
        </div>

        <div class="subtab-bar">
          <button onclick="FinfitApp.switchSubtab('overview')" class="subtab-btn ${this.requestDetailSubtab === 'overview' ? 'active' : ''}">Overview</button>
          <button onclick="FinfitApp.switchSubtab('documents')" class="subtab-btn ${this.requestDetailSubtab === 'documents' ? 'active' : ''}">Uploaded Documents (${req.documents.length})</button>
          <button onclick="FinfitApp.switchSubtab('payment')" class="subtab-btn ${this.requestDetailSubtab === 'payment' ? 'active' : ''}">Payment</button>
          <button onclick="FinfitApp.switchSubtab('deliverables')" class="subtab-btn ${this.requestDetailSubtab === 'deliverables' ? 'active' : ''}">Deliverables (${req.deliverables.length})</button>
        </div>

        <div id="subtab-content">
          ${this.renderSubtabContent(req)}
        </div>
      </div>
    `;
  },

  switchSubtab(subtabName) {
    this.requestDetailSubtab = subtabName;
    this.renderRequestDetail();
  },

  renderSubtabContent(req) {
    if (this.requestDetailSubtab === 'overview') {
      const allDocsApproved = req.documents.length > 0 && req.documents.every(d => d.status === "APPROVED");
      const paymentCompleted = req.payments.some(p => p.status === "COMPLETED");
      const hasDeliverables = req.deliverables.length > 0;

      return `
        <div class="grid grid-cols-2 gap-4">
          <div class="card-panel p-5 space-y-3">
            <h3 class="text-sm font-bold text-white">Customer Details</h3>
            <div class="text-xs text-[#A8A8AD] space-y-1">
              <div>Name: <span class="text-white font-medium">${req.customerName}</span></div>
              <div>Email: <span class="text-white font-medium">${req.customerEmail}</span></div>
              <div>Phone: <span class="text-white font-medium">${req.customerPhone}</span></div>
              <div>DOB: <span class="text-white font-mono">${req.dob || '1995-05-15'}</span></div>
              <div>Submitted via: <span class="text-[#6DA4F8] font-mono">${req.submittedByKioskId || 'Customer Direct Signup'}</span></div>
            </div>
          </div>

          <div class="card-panel p-5 space-y-3">
            <h3 class="text-sm font-bold text-white">Completion Checklist Guard</h3>
            <div class="space-y-2 text-xs">
              <div class="flex items-center gap-2 ${allDocsApproved ? 'text-[#4BB279]' : 'text-[#DE4645]'}">
                <i class="fa-solid ${allDocsApproved ? 'fa-square-check' : 'fa-square-xmark'}"></i>
                <span>All documents approved</span>
              </div>
              <div class="flex items-center gap-2 ${paymentCompleted ? 'text-[#4BB279]' : 'text-[#DE4645]'}">
                <i class="fa-solid ${paymentCompleted ? 'fa-square-check' : 'fa-square-xmark'}"></i>
                <span>Completed payment logged</span>
              </div>
              <div class="flex items-center gap-2 ${hasDeliverables ? 'text-[#4BB279]' : 'text-[#DE4645]'}">
                <i class="fa-solid ${hasDeliverables ? 'fa-square-check' : 'fa-square-xmark'}"></i>
                <span>At least 1 deliverable uploaded</span>
              </div>
            </div>
          </div>

          <div class="col-span-2 card-panel p-5 space-y-2">
            <h3 class="text-sm font-bold text-white">Admin Notes</h3>
            <textarea id="admin-notes-input" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" rows="3">${req.adminNotes || ''}</textarea>
            <button onclick="FinfitApp.saveNotes('${req.id}')" class="px-4 py-1.5 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Save Notes</button>
          </div>
        </div>
      `;
    }

    if (this.requestDetailSubtab === 'documents') {
      return `
        <div class="space-y-3">
          ${req.documents.map(d => `
            <div class="card-panel p-5 flex items-center justify-between">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-sm font-bold text-white">${d.displayName || d.documentTypeName}</span>
                  <button onclick="FinfitApp.openRenameDocumentModal('${d.id}', '${d.displayName || d.documentTypeName}')" class="text-[11px] text-[#6DA4F8] hover:underline">
                    <i class="fa-solid fa-pen-to-square"></i> Rename
                  </button>
                </div>
                <div class="text-xs text-[#6B6B70]">Type: ${d.documentTypeName} • Reviewed by ${d.reviewedBy || 'Pending'}</div>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-xs px-2.5 py-1 rounded-full font-semibold ${d.status === 'APPROVED' ? 'bg-[#00B774]/20 text-[#4BB279]' : 'bg-[#FB8222]/20 text-[#FB8222]'}">${d.status}</span>
                <button onclick="FinfitApp.openReviewDocumentModal('${d.id}')" class="px-3 py-1.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] text-xs text-white rounded-lg hover:bg-[#1E1E20]">Review</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    if (this.requestDetailSubtab === 'deliverables') {
      return `
        <div class="space-y-4">
          <div class="flex justify-between items-center">
            <h3 class="text-sm font-bold text-white">Deliverable Files</h3>
            <button onclick="FinfitApp.openUploadDeliverableModal('${req.id}')" class="px-4 py-2 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Upload Deliverable PDF</button>
          </div>
          ${req.deliverables.length === 0 ? '<div class="text-xs text-[#6B6B70] text-center p-8">Upload at least one deliverable before this request can be completed.</div>' : ''}
          <div class="space-y-2">
            ${req.deliverables.map(f => `
              <div class="card-panel p-4 flex items-center justify-between">
                <div class="flex items-center gap-3">
                  <i class="fa-solid fa-file-pdf text-red-400 text-xl"></i>
                  <div>
                    <div class="text-xs font-bold text-white">${f.fileName}</div>
                    <div class="text-[10px] text-[#6B6B70]">${f.fileSize} • Uploaded ${new Date(f.createdAt).toLocaleDateString()}</div>
                  </div>
                </div>
                <a href="${f.fileUrl}" target="_blank" class="text-xs text-[#6DA4F8] hover:underline">Download</a>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    return `<div class="card-panel p-5 text-xs text-[#A8A8AD]">Detail tab content loaded.</div>`;
  },

  async handleStatusTransition(reqId, targetStatus) {
    if (!targetStatus) return;
    await FinfitAPI.updateRequestStatus(reqId, targetStatus);
    this.showToast(`Request #${reqId} status updated to ${targetStatus}`, "success");
    this.renderRequestDetail();
  },

  async saveNotes(reqId) {
    const notes = document.getElementById("admin-notes-input").value;
    await FinfitAPI.updateRequestNotes(reqId, notes);
    this.showToast("Admin notes saved!", "success");
  },

  /* ==================== CUSTOMER DIRECTORY & DOCUMENT INSPECTOR WITH RENAMING ==================== */

  async renderAdminCustomers() {
    const res = await FinfitAPI.fetchCustomers();
    const customers = res.data.items || res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <h2 class="text-xl font-medium text-white">Customer Directory & Document Manager</h2>
        <div class="card-panel p-0 overflow-hidden">
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${customers.map(c => `
              <div class="p-4 flex items-center justify-between">
                <div>
                  <div class="text-sm font-medium text-white">${c.name}</div>
                  <div class="text-xs text-[#6B6B70]">${c.email} • ${c.phone}</div>
                </div>
                <div class="flex items-center gap-3">
                  <span class="text-xs px-2.5 py-1 rounded-full font-semibold bg-[#171719] text-[#6DA4F8]">${c.referralSource}</span>
                  <button onclick="FinfitApp.openCustomerDocumentsModal('${c.id}', '${c.name}')" class="px-3.5 py-1.5 bg-[#6DA4F8]/20 text-[#6DA4F8] hover:bg-[#6DA4F8]/30 rounded-lg text-xs font-bold transition">
                    <i class="fa-solid fa-folder-open mr-1"></i> View Uploaded Docs
                  </button>
                  <button onclick="FinfitApp.openAttributionModal('${c.id}')" class="px-3 py-1.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] text-xs text-white rounded-lg">
                    Edit Attribution
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  async openCustomerDocumentsModal(customerId, customerName) {
    const res = await FinfitAPI.fetchCustomerDocuments(customerId);
    const docs = res.data;

    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <div>
            <h3 class="text-lg font-bold text-white">Uploaded Documents: ${customerName}</h3>
            <p class="text-xs text-[#6B6B70]">Inspect and rename customer files for instant identification</p>
          </div>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>

        <div class="space-y-3 max-h-96 overflow-y-auto">
          ${docs.map(d => `
            <div class="p-3.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl flex items-center justify-between">
              <div>
                <div class="flex items-center gap-2">
                  <i class="fa-solid fa-file-pdf text-[#6DA4F8]"></i>
                  <span class="text-xs font-bold text-white">${d.displayName || d.documentTypeName + '.pdf'}</span>
                </div>
                <div class="text-[11px] text-[#6B6B70] mt-0.5">Type: ${d.documentTypeName} • Status: ${d.status}</div>
              </div>

              <div class="flex items-center gap-2">
                <button onclick="FinfitApp.openRenameDocumentModal('${d.id}', '${d.displayName || d.documentTypeName + '.pdf'}', '${customerId}', '${customerName}')" class="px-2.5 py-1 bg-[#6DA4F8]/20 text-[#6DA4F8] hover:bg-[#6DA4F8]/30 rounded-lg text-xs font-bold">
                  <i class="fa-solid fa-pen-to-square"></i> Rename
                </button>
                <a href="${d.fileUrl}" target="_blank" class="px-2.5 py-1 bg-[#1E1E20] text-white hover:bg-gray-700 rounded-lg text-xs font-semibold">
                  View
                </a>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  openRenameDocumentModal(docId, currentName, customerId, customerName) {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-lg font-bold text-white">Rename Document</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>

        <form onsubmit="FinfitApp.handleRenameSubmit(event, '${docId}', '${customerId}', '${customerName}')" class="space-y-3">
          <div>
            <label class="text-xs text-[#A8A8AD] block mb-1">Display File Name</label>
            <input type="text" id="rename-doc-input" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none font-mono" value="${currentName}" required />
          </div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Save New Name</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleRenameSubmit(e, docId, customerId, customerName) {
    e.preventDefault();
    const newName = document.getElementById("rename-doc-input").value;
    await FinfitAPI.renameDocument(docId, newName);
    this.showToast(`Document renamed to ${newName}`, "success");
    if (customerId) this.openCustomerDocumentsModal(customerId, customerName);
    else this.renderRequestDetail();
  },

  /* ==================== CUSTOMER PORTAL & SERVICE APPLICATION FORM ==================== */

  async renderCustomerMarketplace() {
    const res = await FinfitAPI.fetchServices();
    const services = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <div class="card-panel p-8 text-center space-y-2">
          <h2 class="text-2xl font-bold text-white">Financial & Tax Services Marketplace</h2>
          <p class="text-xs text-[#A8A8AD] max-w-md mx-auto">Get your Income Tax Filing, GST Returns, and Company Incorporation processed by certified experts.</p>
        </div>
        <div class="grid grid-cols-2 gap-4">
          ${services.map(s => `
            <div class="card-panel p-6 flex flex-col justify-between space-y-4">
              <div>
                <div class="flex justify-between items-start"><h3 class="text-lg font-medium text-white">${s.name}</h3><span class="text-xl font-bold text-[#6DA4F8] font-mono">₹${s.price || 1999}</span></div>
                <p class="text-xs text-[#6B6B70] mt-2">${s.description || 'Professional financial compliance service.'}</p>
              </div>
              <button onclick="FinfitApp.openServiceApplicationModal('${s.id}', '${s.name}', ${s.price || 1999})" class="w-full py-2.5 bg-white text-[#0A0A0A] rounded-full font-bold text-xs hover:bg-gray-200">
                Apply Now
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  openServiceApplicationModal(serviceId, serviceName, price) {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4 max-h-[85vh] overflow-y-auto">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <div>
            <h3 class="text-lg font-bold text-white">Service Application: ${serviceName}</h3>
            <p class="text-xs text-[#6B6B70]">Fill required client details and upload Aadhaar / PAN files</p>
          </div>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>

        <form onsubmit="FinfitApp.handleServiceApplicationSubmit(event, '${serviceId}', ${price})" class="space-y-3">
          <div>
            <label class="text-xs text-[#A8A8AD] block mb-1">Full Name</label>
            <input type="text" id="app-fullname" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" value="${FinfitAPI.getCurrentUser().name}" required />
          </div>

          <div>
            <label class="text-xs text-[#A8A8AD] block mb-1">Contact Number</label>
            <input type="tel" id="app-contact" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" value="${FinfitAPI.getCurrentUser().phone}" required />
          </div>

          <div>
            <label class="text-xs text-[#A8A8AD] block mb-1">Date of Birth (DOB)</label>
            <input type="date" id="app-dob" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" required />
          </div>

          <div class="p-3 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl space-y-2">
            <label class="text-xs font-bold text-white block">Upload Aadhaar Card Document</label>
            <input type="file" id="app-aadhaar-file" class="w-full text-xs text-[#A8A8AD]" required />
          </div>

          <div class="p-3 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl space-y-2">
            <label class="text-xs font-bold text-white block">Upload PAN Card Document</label>
            <input type="file" id="app-pan-file" class="w-full text-xs text-[#A8A8AD]" required />
          </div>

          <div class="space-y-1 text-xs pt-2 border-t border-[rgba(255,255,255,0.06)]">
            <div class="flex justify-between text-[#A8A8AD]"><span>Base Fee</span><span class="font-mono">₹${price}</span></div>
            <div class="flex justify-between text-[#A8A8AD]"><span>GST (18%)</span><span class="font-mono">₹${(price * 0.18).toFixed(2)}</span></div>
            <div class="flex justify-between text-base font-bold text-white"><span>Total Payable</span><span class="font-mono text-[#6DA4F8]">₹${(price * 1.18).toFixed(2)}</span></div>
          </div>

          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">
            Submit Application & Documents
          </button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleServiceApplicationSubmit(e, serviceId, price) {
    e.preventDefault();
    const customerName = document.getElementById("app-fullname").value;
    const customerPhone = document.getElementById("app-contact").value;
    const dob = document.getElementById("app-dob").value;

    const aadhaarInput = document.getElementById("app-aadhaar-file");
    const panInput = document.getElementById("app-pan-file");

    const aadhaarFileName = aadhaarInput.files[0] ? `Aadhaar_Card_${customerName.replace(/\s+/g, '_')}.pdf` : `Aadhaar_Card.pdf`;
    const panFileName = panInput.files[0] ? `PAN_Card_${customerName.replace(/\s+/g, '_')}.pdf` : `PAN_Card.pdf`;

    await FinfitAPI.createRequest({
      serviceId,
      customerName,
      customerPhone,
      dob,
      aadhaarFileName,
      panFileName,
      amount: price
    });

    this.closeModal();

    // Show Confirmation Notification Modal per user prompt
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-8 text-center space-y-4">
        <div class="w-12 h-12 rounded-full bg-[#00B774]/20 text-[#4BB279] flex items-center justify-center mx-auto text-2xl">
          <i class="fa-solid fa-circle-check"></i>
        </div>
        <h3 class="text-xl font-bold text-white">Application Submitted Successfully!</h3>
        <p class="text-xs text-[#A8A8AD] max-w-sm mx-auto">Your details and documents (Aadhaar & PAN) have been logged. Our dedicated financial team will contact you soon.</p>
        <button onclick="FinfitApp.closeModal(); FinfitApp.loadTab('customer-requests');" class="px-6 py-2.5 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">
          View My Applications
        </button>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  /* ==================== OTHER SECTIONS ==================== */

  async renderAdminUsers() {
    const res = await FinfitAPI.fetchUsers();
    const users = res.data.items || res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <h2 class="text-xl font-medium text-white">User & Role Management</h2>
        <div class="card-panel p-0 overflow-hidden">
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${users.map(u => `
              <div class="p-4 flex items-center justify-between">
                <div>
                  <div class="text-sm font-medium text-white">${u.name}</div>
                  <div class="text-xs text-[#6B6B70]">${u.email} • ${u.phone}</div>
                </div>
                <div class="flex items-center gap-3">
                  <span class="text-xs px-2.5 py-1 rounded-full font-bold bg-[#171719] text-[#6DA4F8]">${u.role}</span>
                  <button onclick="FinfitApp.openChangeRoleModal('${u.id}', '${u.role}')" class="px-3 py-1 bg-[#171719] border border-[rgba(255,255,255,0.06)] text-xs text-white rounded-lg">
                    Change Role
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  openChangeRoleModal(userId, currentRole) {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-lg font-bold text-white">Change User Role</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleChangeRoleSave(event, '${userId}')" class="space-y-3">
          <div>
            <label class="text-xs text-[#A8A8AD] block mb-1">Select Role</label>
            <select id="new-user-role" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none">
              <option value="CUSTOMER" ${currentRole === 'CUSTOMER' ? 'selected' : ''}>CUSTOMER</option>
              <option value="AGENT" ${currentRole === 'AGENT' ? 'selected' : ''}>AGENT</option>
              <option value="ADMIN" ${currentRole === 'ADMIN' ? 'selected' : ''}>ADMIN</option>
            </select>
          </div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Update Role</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleChangeRoleSave(e, userId) {
    e.preventDefault();
    const role = document.getElementById("new-user-role").value;
    await FinfitAPI.updateUserRole(userId, role);
    this.closeModal();
    this.showToast("User role updated successfully!", "success");
    this.renderAdminUsers();
  },

  async renderAdminKiosks() {
    const res = await FinfitAPI.fetchKiosks();
    const kiosks = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h2 class="text-xl font-medium text-white">Kiosks & Agent Network</h2>
          <button onclick="FinfitApp.openCreateKioskModal()" class="px-4 py-2 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Add Kiosk</button>
        </div>
        <div class="grid grid-cols-2 gap-4">
          ${kiosks.map(k => `
            <div class="card-panel p-5 space-y-2">
              <div class="text-sm font-bold text-white">${k.agentName}</div>
              <div class="text-xs text-[#A8A8AD]">${k.address}, ${k.city}</div>
              <div class="text-[10px] text-[#6B6B70] font-mono">Lat: ${k.latitude} • Lng: ${k.longitude}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  openCreateKioskModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-lg font-bold text-white">Create Kiosk</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleCreateKiosk(event)" class="space-y-3">
          <div><label class="text-xs text-[#A8A8AD] block mb-1">City</label><input type="text" id="kiosk-city" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" value="Mumbai" required /></div>
          <div><label class="text-xs text-[#A8A8AD] block mb-1">Address</label><input type="text" id="kiosk-address" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" value="Bandra Kurla Complex" required /></div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Save Kiosk</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateKiosk(e) {
    e.preventDefault();
    const city = document.getElementById("kiosk-city").value;
    const address = document.getElementById("kiosk-address").value;
    await FinfitAPI.createKiosk({ agentId: "usr_agent_01", city, address });
    this.closeModal();
    this.showToast("Kiosk created!", "success");
    this.renderAdminKiosks();
  },

  async renderAdminServices() {
    const res = await FinfitAPI.fetchServices();
    const services = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h2 class="text-xl font-medium text-white">Services Catalogue</h2>
          <button onclick="FinfitApp.openCreateServiceModal()" class="px-4 py-2 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Add Service</button>
        </div>
        <div class="grid grid-cols-2 gap-4">
          ${services.map(s => `
            <div class="card-panel p-5 space-y-3">
              <div class="flex justify-between items-start">
                <span class="text-[11px] px-2 py-0.5 rounded-full ${s.isActive ? 'bg-[#00B774]/20 text-[#4BB279]' : 'bg-[#DE4645]/20 text-[#DE4645]'} font-semibold">${s.isActive ? 'Active' : 'Inactive'}</span>
                <span class="text-lg font-bold text-white font-mono">₹${s.price || 1999}</span>
              </div>
              <h3 class="text-base font-medium text-white">${s.name}</h3>
              <p class="text-xs text-[#A8A8AD]">${s.description || 'Standard financial service offering.'}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  async renderAdminDocuments() {
    const res = await FinfitAPI.fetchDocumentTypes();
    const docTypes = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h2 class="text-xl font-medium text-white">Document Schemas & Dynamic Fields</h2>
          <button onclick="FinfitApp.openCreateDocumentTypeModal()" class="px-4 py-2 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Add Document Type</button>
        </div>
        <div class="grid grid-cols-3 gap-4">
          ${docTypes.map(d => `
            <div class="card-panel p-5 space-y-2">
              <div class="text-xs font-bold ${d.isRequired ? 'text-[#4BB279]' : 'text-[#A8A8AD]'}">${d.isRequired ? 'MANDATORY' : 'OPTIONAL'}</div>
              <h3 class="text-base font-medium text-white">${d.name}</h3>
              <p class="text-xs text-[#6B6B70]">${d.description}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  openCreateDocumentTypeModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-lg font-bold text-white">Add Document Schema Type</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleCreateDocumentType(event)" class="space-y-3">
          <div><label class="text-xs text-[#A8A8AD] block mb-1">Document Name</label><input type="text" id="doc-type-name" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" placeholder="e.g. Bank Statement" required /></div>
          <div><label class="text-xs text-[#A8A8AD] block mb-1">Description</label><textarea id="doc-type-desc" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" rows="2"></textarea></div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Save Schema</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateDocumentType(e) {
    e.preventDefault();
    const name = document.getElementById("doc-type-name").value;
    const description = document.getElementById("doc-type-desc").value;
    await FinfitAPI.createDocumentType({ name, description, isRequired: true });
    this.closeModal();
    this.showToast("Document schema added!", "success");
    this.renderAdminDocuments();
  },

  renderAdminOffers() {
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <h2 class="text-xl font-medium text-white">Taxes & Promotional Offers</h2>
        <div class="grid grid-cols-2 gap-4">
          <div class="card-panel p-5 space-y-3">
            <h3 class="text-sm font-bold text-white">Active Coupons</h3>
            <div class="p-3 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl flex justify-between items-center">
              <div><div class="font-mono font-bold text-[#6DA4F8]">FINFIT20</div><div class="text-xs text-[#6B6B70]">20% discount on all filings</div></div>
              <span class="text-xs font-bold text-[#4BB279]">20% OFF</span>
            </div>
          </div>
          <div class="card-panel p-5 space-y-3">
            <h3 class="text-sm font-bold text-white">GST Rates</h3>
            <div class="p-3 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl flex justify-between items-center">
              <span class="text-xs text-white">GST Standard Rate</span>
              <span class="font-mono font-bold text-[#A78BFA]">18.0%</span>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  async renderAdminWallet() {
    const res = await FinfitAPI.fetchCommissions();
    const commissions = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <h2 class="text-xl font-medium text-white">Agent Commissions & Wallet Payouts</h2>
        <div class="card-panel p-0 overflow-hidden">
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${commissions.map(c => `
              <div class="p-4 flex items-center justify-between">
                <div>
                  <div class="text-sm font-medium text-white">${c.agentName}</div>
                  <div class="text-xs text-[#6B6B70]">${c.role} AGENT • Request #${c.requestId}</div>
                </div>
                <div class="flex items-center gap-4">
                  <span class="text-sm font-bold text-[#4BB279] font-mono">₹${c.amount}</span>
                  <button onclick="FinfitApp.approveAgentPayout('usr_agent_01')" class="px-3 py-1 bg-[#00B774]/20 text-[#4BB279] rounded-lg text-xs font-semibold">
                    Approve Payout
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  /* ==================== AGENT WORKSTATION ==================== */

  async renderAgentWorkstation() {
    const res = await FinfitAPI.fetchAgentDashboard();
    const data = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <div class="card-panel p-6 bg-gradient-to-r from-[#111113] to-[#171719] flex justify-between items-center">
          <div>
            <span class="text-[11px] px-2.5 py-1 rounded-full bg-[#00B774]/20 text-[#4BB279] font-semibold uppercase">Active Kiosk</span>
            <h2 class="text-xl font-bold text-white mt-2">Delhi Connaught Place Kiosk (#kiosk_delhi_01)</h2>
            <p class="text-xs text-[#A8A8AD] mt-1">Connaught Place Financial Hub, Block C</p>
          </div>
          <button onclick="FinfitApp.loadTab('agent-new-request')" class="px-5 py-2.5 bg-white text-[#0A0A0A] rounded-full font-bold text-xs">
            File Client Application
          </button>
        </div>

        <div class="grid grid-cols-3 gap-4">
          <div class="card-panel p-5"><div class="text-xs text-[#6B6B70]">Referred Clients</div><div class="text-3xl font-bold text-white font-mono mt-1">${data.totalClients}</div></div>
          <div class="card-panel p-5"><div class="text-xs text-[#6B6B70]">Submitted Requests</div><div class="text-3xl font-bold text-white font-mono mt-1">${data.totalServiceRequests}</div></div>
          <div class="card-panel p-5"><div class="text-xs text-[#6B6B70]">Commission Balance</div><div class="text-3xl font-bold text-[#FB8222] font-mono mt-1">₹${(data.pendingEarnings || 3450).toLocaleString()}</div></div>
        </div>
      </div>
    `;
  },

  async renderAgentLeads() {
    const res = await FinfitAPI.fetchLeads();
    const leads = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h2 class="text-xl font-medium text-white">Walk-in Lead Pre-Registration</h2>
          <button onclick="FinfitApp.openPreRegisterLeadModal()" class="px-4 py-2 bg-white text-[#0A0A0A] font-semibold text-xs rounded-full">Pre-Register Lead</button>
        </div>
        <div class="card-panel p-0 overflow-hidden">
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${leads.map(l => `
              <div class="p-4 flex items-center justify-between">
                <div><div class="text-sm font-medium text-white">${l.clientName}</div><div class="text-xs text-[#6B6B70]">${l.clientPhone} • ${l.serviceInterest}</div></div>
                <span class="text-xs px-2.5 py-1 rounded-full font-semibold ${l.status === 'CLAIMED' ? 'bg-[#00B774]/20 text-[#4BB279]' : 'bg-[#FB8222]/20 text-[#FB8222]'}">${l.status}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  openPreRegisterLeadModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-lg font-bold text-white">Pre-Register Lead</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleLeadPreRegister(event)" class="space-y-3">
          <div><label class="text-xs text-[#A8A8AD] block mb-1">Client Name</label><input type="text" id="lead-name" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" required /></div>
          <div><label class="text-xs text-[#A8A8AD] block mb-1">Client Phone</label><input type="tel" id="lead-phone" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" required /></div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Save Walk-in Lead</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleLeadPreRegister(e) {
    e.preventDefault();
    const clientName = document.getElementById("lead-name").value;
    const clientPhone = document.getElementById("lead-phone").value;
    await FinfitAPI.createLead({ clientName, clientPhone });
    this.closeModal();
    this.showToast("Walk-in lead pre-registered successfully!", "success");
    this.renderAgentLeads();
  },

  async renderNewRequestForm() {
    const res = await FinfitAPI.fetchServices();
    const services = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="max-w-lg mx-auto card-panel p-6 space-y-4">
        <h2 class="text-xl font-bold text-white">File Client Application</h2>
        <form onsubmit="FinfitApp.handleNewRequestSubmit(event)" class="space-y-4">
          <div>
            <label class="text-xs text-[#A8A8AD] block mb-1">Select Service</label>
            <select id="req-service-id" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none">
              ${services.map(s => `<option value="${s.id}">${s.name} — ₹${s.price || 1999}</option>`).join('')}
            </select>
          </div>
          <div><label class="text-xs text-[#A8A8AD] block mb-1">Client Full Name</label><input type="text" id="req-client-name" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" required /></div>
          <div><label class="text-xs text-[#A8A8AD] block mb-1">Client Phone</label><input type="tel" id="req-client-phone" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" required /></div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Submit Application</button>
        </form>
      </div>
    `;
  },

  async handleNewRequestSubmit(e) {
    e.preventDefault();
    const serviceId = document.getElementById("req-service-id").value;
    await FinfitAPI.createRequest({ serviceId });
    this.showToast("Client application submitted!", "success");
    if (this.activeRole === "AGENT") this.loadTab("agent-workstation");
  },

  async renderAgentWallet() {
    const res = await FinfitAPI.fetchCommissions();
    const commissions = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="card-panel p-6 flex justify-between items-center">
          <div>
            <div class="text-xs text-[#6B6B70]">Available Wallet Balance</div>
            <div class="text-3xl font-bold text-[#FB8222] font-mono mt-1">₹3,450.00</div>
          </div>
          <button onclick="FinfitApp.openWithdrawalModal()" class="px-5 py-2.5 bg-white text-[#0A0A0A] rounded-full font-bold text-xs">
            Withdraw to Bank Account
          </button>
        </div>
        <div class="card-panel p-0 overflow-hidden">
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${commissions.map(c => `
              <div class="p-4 flex items-center justify-between">
                <div><div class="text-sm font-medium text-white">Commission #${c.id}</div><div class="text-xs text-[#6B6B70]">Request #${c.requestId} • ${c.role} AGENT</div></div>
                <div class="text-right"><div class="text-sm font-bold text-[#4BB279] font-mono">₹${c.amount}</div><div class="text-xs text-[#A8A8AD]">${c.status}</div></div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  openWithdrawalModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-lg font-bold text-white">Request Wallet Withdrawal</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleWithdrawalSubmit(event)" class="space-y-3">
          <div><label class="text-xs text-[#A8A8AD] block mb-1">Withdrawal Amount (₹)</label><input type="number" id="wdr-amount" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" value="3450" required /></div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Confirm Withdrawal</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleWithdrawalSubmit(e) {
    e.preventDefault();
    const amount = parseFloat(document.getElementById("wdr-amount").value);
    await FinfitAPI.requestWalletWithdrawal(amount);
    this.closeModal();
    this.showToast(`Withdrawal request of ₹${amount} submitted!`, "success");
    this.renderAgentWallet();
  },

  /* ==================== CUSTOMER PORTAL ==================== */

  async renderCustomerRequests() {
    const res = await FinfitAPI.fetchRequests();
    const requests = res.data.items || res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <h2 class="text-xl font-medium text-white">My Applications</h2>
        <div class="space-y-3">
          ${requests.map(r => `
            <div class="card-panel p-5 space-y-3">
              <div class="flex justify-between items-center">
                <div>
                  <div class="text-xs text-[#6B6B70]">Application #${r.id}</div>
                  <div class="text-base font-medium text-white">${r.serviceName}</div>
                </div>
                <span class="text-xs px-2.5 py-1 rounded-full font-semibold bg-[#171719] text-[#6DA4F8] border border-[rgba(255,255,255,0.06)]">${r.status}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  renderCustomerVault() {
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <h2 class="text-xl font-medium text-white">Deliverables Vault</h2>
        <div class="card-panel p-5 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <i class="fa-solid fa-file-pdf text-2xl text-[#DE4645]"></i>
            <div>
              <div class="text-sm font-medium text-white">GST Certificate of Registration (Form REG-06)</div>
              <div class="text-xs text-[#6B6B70]">Verified File • Issued 18 Jul 2026</div>
            </div>
          </div>
          <button onclick="FinfitApp.showToast('Downloading deliverable...', 'info')" class="px-4 py-2 bg-white text-[#0A0A0A] rounded-full font-bold text-xs">Download PDF</button>
        </div>
      </div>
    `;
  },

  /* ==================== UTILITY & MODALS ==================== */

  openCreateServiceModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-lg font-bold text-white">Add New Service</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleCreateService(event)" class="space-y-3">
          <div><label class="text-xs text-[#A8A8AD] block mb-1">Service Title</label><input type="text" id="new-srv-name" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" required /></div>
          <div><label class="text-xs text-[#A8A8AD] block mb-1">Price (₹)</label><input type="number" id="new-srv-price" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" required /></div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Save Service</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateService(e) {
    e.preventDefault();
    const name = document.getElementById("new-srv-name").value;
    const price = parseFloat(document.getElementById("new-srv-price").value);
    await FinfitAPI.createService({ name, price });
    this.closeModal();
    this.showToast("New service created!", "success");
    this.loadTab("admin-services");
  },

  openReviewDocumentModal(docId) {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-lg font-bold text-white">Review Document</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <div class="space-y-3">
          <div><label class="text-xs text-[#A8A8AD] block mb-1">Review Note</label><textarea id="review-note-input" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" rows="2" placeholder="Note..."></textarea></div>
          <div class="flex gap-2">
            <button onclick="FinfitApp.submitDocumentReview('${docId}', 'APPROVED')" class="flex-1 py-2.5 bg-[#00B774] text-white font-bold text-xs rounded-full">Approve Document</button>
            <button onclick="FinfitApp.submitDocumentReview('${docId}', 'REJECTED')" class="flex-1 py-2.5 bg-[#DE4645] text-white font-bold text-xs rounded-full">Reject Document</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async submitDocumentReview(docId, status) {
    const note = document.getElementById("review-note-input").value;
    await FinfitAPI.reviewDocument(docId, status, note);
    this.closeModal();
    this.showToast(`Document status updated to ${status}!`, "success");
    this.renderRequestDetail();
  },

  approveAgentPayout(agentId) {
    this.showToast(`Approved payout for agent ${agentId}!`, "success");
  },

  closeModal() {
    const backdrop = document.getElementById("modal-backdrop");
    if (backdrop) backdrop.classList.add("opacity-0", "pointer-events-none");
  },

  setupCommandPalette() {
    const list = document.getElementById("cmd-list");
    if (!list) return;

    const commands = [
      { label: "Dashboard Overview", role: "ADMIN", tab: "admin-overview" },
      { label: "Service Requests Manager", role: "ADMIN", tab: "admin-requests" },
      { label: "Customer Directory & Documents", role: "ADMIN", tab: "admin-customers" },
      { label: "Kiosk Workstation", role: "AGENT", tab: "agent-workstation" },
      { label: "Submit Client Application", role: "AGENT", tab: "agent-new-request" },
      { label: "Services Marketplace", role: "CUSTOMER", tab: "customer-portal" }
    ];

    list.innerHTML = commands.map(c => `
      <div onclick="FinfitApp.executeCommand('${c.role}', '${c.tab}')" class="p-2.5 hover:bg-[#171719] rounded-xl flex items-center justify-between text-xs text-[#A8A8AD] cursor-pointer">
        <span class="text-white">${c.label}</span>
        <span class="font-mono text-[10px] bg-[#171719] px-2 py-0.5 rounded text-[#6B6B70]">${c.role}</span>
      </div>
    `).join('');
  },

  executeCommand(role, tab) {
    FinfitAnimations.toggleCommandMenu(false);
    document.getElementById("role-selector").value = role;
    this.switchRole(role);
    this.loadTab(tab);
  },

  showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `
      <i class="fa-solid ${type === 'success' ? 'fa-circle-check text-[#4BB279]' : 'fa-circle-info text-[#6DA4F8]'} text-sm"></i>
      <span>${message}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      setTimeout(() => toast.remove(), 200);
    }, 2800);
  }
};
