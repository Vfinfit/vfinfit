/**
 * FinFit Dashboard Main Application Logic (design.md Specification)
 * Neo-Dark Glass Analytics & Multi-Role Platform (Admin, Agent, Customer)
 */

document.addEventListener("DOMContentLoaded", () => {
  FinfitApp.init();
});

const FinfitApp = {
  activeRole: "ADMIN",
  activeTab: "overview",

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
        { id: "admin-overview", icon: "fa-chart-pie", label: "Overview" },
        { id: "admin-services", icon: "fa-cubes", label: "Services" },
        { id: "admin-documents", icon: "fa-file-lines", label: "Schemas" },
        { id: "admin-requests", icon: "fa-list-check", label: "Requests" },
        { id: "admin-agents", icon: "fa-users", label: "Agents" }
      ];
    } else if (this.activeRole === "AGENT") {
      items = [
        { id: "agent-workstation", icon: "fa-store", label: "Workstation" },
        { id: "agent-leads", icon: "fa-user-plus", label: "Leads" },
        { id: "agent-new-request", icon: "fa-paper-plane", label: "File Application" },
        { id: "agent-wallet", icon: "fa-wallet", label: "Wallet" }
      ];
    } else if (this.activeRole === "CUSTOMER") {
      items = [
        { id: "customer-portal", icon: "fa-bag-shopping", label: "Marketplace" },
        { id: "customer-requests", icon: "fa-clock-rotate-left", label: "Applications" },
        { id: "customer-vault", icon: "fa-vault", label: "Deliverables" }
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
        'admin-overview': 'Overview',
        'admin-services': 'Service Catalog',
        'admin-documents': 'Document Schemas',
        'admin-requests': 'Invoices & Requests',
        'admin-agents': 'Agent Leaderboard',
        'agent-workstation': 'Kiosk Workstation',
        'agent-leads': 'Walk-in Leads',
        'agent-new-request': 'Client Application',
        'agent-wallet': 'Commission Wallet',
        'customer-portal': 'Marketplace',
        'customer-requests': 'My Applications',
        'customer-vault': 'Deliverables Vault'
      };
      headerTitle.innerText = titles[tabId] || 'Dashboard';
    }

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="p-12 text-center text-[#6B6B70]"><i class="fa-solid fa-circle-notch fa-spin text-2xl"></i></div>`;

    if (tabId === "admin-overview") await this.renderAdminOverview();
    else if (tabId === "admin-services") await this.renderAdminServices();
    else if (tabId === "admin-documents") await this.renderAdminDocuments();
    else if (tabId === "admin-requests") await this.renderAdminRequests();
    else if (tabId === "admin-agents") await this.renderAdminAgents();
    else if (tabId === "agent-workstation") await this.renderAgentWorkstation();
    else if (tabId === "agent-leads") await this.renderAgentLeads();
    else if (tabId === "agent-new-request") await this.renderNewRequestForm();
    else if (tabId === "agent-wallet") await this.renderAgentWallet();
    else if (tabId === "customer-portal") await this.renderCustomerMarketplace();
    else if (tabId === "customer-requests") await this.renderCustomerRequests();
    else if (tabId === "customer-vault") await this.renderCustomerVault();

    FinfitAnimations.animateStagger();
  },

  /* ==================== ADMIN EXECUTIVE OVERVIEW (design.md Spec) ==================== */

  async renderAdminOverview() {
    const res = await FinfitAPI.fetchAdminDashboard();
    const data = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <!-- Row 1: Primary Bar Chart (Left) & Calendar (Right) -->
      <div class="grid-row-1">
        
        <!-- Left: Revenue Bar Chart Card -->
        <div class="card-panel">
          <div class="card-header">
            <h2 class="card-title">Revenue</h2>
            
            <!-- Segmented Control Time Switcher (design.md §6.2) -->
            <div class="segmented-control">
              <button class="segmented-item">Weekly</button>
              <button class="segmented-item active">Monthly</button>
              <button class="segmented-item">Yearly</button>
              <button class="segmented-item">Range</button>
            </div>
          </div>

          <!-- Hero Metric Block (design.md §6.3) -->
          <div class="hero-metric-row">
            <span class="hero-currency">₹</span>
            <span id="hero-revenue-val" class="hero-number tabular-nums">28,165</span>
            <div class="delta-badge">
              <span>▲</span>
              <span>8.3%</span>
            </div>
            <span class="delta-comparison">vs 24,280 last period</span>
          </div>

          <!-- Bar Chart Container (design.md §6.4) -->
          <div class="bar-chart-container">
            <!-- Jan (Hatched Inactive + Cap Marker) -->
            <div class="bar-col">
              <div class="bar-wrapper" style="height: 65%;">
                <div class="bar-cap-marker"></div>
                <div class="bar-inactive hatch" style="height: 100%;"></div>
              </div>
              <span class="bar-label">Jan</span>
            </div>

            <!-- Feb (Hatched Inactive + Cap Marker) -->
            <div class="bar-col">
              <div class="bar-wrapper" style="height: 75%;">
                <div class="bar-cap-marker"></div>
                <div class="bar-inactive hatch" style="height: 100%;"></div>
              </div>
              <span class="bar-label">Feb</span>
            </div>

            <!-- Mar (ACTIVE BLUE BAR - Single Focal Accent) -->
            <div class="bar-col">
              <div class="bar-wrapper" style="height: 90%;">
                <div class="bar-tooltip">▲ ₹28,165</div>
                <div class="bar-active" style="height: 100%;">
                  <span class="bar-active-val font-mono">28.1k</span>
                </div>
              </div>
              <span class="bar-label" style="color: var(--text-primary); font-weight: 600;">Mar</span>
            </div>

            <!-- Apr (Hatched Inactive + Cap Marker) -->
            <div class="bar-col">
              <div class="bar-wrapper" style="height: 55%;">
                <div class="bar-cap-marker"></div>
                <div class="bar-inactive hatch" style="height: 100%;"></div>
              </div>
              <span class="bar-label">Apr</span>
            </div>

            <!-- May (Hatched Inactive + Cap Marker) -->
            <div class="bar-col">
              <div class="bar-wrapper" style="height: 70%;">
                <div class="bar-cap-marker"></div>
                <div class="bar-inactive hatch" style="height: 100%;"></div>
              </div>
              <span class="bar-label">May</span>
            </div>

            <!-- Jun (Hatched Inactive + Cap Marker) -->
            <div class="bar-col">
              <div class="bar-wrapper" style="height: 80%;">
                <div class="bar-cap-marker"></div>
                <div class="bar-inactive hatch" style="height: 100%;"></div>
              </div>
              <span class="bar-label">Jun</span>
            </div>
          </div>
        </div>

        <!-- Right: Calendar Card (design.md §6.5) -->
        <div class="card-panel">
          <div class="calendar-nav">
            <button class="w-7 h-7 rounded-full bg-[#171719] flex items-center justify-center text-[#6B6B70] text-xs hover:text-white"><i class="fa-solid fa-chevron-left"></i></button>
            <span class="calendar-month">March 2026</span>
            <button class="w-7 h-7 rounded-full bg-[#171719] flex items-center justify-center text-[#6B6B70] text-xs hover:text-white"><i class="fa-solid fa-chevron-right"></i></button>
          </div>

          <div class="calendar-grid">
            <div class="weekday-head">S</div><div class="weekday-head">M</div><div class="weekday-head">T</div><div class="weekday-head">W</div><div class="weekday-head">T</div><div class="weekday-head">F</div><div class="weekday-head">S</div>

            <!-- Out of month hatched cell -->
            <div class="date-cell hatch"></div>
            <div class="date-cell hatch"></div>

            <!-- Days 1 - 17 -->
            ${Array.from({length: 17}, (_, i) => `<div class="date-cell">${i + 1}</div>`).join('')}

            <!-- Selected Date (18th) - Blue with Dot Indicator -->
            <div class="date-cell selected font-bold">18</div>

            <!-- Days 19 - 31 -->
            ${Array.from({length: 13}, (_, i) => `<div class="date-cell">${i + 19}</div>`).join('')}
          </div>

          <!-- Calendar Footer Stat Pill -->
          <div class="calendar-stat-pill">
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-[10px] bg-[#1E1E20] flex items-center justify-center text-[#6DA4F8]">
                <i class="fa-solid fa-wallet text-sm"></i>
              </div>
              <div>
                <div class="text-[11px] text-[#6B6B70]">Pending Payouts</div>
                <div class="text-xl font-bold text-white font-mono leading-none mt-0.5">₹14,200</div>
              </div>
            </div>
            <span class="text-xs font-bold text-[#4BB279]">▲ 12%</span>
          </div>
        </div>
      </div>

      <!-- Row 2: AI Summary (Left), Distribution (Middle), Invoices (Right) -->
      <div class="grid-row-2">

        <!-- AI Assistant Card (design.md §6.6) -->
        <div class="card-panel">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <i class="fa-solid fa-sparkles text-[#6DA4F8]"></i>
              <h3 class="card-title">AI Summary</h3>
            </div>
            <button class="w-7 h-7 rounded-full bg-[#1E1E20] text-[#6B6B70] hover:text-white flex items-center justify-center text-xs"><i class="fa-solid fa-[#6B6B70] fa-minus"></i></button>
          </div>

          <p class="ai-paragraph">
            Financial activity this period remains stable. Revenue shows expected seasonal variation, spending is balanced across key categories. No unusual patterns detected.
            <a href="#" onclick="return false;" class="text-[#5B93F0] font-medium ml-1">Read more</a>
          </p>

          <div class="ai-stat-grid">
            <div class="ai-stat-tile">
              <div class="text-xs text-[#A8A8AD]">Completed Filings</div>
              <div class="text-2xl font-bold text-white font-mono mt-1">112 <span class="text-xs font-normal text-[#4BB279]">▲ 8%</span></div>
            </div>
            <div class="ai-stat-tile">
              <div class="text-xs text-[#A8A8AD]">Active Kiosks</div>
              <div class="text-2xl font-bold text-white font-mono mt-1">28 <span class="text-xs font-normal text-[#FB8222]">Stable</span></div>
            </div>
          </div>

          <div class="ai-input-bar">
            <input type="text" placeholder="Ask me anything..." />
            <i class="fa-solid fa-paper-plane text-xs text-[#A8A8AD] cursor-pointer"></i>
          </div>
        </div>

        <!-- Donut / Distribution Card (design.md §6.7) -->
        <div class="card-panel">
          <div class="card-header">
            <h3 class="card-title">Distribution</h3>
            <div class="text-xs text-[#A8A8AD] bg-[#171719] px-3 py-1.5 rounded-full border border-[rgba(255,255,255,0.06)] cursor-pointer">Category ⌄</div>
          </div>

          <div class="donut-layout relative">
            <div class="relative w-36 h-36 mx-auto flex items-center justify-center">
              <svg width="140" height="140" viewBox="0 0 42 42" class="transform -rotate-90">
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#171719" stroke-width="5"></circle>
                <!-- Segment 1: Tax (#FB8222) -->
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#FB8222" stroke-width="5" stroke-dasharray="35 65" stroke-dashoffset="0"></circle>
                <!-- Segment 2: GST (#00B774) -->
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#00B774" stroke-width="5" stroke-dasharray="25 75" stroke-dashoffset="-35"></circle>
                <!-- Segment 3: Inc (#E2B621) -->
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#E2B621" stroke-width="5" stroke-dasharray="20 80" stroke-dashoffset="-60"></circle>
                <!-- Segment 4: Audit (#76AAFF) -->
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#76AAFF" stroke-width="5" stroke-dasharray="20 80" stroke-dashoffset="-80"></circle>
              </svg>

              <div class="donut-center-text">
                <div class="text-base font-bold text-white font-mono">128.4k</div>
                <div class="text-[10px] text-[#6B6B70]">Total</div>
              </div>
            </div>

            <div class="legend-stack">
              <div class="legend-row"><span class="legend-dot" style="background:#FB8222;"></span> Tax Filing (35%)</div>
              <div class="legend-row"><span class="legend-dot" style="background:#00B774;"></span> GST Returns (25%)</div>
              <div class="legend-row"><span class="legend-dot" style="background:#E2B621;"></span> Incorporation (20%)</div>
              <div class="legend-row"><span class="legend-dot" style="background:#76AAFF;"></span> Audit Statement (20%)</div>
            </div>
          </div>

          <div class="insight-footer">
            <i class="fa-solid fa-chart-pie text-[#6B6B70]"></i>
            <span>Most revenue comes from Income Tax and GST returns this period.</span>
          </div>
        </div>

        <!-- Invoices & Score Meter Panel (design.md §6.8) -->
        <div class="card-panel">
          <div class="card-header">
            <h3 class="card-title">Invoices</h3>
            <button onclick="FinfitApp.openCreateServiceModal()" class="w-7 h-7 rounded-full bg-[#1E1E20] text-[#A8A8AD] hover:text-white flex items-center justify-center text-xs"><i class="fa-solid fa-plus"></i></button>
          </div>

          <!-- Score Tick Meter Strip -->
          <div class="meter-strip">
            <span class="text-[11.5px] text-[#A8A8AD]">Platform Health Score</span>
            <div class="tick-meter">
              ${Array.from({length: 24}, (_, i) => `<div class="tick-bar ${i < 18 ? 'active' : ''}"></div>`).join('')}
            </div>
            <span class="text-xs font-bold text-white font-mono">84/100</span>
          </div>

          <!-- List Rows -->
          <div class="space-y-1 overflow-hidden">
            <div class="list-row">
              <div>
                <div class="text-[12.5px] text-[#A8A8AD]">20 Jul</div>
                <div class="text-[11px] text-[#6B6B70]">in 2 days</div>
              </div>
              <div class="text-[11.5px] text-[#A8A8AD]"><span class="status-dot" style="background:#00B774;"></span>Paid</div>
              <div class="text-[12.5px] text-[#A8A8AD]">Rahul Sharma</div>
              <div class="text-[12.5px] font-medium text-white font-mono text-right">₹1,469</div>
            </div>

            <div class="list-row">
              <div>
                <div class="text-[12.5px] text-[#A8A8AD]">18 Jul</div>
                <div class="text-[11px] text-[#6B6B70]">1 week ago</div>
              </div>
              <div class="text-[11.5px] text-[#A8A8AD]"><span class="status-dot" style="background:#00B774;"></span>Paid</div>
              <div class="text-[12.5px] text-[#A8A8AD]">Priya Malhotra</div>
              <div class="text-[12.5px] font-medium text-white font-mono text-right">₹3,538</div>
            </div>

            <div class="list-row">
              <div>
                <div class="text-[12.5px] text-[#A8A8AD]">22 Jul</div>
                <div class="text-[11px] text-[#6B6B70]">Today</div>
              </div>
              <div class="text-[11.5px] text-[#A8A8AD]"><span class="status-dot" style="background:#FB8222;"></span>Pending</div>
              <div class="text-[12.5px] text-[#A8A8AD]">Vikram Mehta</div>
              <div class="text-[12.5px] font-medium text-white font-mono text-right">₹7,839</div>
            </div>
          </div>

          <div class="mt-auto pt-3">
            <a href="#" onclick="FinfitApp.loadTab('admin-requests'); return false;" class="text-[12px] text-[#A8A8AD] hover:text-white font-medium flex items-center gap-1.5">
              View all invoices <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
            </a>
          </div>
        </div>

      </div>
    `;

    FinfitAnimations.animateCounter("hero-revenue-val", 28165);
  },

  async renderAdminServices() {
    const res = await FinfitAPI.fetchServices();
    const services = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <div>
            <h2 class="text-xl font-medium text-white">Service Catalog & Pricing</h2>
            <p class="text-xs text-[#6B6B70]">Manage active financial offerings.</p>
          </div>
          <button onclick="FinfitApp.openCreateServiceModal()" class="px-4 py-2 bg-white text-[#0A0A0A] font-semibold text-xs rounded-full hover:bg-gray-200">
            <i class="fa-solid fa-plus mr-1"></i> Add Service
          </button>
        </div>

        <div class="grid grid-cols-2 gap-4">
          ${services.map(s => `
            <div class="card-panel p-5 space-y-3">
              <div class="flex justify-between items-start">
                <span class="text-[11px] px-2 py-0.5 rounded-full ${s.isActive ? 'bg-[#00B774]/20 text-[#4BB279]' : 'bg-[#DE4645]/20 text-[#DE4645]'} font-semibold">
                  ${s.isActive ? 'Active' : 'Inactive'}
                </span>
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

  async renderAdminRequests() {
    const res = await FinfitAPI.fetchRequests();
    const requests = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <h2 class="text-xl font-medium text-white">All Client Service Requests</h2>
        
        <div class="card-panel p-0 overflow-hidden">
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${requests.map(r => `
              <div class="p-4 flex items-center justify-between hover:bg-[#171719]">
                <div>
                  <div class="text-sm font-medium text-white">#${r.id} — ${r.customerName}</div>
                  <div class="text-xs text-[#6B6B70]">${r.serviceName} • ${r.customerPhone}</div>
                </div>
                <div class="flex items-center gap-4">
                  <span class="text-xs px-2.5 py-1 rounded-full font-semibold bg-[#171719] text-[#A8A8AD] border border-[rgba(255,255,255,0.06)]">${r.status}</span>
                  <span class="text-sm font-bold text-white font-mono">₹${(r.totalAmount || r.amount).toLocaleString()}</span>
                  <button onclick="FinfitApp.openProcessRequestModal('${r.id}')" class="px-3 py-1 bg-[#6DA4F8]/20 text-[#6DA4F8] hover:bg-[#6DA4F8]/30 rounded-lg text-xs font-semibold">
                    Process
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  async renderAdminAgents() {
    const res = await FinfitAPI.fetchAgentAnalytics();
    const leaderboard = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <h2 class="text-xl font-medium text-white">Agent Leaderboard & Commission Payouts</h2>
        <div class="card-panel p-0 overflow-hidden">
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${leaderboard.map(a => `
              <div class="p-4 flex items-center justify-between hover:bg-[#171719]">
                <div>
                  <div class="text-sm font-medium text-white">${a.agentName}</div>
                  <div class="text-xs text-[#6B6B70]">${a.agentId} • ${a.leads} Leads Generated</div>
                </div>
                <div class="flex items-center gap-6">
                  <div>
                    <div class="text-[10px] text-[#6B6B70]">Total Earned</div>
                    <div class="text-sm font-bold text-[#6DA4F8] font-mono">₹${a.totalEarned.toLocaleString()}</div>
                  </div>
                  <div>
                    <div class="text-[10px] text-[#6B6B70]">Pending Payout</div>
                    <div class="text-sm font-bold text-[#FB8222] font-mono">₹${a.pendingEarnings.toLocaleString()}</div>
                  </div>
                  <button onclick="FinfitApp.approveAgentPayout('${a.agentId}')" class="px-3 py-1 bg-[#00B774]/20 text-[#4BB279] hover:bg-[#00B774]/30 rounded-lg text-xs font-semibold">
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

  renderAdminDocuments() {
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <h2 class="text-xl font-medium text-white">Dynamic Document Schemas</h2>
        <div class="grid grid-cols-3 gap-4">
          <div class="card-panel p-5">
            <div class="text-xs text-[#4BB279] font-bold uppercase">Mandatory</div>
            <h3 class="text-base font-medium text-white mt-1">PAN Card Document</h3>
            <p class="text-xs text-[#6B6B70] mt-2">Requires Tax ID string & front scan.</p>
          </div>
          <div class="card-panel p-5">
            <div class="text-xs text-[#4BB279] font-bold uppercase">Mandatory</div>
            <h3 class="text-base font-medium text-white mt-1">Aadhaar Identity</h3>
            <p class="text-xs text-[#6B6B70] mt-2">12-digit UID & linked OTP.</p>
          </div>
          <div class="card-panel p-5">
            <div class="text-xs text-[#A8A8AD] font-bold uppercase">Optional</div>
            <h3 class="text-base font-medium text-white mt-1">Form 16 / Salary Proof</h3>
            <p class="text-xs text-[#6B6B70] mt-2">Gross salary & employer TAN.</p>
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
        <div class="card-panel p-6 bg-gradient-to-r from-[#111113] to-[#171719] border border-[rgba(255,255,255,0.06)] flex justify-between items-center">
          <div>
            <span class="text-[11px] px-2.5 py-1 rounded-full bg-[#00B774]/20 text-[#4BB279] font-semibold uppercase">Active Kiosk</span>
            <h2 class="text-xl font-bold text-white mt-2">Delhi Connaught Place Kiosk (#kiosk_delhi_01)</h2>
            <p class="text-xs text-[#A8A8AD] mt-1">Connaught Place Financial Hub, Block C</p>
          </div>
          <button onclick="FinfitApp.loadTab('agent-new-request')" class="px-5 py-2.5 bg-white text-[#0A0A0A] rounded-full font-bold text-xs hover:bg-gray-200">
            File Client Application
          </button>
        </div>

        <div class="grid grid-cols-3 gap-4">
          <div class="card-panel p-5">
            <div class="text-xs text-[#6B6B70]">Referred Clients</div>
            <div class="text-3xl font-bold text-white font-mono mt-1">${data.totalClients}</div>
          </div>
          <div class="card-panel p-5">
            <div class="text-xs text-[#6B6B70]">Submitted Requests</div>
            <div class="text-3xl font-bold text-white font-mono mt-1">${data.totalServiceRequests}</div>
          </div>
          <div class="card-panel p-5">
            <div class="text-xs text-[#6B6B70]">Commission Balance</div>
            <div class="text-3xl font-bold text-[#FB8222] font-mono mt-1">₹${(data.pendingEarnings || 3450).toLocaleString()}</div>
          </div>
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
                <div>
                  <div class="text-sm font-medium text-white">${l.clientName}</div>
                  <div class="text-xs text-[#6B6B70]">${l.clientPhone} • ${l.serviceInterest}</div>
                </div>
                <span class="text-xs px-2.5 py-1 rounded-full font-semibold ${l.status === 'CLAIMED' ? 'bg-[#00B774]/20 text-[#4BB279]' : 'bg-[#FB8222]/20 text-[#FB8222]'}">${l.status}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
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
          <div>
            <label class="text-xs text-[#A8A8AD] block mb-1">Client Full Name</label>
            <input type="text" id="req-client-name" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD] block mb-1">Client Phone Number</label>
            <input type="tel" id="req-client-phone" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" required />
          </div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200">
            Submit Application
          </button>
        </form>
      </div>
    `;
  },

  async renderAgentWallet() {
    const res = await FinfitAPI.fetchCommissions();
    const commissions = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="card-panel p-6 flex justify-between items-center">
          <div>
            <div class="text-xs text-[#6B6B70]">Wallet Balance</div>
            <div class="text-3xl font-bold text-[#FB8222] font-mono mt-1">₹3,450.00</div>
          </div>
          <button onclick="FinfitApp.openWithdrawalModal()" class="px-5 py-2.5 bg-white text-[#0A0A0A] rounded-full font-bold text-xs">
            Withdraw to Bank
          </button>
        </div>

        <div class="card-panel p-0 overflow-hidden">
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${commissions.map(c => `
              <div class="p-4 flex items-center justify-between">
                <div>
                  <div class="text-sm font-medium text-white">Commission #${c.id}</div>
                  <div class="text-xs text-[#6B6B70]">Request #${c.requestId} • ${c.role} AGENT</div>
                </div>
                <div class="text-right">
                  <div class="text-sm font-bold text-[#4BB279] font-mono">₹${c.amount}</div>
                  <div class="text-xs text-[#A8A8AD]">${c.status}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  /* ==================== CUSTOMER PORTAL ==================== */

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
                <div class="flex justify-between items-start">
                  <h3 class="text-lg font-medium text-white">${s.name}</h3>
                  <span class="text-xl font-bold text-[#6DA4F8] font-mono">₹${s.price || 1999}</span>
                </div>
                <p class="text-xs text-[#6B6B70] mt-2">${s.description || 'Professional financial compliance service.'}</p>
              </div>
              <button onclick="FinfitApp.openCheckoutModal('${s.id}', '${s.name}', ${s.price || 1999})" class="w-full py-2.5 bg-white text-[#0A0A0A] rounded-full font-bold text-xs hover:bg-gray-200">
                Apply Now
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  async renderCustomerRequests() {
    const res = await FinfitAPI.fetchRequests();
    const requests = res.data;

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
          <button onclick="FinfitApp.showToast('Downloading deliverable...', 'info')" class="px-4 py-2 bg-white text-[#0A0A0A] rounded-full font-bold text-xs">
            Download PDF
          </button>
        </div>
      </div>
    `;
  },

  /* ==================== MODALS ==================== */

  openCheckoutModal(serviceId, serviceName, price) {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-lg font-bold text-white">Checkout: ${serviceName}</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <div class="space-y-2 text-xs">
          <div class="flex justify-between text-[#A8A8AD]"><span>Base Fee</span><span class="font-mono">₹${price}</span></div>
          <div class="flex justify-between text-[#A8A8AD]"><span>GST (18%)</span><span class="font-mono">₹${(price * 0.18).toFixed(2)}</span></div>
          <div class="flex justify-between text-base font-bold text-white pt-2 border-t border-[rgba(255,255,255,0.06)]">
            <span>Total</span><span class="font-mono text-[#6DA4F8]">₹${(price * 1.18).toFixed(2)}</span>
          </div>
        </div>
        <button onclick="FinfitApp.processPayment('${serviceId}', ${price})" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">
          Pay & Submit
        </button>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async processPayment(serviceId, price) {
    await FinfitAPI.createRequest({ serviceId, amount: price });
    this.closeModal();
    this.showToast("Payment Successful! Application Submitted.", "success");
    if (this.activeRole === "CUSTOMER") this.loadTab("customer-requests");
  },

  openCreateServiceModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-lg font-bold text-white">Add New Service</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleCreateService(event)" class="space-y-3">
          <div>
            <label class="text-xs text-[#A8A8AD] block mb-1">Service Title</label>
            <input type="text" id="new-srv-name" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD] block mb-1">Price (₹)</label>
            <input type="number" id="new-srv-price" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white outline-none" required />
          </div>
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

  openPreRegisterLeadModal() {
    this.showToast("Pre-register lead form opened", "info");
  },

  openWithdrawalModal() {
    this.showToast("Withdrawal request of ₹3,450 submitted!", "success");
  },

  openProcessRequestModal(reqId) {
    this.showToast(`Request #${reqId} status updated to COMPLETED!`, "success");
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
      { label: "Overview Dashboard", role: "ADMIN", tab: "admin-overview" },
      { label: "Service Catalog", role: "ADMIN", tab: "admin-services" },
      { label: "Kiosk Workstation", role: "AGENT", tab: "agent-workstation" },
      { label: "Client Application", role: "AGENT", tab: "agent-new-request" },
      { label: "Marketplace", role: "CUSTOMER", tab: "customer-portal" }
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
