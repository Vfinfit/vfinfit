/**
 * FinFit Dashboard Main Application Logic
 * Integrates API data, Role Management (Admin, Agent, Customer), Dynamic Forms, Shopping Checkout, and UI rendering.
 */

document.addEventListener("DOMContentLoaded", () => {
  FinfitApp.init();
});

const FinfitApp = {
  activeRole: "ADMIN", // ADMIN, AGENT, CUSTOMER
  activeTab: "overview",
  chartInstance: null,

  init() {
    this.bindGlobalEvents();
    this.setupCommandPalette();
    this.switchRole("ADMIN");
  },

  bindGlobalEvents() {
    // Role switcher dropdown
    const roleSelector = document.getElementById("role-selector");
    if (roleSelector) {
      roleSelector.addEventListener("change", (e) => {
        this.switchRole(e.target.value);
      });
    }

    // Keyboard shortcuts (Ctrl+K or Cmd+K for Command Palette)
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

    // Update UI headers & sidebar links based on role
    const userRoleBadge = document.getElementById("user-role-badge");
    const userNameEl = document.getElementById("user-name-el");
    if (userRoleBadge) userRoleBadge.innerText = role;
    if (userNameEl) userNameEl.innerText = FinfitAPI.getCurrentUser().name;

    this.renderSidebar();
    
    // Default active tab per role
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
        { id: "admin-overview", label: "Executive Dashboard", icon: "fa-chart-pie" },
        { id: "admin-services", label: "Service Catalog & Pricing", icon: "fa-cubes" },
        { id: "admin-documents", label: "Dynamic Document Schemas", icon: "fa-file-code" },
        { id: "admin-offers", label: "Offers, Taxes & Rules", icon: "fa-tags" },
        { id: "admin-requests", label: "All Service Requests", icon: "fa-tasks" },
        { id: "admin-agents", label: "Agent Leaderboard & Payouts", icon: "fa-users-cog" }
      ];
    } else if (this.activeRole === "AGENT") {
      items = [
        { id: "agent-workstation", label: "Kiosk Workstation", icon: "fa-store" },
        { id: "agent-leads", label: "Lead Generation & Clients", icon: "fa-user-plus" },
        { id: "agent-new-request", label: "Submit Client Request", icon: "fa-paper-plane" },
        { id: "agent-wallet", label: "Commission Wallet", icon: "fa-wallet" }
      ];
    } else if (this.activeRole === "CUSTOMER") {
      items = [
        { id: "customer-portal", label: "Service Marketplace", icon: "fa-shopping-bag" },
        { id: "customer-requests", label: "My Applications & Status", icon: "fa-clock-rotate-left" },
        { id: "customer-vault", label: "Deliverables Vault", icon: "fa-vault" }
      ];
    }

    navContainer.innerHTML = items.map(item => `
      <button onclick="FinfitApp.loadTab('${item.id}')" class="sidebar-item ${this.activeTab === item.id ? 'active' : ''}">
        <i class="fa-solid ${item.icon} w-5"></i>
        <span>${item.label}</span>
      </button>
    `).join("");
  },

  async loadTab(tabId) {
    this.activeTab = tabId;
    this.renderSidebar();

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="p-8 text-center"><i class="fa-solid fa-circle-notch fa-spin text-3xl text-blue-500"></i></div>`;

    if (tabId === "admin-overview") await this.renderAdminOverview();
    else if (tabId === "admin-services") await this.renderAdminServices();
    else if (tabId === "admin-documents") await this.renderAdminDocuments();
    else if (tabId === "admin-offers") await this.renderAdminOffers();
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
    FinfitAnimations.initCardPhysics();
  },

  /* ==================== ADMIN VIEWS ==================== */

  async renderAdminOverview() {
    const res = await FinfitAPI.fetchAdminDashboard();
    const rev = await FinfitAPI.fetchRevenueAnalytics();
    const data = res.data;
    const revData = rev.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <!-- Metric Cards Grid -->
        <div class="bento-grid">
          <div class="bento-span-4 magic-card p-6 gsap-stagger">
            <div class="flex justify-between items-start mb-4">
              <div>
                <p class="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Platform Revenue</p>
                <h3 id="stat-revenue" class="text-3xl font-extrabold text-white mt-1 font-display">₹0</h3>
              </div>
              <span class="p-3 bg-blue-500/10 text-blue-400 rounded-xl"><i class="fa-solid fa-sack-dollar text-xl"></i></span>
            </div>
            <p class="text-xs text-emerald-400 font-medium"><i class="fa-solid fa-arrow-trend-up mr-1"></i> +24.8% from last month</p>
          </div>

          <div class="bento-span-4 magic-card p-6 gsap-stagger">
            <div class="flex justify-between items-start mb-4">
              <div>
                <p class="text-xs font-semibold text-gray-400 uppercase tracking-wider">Active Service Requests</p>
                <h3 id="stat-requests" class="text-3xl font-extrabold text-white mt-1 font-display">0</h3>
              </div>
              <span class="p-3 bg-purple-500/10 text-purple-400 rounded-xl"><i class="fa-solid fa-file-invoice text-xl"></i></span>
            </div>
            <p class="text-xs text-gray-400 font-medium">${data.serviceRequests.completed} Completed | ${data.serviceRequests.pending} Pending</p>
          </div>

          <div class="bento-span-4 magic-card p-6 gsap-stagger">
            <div class="flex justify-between items-start mb-4">
              <div>
                <p class="text-xs font-semibold text-gray-400 uppercase tracking-wider">Active Kiosks & Agents</p>
                <h3 id="stat-kiosks" class="text-3xl font-extrabold text-white mt-1 font-display">0</h3>
              </div>
              <span class="p-3 bg-amber-500/10 text-amber-400 rounded-xl"><i class="fa-solid fa-store text-xl"></i></span>
            </div>
            <p class="text-xs text-amber-400 font-medium">₹${data.pendingCommissionPayout.toLocaleString()} pending agent commissions</p>
          </div>
        </div>

        <!-- Charts Section -->
        <div class="bento-grid">
          <div class="bento-span-8 magic-card p-6 gsap-stagger">
            <h4 class="text-lg font-bold text-white mb-4 font-display flex items-center justify-between">
              <span>Revenue Distribution by Service</span>
              <span class="text-xs text-gray-400 font-normal">Real-time breakdown</span>
            </h4>
            <div class="h-64">
              <canvas id="revenueChart"></canvas>
            </div>
          </div>

          <div class="bento-span-4 magic-card p-6 gsap-stagger">
            <h4 class="text-lg font-bold text-white mb-4 font-display">Service Funnel</h4>
            <div class="space-y-4">
              <div>
                <div class="flex justify-between text-xs mb-1">
                  <span class="text-gray-400">Application Processing</span>
                  <span class="text-emerald-400 font-bold">88.5% Completion</span>
                </div>
                <div class="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div class="bg-emerald-500 h-full rounded-full" style="width: 88.5%"></div>
                </div>
              </div>
              <div>
                <div class="flex justify-between text-xs mb-1">
                  <span class="text-gray-400">Document Review Pass Rate</span>
                  <span class="text-blue-400 font-bold">94.2%</span>
                </div>
                <div class="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div class="bg-blue-500 h-full rounded-full" style="width: 94.2%"></div>
                </div>
              </div>
              <div>
                <div class="flex justify-between text-xs mb-1">
                  <span class="text-gray-400">Kiosk Lead Conversion</span>
                  <span class="text-amber-400 font-bold">72.0%</span>
                </div>
                <div class="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div class="bg-amber-500 h-full rounded-full" style="width: 72%"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Trigger GSAP Counters
    FinfitAnimations.animateCounter("stat-revenue", data.totalRevenue, "₹");
    FinfitAnimations.animateCounter("stat-requests", data.serviceRequests.total);
    FinfitAnimations.animateCounter("stat-kiosks", data.totalKiosks);

    // Initialize Chart.js
    setTimeout(() => {
      const ctx = document.getElementById("revenueChart");
      if (ctx) {
        if (this.chartInstance) this.chartInstance.destroy();
        this.chartInstance = new Chart(ctx, {
          type: "bar",
          data: {
            labels: revData.breakdown.map(b => b.serviceName),
            datasets: [{
              label: "Revenue (₹)",
              data: revData.breakdown.map(b => b.amount),
              backgroundColor: ["#3B82F6", "#8B5CF6", "#06B6D4"],
              borderRadius: 8
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { display: false }, ticks: { color: "#94A3B8" } },
              y: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { color: "#94A3B8" } }
            }
          }
        });
      }
    }, 100);
  },

  async renderAdminServices() {
    const res = await FinfitAPI.fetchServices();
    const services = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <div class="flex justify-between items-center gsap-stagger">
          <div>
            <h2 class="text-2xl font-bold text-white font-display">Service Catalog & Pricing</h2>
            <p class="text-sm text-gray-400">Configure financial services offered across all kiosks and customer portal.</p>
          </div>
          <button onclick="FinfitApp.openCreateServiceModal()" class="shimmer-btn">
            <i class="fa-solid fa-plus"></i>
            <span>Add New Service</span>
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          ${services.map(s => `
            <div class="magic-card p-6 gsap-stagger space-y-4">
              <div class="flex justify-between items-start">
                <div>
                  <span class="badge ${s.isActive ? 'badge-completed' : 'badge-rejected'}">${s.isActive ? 'Active' : 'Inactive'}</span>
                  <h3 class="text-lg font-bold text-white mt-2 font-display">${s.name}</h3>
                </div>
                <span class="text-xl font-extrabold text-blue-400 font-mono">₹${s.price || 1999}</span>
              </div>
              <p class="text-sm text-gray-300">${s.description || 'Standard financial service offering.'}</p>
              <div class="pt-4 border-t border-white/10 flex justify-between items-center text-xs text-gray-400">
                <span><i class="fa-solid fa-file-shield text-blue-400 mr-1"></i> Requires Documents</span>
                <button class="text-blue-400 hover:text-blue-300 font-semibold">Configure Pricing & Tax <i class="fa-solid fa-chevron-right ml-1"></i></button>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  },

  async renderAdminRequests() {
    const res = await FinfitAPI.fetchRequests();
    const requests = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <div class="flex justify-between items-center gsap-stagger">
          <div>
            <h2 class="text-2xl font-bold text-white font-display">All Service Applications</h2>
            <p class="text-sm text-gray-400">Manage client applications, review documents, and upload final deliverables.</p>
          </div>
        </div>

        <div class="data-table-container magic-card gsap-stagger">
          <table class="data-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Client Name</th>
                <th>Service Requested</th>
                <th>Status</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${requests.map(r => `
                <tr>
                  <td class="font-mono font-bold text-blue-400">#${r.id}</td>
                  <td>
                    <div class="font-semibold text-white">${r.customerName}</div>
                    <div class="text-xs text-gray-400">${r.customerPhone}</div>
                  </td>
                  <td>${r.serviceName}</td>
                  <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
                  <td class="font-mono">₹${(r.totalAmount || r.amount).toLocaleString()}</td>
                  <td class="text-xs text-gray-400">${new Date(r.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button onclick="FinfitApp.openProcessRequestModal('${r.id}')" class="px-3 py-1.5 bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 rounded-lg text-xs font-bold transition">
                      Process Request
                    </button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async renderAdminAgents() {
    const res = await FinfitAPI.fetchAgentAnalytics();
    const leaderboard = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <div class="flex justify-between items-center gsap-stagger">
          <div>
            <h2 class="text-2xl font-bold text-white font-display">Agent Leaderboard & Commission Payouts</h2>
            <p class="text-sm text-gray-400">Track kiosk performance, leads generated, and approve pending agent wallet withdrawals.</p>
          </div>
        </div>

        <div class="data-table-container magic-card gsap-stagger">
          <table class="data-table">
            <thead>
              <tr>
                <th>Agent / Kiosk</th>
                <th>Leads Generated</th>
                <th>Converted Clients</th>
                <th>Applications Filed</th>
                <th>Total Earned</th>
                <th>Pending Payout</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${leaderboard.map(a => `
                <tr>
                  <td>
                    <div class="font-bold text-white">${a.agentName}</div>
                    <div class="text-xs text-gray-400">${a.agentId}</div>
                  </td>
                  <td class="font-mono text-emerald-400">${a.leads}</td>
                  <td class="font-mono">${a.customers}</td>
                  <td class="font-mono">${a.requestCount}</td>
                  <td class="font-mono font-bold text-blue-400">₹${a.totalEarned.toLocaleString()}</td>
                  <td class="font-mono text-amber-400">₹${a.pendingEarnings.toLocaleString()}</td>
                  <td>
                    <button onclick="FinfitApp.approveAgentPayout('${a.agentId}')" class="px-3 py-1.5 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 rounded-lg text-xs font-bold transition">
                      Approve Payout
                    </button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderAdminDocuments() {
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <div class="flex justify-between items-center gsap-stagger">
          <div>
            <h2 class="text-2xl font-bold text-white font-display">Dynamic Document Schemas</h2>
            <p class="text-sm text-gray-400">Define dynamic document requirements and custom form fields for financial applications.</p>
          </div>
          <button onclick="FinfitApp.showToast('Document schema builder open', 'info')" class="shimmer-btn">
            <i class="fa-solid fa-plus"></i>
            <span>Create Document Type</span>
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div class="magic-card p-6 gsap-stagger space-y-3">
            <div class="flex justify-between items-center">
              <span class="badge badge-completed">Mandatory</span>
              <span class="text-xs font-mono text-gray-400">3 Fields</span>
            </div>
            <h3 class="text-lg font-bold text-white font-display">PAN Card Document</h3>
            <p class="text-xs text-gray-400">Requires Tax ID Number string and front image scan.</p>
          </div>

          <div class="magic-card p-6 gsap-stagger space-y-3">
            <div class="flex justify-between items-center">
              <span class="badge badge-completed">Mandatory</span>
              <span class="text-xs font-mono text-gray-400">2 Fields</span>
            </div>
            <h3 class="text-lg font-bold text-white font-display">Aadhaar Identity</h3>
            <p class="text-xs text-gray-400">Requires 12-digit UID and linked mobile OTP verification.</p>
          </div>

          <div class="magic-card p-6 gsap-stagger space-y-3">
            <div class="flex justify-between items-center">
              <span class="badge badge-in_review">Optional</span>
              <span class="text-xs font-mono text-gray-400">4 Fields</span>
            </div>
            <h3 class="text-lg font-bold text-white font-display">Form 16 / Salary Certificate</h3>
            <p class="text-xs text-gray-400">Gross salary, TAN number, and tax deducted breakdown.</p>
          </div>
        </div>
      </div>
    `;
  },

  renderAdminOffers() {
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <div class="flex justify-between items-center gsap-stagger">
          <div>
            <h2 class="text-2xl font-bold text-white font-display">Offers, Coupons & Tax Rules</h2>
            <p class="text-sm text-gray-400">Manage promotional discounts, GST tax rates, and agent referral incentive rules.</p>
          </div>
        </div>

        <div class="bento-grid">
          <div class="bento-span-6 magic-card p-6 gsap-stagger space-y-4">
            <h3 class="text-lg font-bold text-white font-display flex items-center justify-between">
              <span>Active Coupon Offers</span>
              <span class="badge badge-completed">2 Active</span>
            </h3>
            <div class="space-y-3">
              <div class="p-4 bg-slate-900/60 rounded-xl border border-white/10 flex justify-between items-center">
                <div>
                  <div class="font-mono font-bold text-blue-400 text-base">FINFIT20</div>
                  <div class="text-xs text-gray-400">20% discount on all filings</div>
                </div>
                <span class="text-sm font-bold text-emerald-400 font-mono">20% OFF</span>
              </div>
              <div class="p-4 bg-slate-900/60 rounded-xl border border-white/10 flex justify-between items-center">
                <div>
                  <div class="font-mono font-bold text-amber-400 text-base">AGENTFLAT500</div>
                  <div class="text-xs text-gray-400">Flat ₹500 discount for kiosk referrals</div>
                </div>
                <span class="text-sm font-bold text-emerald-400 font-mono">₹500 OFF</span>
              </div>
            </div>
          </div>

          <div class="bento-span-6 magic-card p-6 gsap-stagger space-y-4">
            <h3 class="text-lg font-bold text-white font-display">Tax Rules & GST</h3>
            <div class="p-4 bg-slate-900/60 rounded-xl border border-white/10 space-y-2">
              <div class="flex justify-between items-center">
                <span class="font-semibold text-white">GST (Goods & Services Tax)</span>
                <span class="font-mono font-bold text-purple-400">18.0%</span>
              </div>
              <p class="text-xs text-gray-400">Applied automatically at checkout to all financial consultancy services.</p>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  /* ==================== AGENT (KIOSK) VIEWS ==================== */

  async renderAgentWorkstation() {
    const res = await FinfitAPI.fetchAgentDashboard();
    const data = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <!-- Kiosk Header Card -->
        <div class="magic-card p-6 gsap-stagger bg-gradient-to-r from-blue-900/40 via-purple-900/20 to-slate-900">
          <div class="flex flex-col md:flex-row justify-between md:items-center gap-4">
            <div>
              <span class="badge badge-completed mb-2"><i class="fa-solid fa-location-dot mr-1"></i> Active Kiosk Hub</span>
              <h2 class="text-2xl font-extrabold text-white font-display">Delhi Connaught Place Kiosk (#kiosk_delhi_01)</h2>
              <p class="text-xs text-gray-300 mt-1"><i class="fa-solid fa-map-pin text-red-400 mr-1"></i> Connaught Place Financial Hub, Block C (28.6139° N, 77.2090° E)</p>
            </div>
            <button onclick="FinfitApp.loadTab('agent-new-request')" class="shimmer-btn">
              <i class="fa-solid fa-plus-circle"></i>
              <span>File Client Application</span>
            </button>
          </div>
        </div>

        <!-- Agent Stats Grid -->
        <div class="bento-grid">
          <div class="bento-span-4 magic-card p-6 gsap-stagger">
            <p class="text-xs text-gray-400 uppercase font-bold tracking-wider">Referred Clients</p>
            <h3 id="stat-agent-clients" class="text-3xl font-extrabold text-white mt-1 font-display">0</h3>
            <p class="text-xs text-emerald-400 mt-2">${data.linkedClients} Account Linked | ${data.pendingClients} Pending</p>
          </div>

          <div class="bento-span-4 magic-card p-6 gsap-stagger">
            <p class="text-xs text-gray-400 uppercase font-bold tracking-wider">Applications Submitted</p>
            <h3 id="stat-agent-requests" class="text-3xl font-extrabold text-white mt-1 font-display">0</h3>
            <p class="text-xs text-blue-400 mt-2">Filed through kiosk workstation</p>
          </div>

          <div class="bento-span-4 magic-card p-6 gsap-stagger">
            <p class="text-xs text-gray-400 uppercase font-bold tracking-wider">Commission Balance</p>
            <h3 id="stat-agent-earnings" class="text-3xl font-extrabold text-amber-400 mt-1 font-display">₹0</h3>
            <p class="text-xs text-gray-400 mt-2">Total Earned: ₹${(data.totalEarnings || 18900).toLocaleString()}</p>
          </div>
        </div>
      </div>
    `;

    FinfitAnimations.animateCounter("stat-agent-clients", data.totalClients);
    FinfitAnimations.animateCounter("stat-agent-requests", data.totalServiceRequests);
    FinfitAnimations.animateCounter("stat-agent-earnings", data.pendingEarnings, "₹");
  },

  async renderAgentLeads() {
    const res = await FinfitAPI.fetchLeads();
    const leads = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <div class="flex justify-between items-center gsap-stagger">
          <div>
            <h2 class="text-2xl font-bold text-white font-display">Kiosk Lead Pre-Registration</h2>
            <p class="text-sm text-gray-400">Register prospective walk-in clients at the kiosk. When they sign up, commissions auto-link to you.</p>
          </div>
          <button onclick="FinfitApp.openPreRegisterLeadModal()" class="shimmer-btn">
            <i class="fa-solid fa-user-plus"></i>
            <span>Pre-Register Walk-in Lead</span>
          </button>
        </div>

        <div class="data-table-container magic-card gsap-stagger">
          <table class="data-table">
            <thead>
              <tr>
                <th>Lead ID</th>
                <th>Client Name</th>
                <th>Phone Number</th>
                <th>Interested Service</th>
                <th>Status</th>
                <th>Created Date</th>
              </tr>
            </thead>
            <tbody>
              ${leads.map(l => `
                <tr>
                  <td class="font-mono text-blue-400 font-bold">${l.id}</td>
                  <td class="font-semibold text-white">${l.clientName}</td>
                  <td class="font-mono">${l.clientPhone}</td>
                  <td>${l.serviceInterest}</td>
                  <td><span class="badge ${l.status === 'CLAIMED' ? 'badge-completed' : 'badge-pending'}">${l.status}</span></td>
                  <td class="text-xs text-gray-400">${l.createdAt}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async renderNewRequestForm() {
    const res = await FinfitAPI.fetchServices();
    const services = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="max-w-2xl mx-auto magic-card p-8 gsap-stagger space-y-6">
        <div>
          <h2 class="text-2xl font-bold text-white font-display">Submit Application for Client</h2>
          <p class="text-sm text-gray-400">File a financial service request directly at the kiosk on behalf of a customer.</p>
        </div>

        <form onsubmit="FinfitApp.handleNewRequestSubmit(event)" class="space-y-4">
          <div class="form-group">
            <label class="form-label">Select Financial Service</label>
            <select id="req-service-id" class="form-select" required>
              ${services.map(s => `<option value="${s.id}">${s.name} — ₹${s.price || 1999}</option>`).join("")}
            </select>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="form-group">
              <label class="form-label">Client Full Name</label>
              <input type="text" id="req-client-name" class="form-input" placeholder="e.g. Ramesh Kumar" required />
            </div>

            <div class="form-group">
              <label class="form-label">Client Phone Number</label>
              <input type="tel" id="req-client-phone" class="form-input" placeholder="+91 9876543210" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">PAN Number (Field Verification)</label>
            <input type="text" class="form-input font-mono uppercase" placeholder="ABCDE1234F" required />
          </div>

          <div class="form-group">
            <label class="form-label">Upload Client Document (PDF / Image)</label>
            <input type="file" class="form-input" required />
          </div>

          <button type="submit" class="shimmer-btn w-full py-3 mt-4">
            <i class="fa-solid fa-paper-plane mr-2"></i> Submit Client Request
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
      <div class="space-y-6">
        <div class="magic-card p-6 gsap-stagger bg-gradient-to-r from-slate-900 to-purple-950 flex justify-between items-center">
          <div>
            <p class="text-xs font-semibold text-gray-400 uppercase">Available Wallet Balance</p>
            <h2 class="text-3xl font-extrabold text-amber-400 font-display mt-1">₹3,450.00</h2>
          </div>
          <button onclick="FinfitApp.openWithdrawalModal()" class="shimmer-btn">
            <i class="fa-solid fa-arrow-up-from-bracket"></i>
            <span>Withdraw to Bank Account</span>
          </button>
        </div>

        <div class="data-table-container magic-card gsap-stagger">
          <table class="data-table">
            <thead>
              <tr>
                <th>Commission ID</th>
                <th>Request ID</th>
                <th>Commission Role</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              ${commissions.map(c => `
                <tr>
                  <td class="font-mono text-blue-400 font-bold">${c.id}</td>
                  <td class="font-mono">#${c.requestId}</td>
                  <td><span class="badge badge-in_review">${c.role} AGENT</span></td>
                  <td class="font-mono font-bold text-emerald-400">₹${c.amount}</td>
                  <td><span class="badge ${c.status === 'PAID' ? 'badge-completed' : 'badge-pending'}">${c.status}</span></td>
                  <td class="text-xs text-gray-400">${c.createdAt}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  /* ==================== CUSTOMER PORTAL VIEWS ==================== */

  async renderCustomerMarketplace() {
    const res = await FinfitAPI.fetchServices();
    const services = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <!-- Hero Header -->
        <div class="magic-card p-8 gsap-stagger bg-gradient-to-r from-blue-900/30 via-slate-900 to-purple-900/30 text-center space-y-3">
          <span class="badge badge-in_review"><i class="fa-solid fa-sparkles mr-1"></i> FinFit Financial Marketplace</span>
          <h2 class="text-3xl font-extrabold text-white font-display">Instant Financial & Tax Solutions</h2>
          <p class="text-sm text-gray-300 max-w-xl mx-auto">Get your Income Tax Filing, GST Returns, and Company Incorporation done by certified professionals with 100% compliance guarantee.</p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          ${services.map(s => `
            <div class="magic-card p-6 gsap-stagger flex flex-col justify-between space-y-4">
              <div>
                <div class="flex justify-between items-start">
                  <h3 class="text-xl font-bold text-white font-display">${s.name}</h3>
                  <span class="text-2xl font-extrabold text-blue-400 font-mono">₹${s.price || 1999}</span>
                </div>
                <p class="text-sm text-gray-400 mt-2">${s.description || 'Professional financial compliance service.'}</p>
              </div>

              <div class="pt-4 border-t border-white/10 flex justify-between items-center">
                <span class="text-xs text-emerald-400 font-medium"><i class="fa-solid fa-shield-check mr-1"></i> 100% Tax Guarantee</span>
                <button onclick="FinfitApp.openCheckoutModal('${s.id}', '${s.name}', ${s.price || 1999})" class="shimmer-btn text-xs py-2 px-4">
                  <span>Apply Now</span>
                  <i class="fa-solid fa-arrow-right text-xs"></i>
                </button>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  },

  async renderCustomerRequests() {
    const res = await FinfitAPI.fetchRequests();
    const requests = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <div class="flex justify-between items-center gsap-stagger">
          <div>
            <h2 class="text-2xl font-bold text-white font-display">My Financial Applications</h2>
            <p class="text-sm text-gray-400">Track real-time status of your filings and document reviews.</p>
          </div>
        </div>

        <div class="space-y-4">
          ${requests.map(r => `
            <div class="magic-card p-6 gsap-stagger space-y-4">
              <div class="flex justify-between items-start">
                <div>
                  <span class="font-mono text-xs text-gray-400">Application #${r.id}</span>
                  <h3 class="text-lg font-bold text-white font-display">${r.serviceName}</h3>
                </div>
                <span class="badge badge-${r.status.toLowerCase()}">${r.status}</span>
              </div>

              <!-- Multi-step Timeline Tracker -->
              <div class="grid grid-cols-4 gap-2 pt-2">
                <div class="text-center">
                  <div class="h-1.5 rounded-full ${['PENDING','IN_REVIEW','PROCESSING','COMPLETED'].includes(r.status) ? 'bg-blue-500' : 'bg-slate-800'} mb-1"></div>
                  <span class="text-[10px] text-gray-400">Submitted</span>
                </div>
                <div class="text-center">
                  <div class="h-1.5 rounded-full ${['IN_REVIEW','PROCESSING','COMPLETED'].includes(r.status) ? 'bg-blue-500' : 'bg-slate-800'} mb-1"></div>
                  <span class="text-[10px] text-gray-400">In Review</span>
                </div>
                <div class="text-center">
                  <div class="h-1.5 rounded-full ${['PROCESSING','COMPLETED'].includes(r.status) ? 'bg-purple-500' : 'bg-slate-800'} mb-1"></div>
                  <span class="text-[10px] text-gray-400">Processing</span>
                </div>
                <div class="text-center">
                  <div class="h-1.5 rounded-full ${r.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-slate-800'} mb-1"></div>
                  <span class="text-[10px] text-gray-400">Completed</span>
                </div>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  },

  renderCustomerVault() {
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <div class="flex justify-between items-center gsap-stagger">
          <div>
            <h2 class="text-2xl font-bold text-white font-display">Deliverables Vault</h2>
            <p class="text-sm text-gray-400">Securely download verified certificates, tax computation sheets, and audit reports.</p>
          </div>
        </div>

        <div class="magic-card p-6 gsap-stagger space-y-4">
          <div class="p-4 bg-slate-900/80 rounded-xl border border-white/10 flex justify-between items-center">
            <div class="flex items-center gap-4">
              <span class="p-3 bg-red-500/10 text-red-400 rounded-xl"><i class="fa-solid fa-file-pdf text-2xl"></i></span>
              <div>
                <div class="font-bold text-white">GST Certificate of Registration (Form REG-06)</div>
                <div class="text-xs text-gray-400 font-mono">Verified File • 2.4 MB • Issued 18 Jul 2026</div>
              </div>
            </div>
            <button onclick="FinfitApp.showToast('Downloading deliverable certificate...', 'success')" class="shimmer-btn text-xs py-2 px-3">
              <i class="fa-solid fa-download"></i> Download PDF
            </button>
          </div>
        </div>
      </div>
    `;
  },

  /* ==================== MODALS & FORM HANDLERS ==================== */

  openCheckoutModal(serviceId, serviceName, price) {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-white/10 pb-3">
          <h3 class="text-xl font-bold text-white font-display">Checkout: ${serviceName}</h3>
          <button onclick="FinfitApp.closeModal()" class="text-gray-400 hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>

        <div class="space-y-3">
          <div class="flex justify-between text-sm">
            <span class="text-gray-400">Base Service Fee</span>
            <span class="font-mono text-white">₹${price}</span>
          </div>

          <div class="flex gap-2">
            <input type="text" id="coupon-code-input" class="form-input text-xs font-mono uppercase" placeholder="Enter coupon (e.g. FINFIT20)" />
            <button onclick="FinfitApp.applyCoupon(${price})" class="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-xs font-bold text-white">Apply</button>
          </div>

          <div id="checkout-summary" class="p-4 bg-slate-900 rounded-xl space-y-2 text-sm border border-white/10">
            <div class="flex justify-between text-gray-300">
              <span>GST (18%)</span>
              <span class="font-mono">₹${(price * 0.18).toFixed(2)}</span>
            </div>
            <div class="flex justify-between font-bold text-white text-base pt-2 border-t border-white/10">
              <span>Total Payable</span>
              <span class="font-mono text-blue-400">₹${(price * 1.18).toFixed(2)}</span>
            </div>
          </div>
        </div>

        <button onclick="FinfitApp.processPayment('${serviceId}', ${price})" class="shimmer-btn w-full py-3">
          <i class="fa-solid fa-credit-card mr-2"></i> Pay & Submit Application
        </button>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.add("active");
  },

  async applyCoupon(basePrice) {
    const code = document.getElementById("coupon-code-input").value;
    const res = await FinfitAPI.validateOffer(code, basePrice);
    if (!res.success) {
      this.showToast(res.error || "Invalid coupon", "error");
      return;
    }

    const discount = res.data.discountAmount;
    const finalFee = basePrice - discount;
    const gst = finalFee * 0.18;
    const total = finalFee + gst;

    const summary = document.getElementById("checkout-summary");
    summary.innerHTML = `
      <div class="flex justify-between text-emerald-400 text-xs font-semibold">
        <span>Coupon Discount (${code.toUpperCase()})</span>
        <span class="font-mono">-₹${discount.toFixed(2)}</span>
      </div>
      <div class="flex justify-between text-gray-300">
        <span>GST (18%)</span>
        <span class="font-mono">₹${gst.toFixed(2)}</span>
      </div>
      <div class="flex justify-between font-bold text-white text-base pt-2 border-t border-white/10">
        <span>Total Payable</span>
        <span class="font-mono text-emerald-400">₹${total.toFixed(2)}</span>
      </div>
    `;
    this.showToast("Coupon applied successfully!", "success");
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
        <div class="flex justify-between items-center border-b border-white/10 pb-3">
          <h3 class="text-xl font-bold text-white font-display">Create New Service</h3>
          <button onclick="FinfitApp.closeModal()" class="text-gray-400 hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>

        <form onsubmit="FinfitApp.handleCreateService(event)" class="space-y-4">
          <div class="form-group">
            <label class="form-label">Service Title</label>
            <input type="text" id="new-srv-name" class="form-input" placeholder="e.g. Audit Service" required />
          </div>
          <div class="form-group">
            <label class="form-label">Base Fee (₹)</label>
            <input type="number" id="new-srv-price" class="form-input font-mono" placeholder="4999" required />
          </div>
          <div class="form-group">
            <label class="form-label">Description</label>
            <textarea id="new-srv-desc" class="form-textarea" rows="3" placeholder="Service overview..."></textarea>
          </div>
          <button type="submit" class="shimmer-btn w-full py-3">Save Service</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.add("active");
  },

  async handleCreateService(e) {
    e.preventDefault();
    const name = document.getElementById("new-srv-name").value;
    const price = parseFloat(document.getElementById("new-srv-price").value);
    const description = document.getElementById("new-srv-desc").value;

    await FinfitAPI.createService({ name, price, description });
    this.closeModal();
    this.showToast("New service created!", "success");
    this.loadTab("admin-services");
  },

  openPreRegisterLeadModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-white/10 pb-3">
          <h3 class="text-xl font-bold text-white font-display">Pre-Register Walk-in Lead</h3>
          <button onclick="FinfitApp.closeModal()" class="text-gray-400 hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>

        <form onsubmit="FinfitApp.handleLeadPreRegister(event)" class="space-y-4">
          <div class="form-group">
            <label class="form-label">Client Name</label>
            <input type="text" id="lead-name" class="form-input" placeholder="Client Name" required />
          </div>
          <div class="form-group">
            <label class="form-label">Client Phone</label>
            <input type="tel" id="lead-phone" class="form-input" placeholder="+91 9876543210" required />
          </div>
          <button type="submit" class="shimmer-btn w-full py-3">Save Lead</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.add("active");
  },

  handleLeadPreRegister(e) {
    e.preventDefault();
    this.closeModal();
    this.showToast("Walk-in lead pre-registered successfully!", "success");
    this.loadTab("agent-leads");
  },

  openWithdrawalModal() {
    this.showToast("Withdrawal request of ₹3,450 submitted to bank account!", "success");
  },

  openProcessRequestModal(reqId) {
    this.showToast(`Request #${reqId} status updated to COMPLETED!`, "success");
  },

  approveAgentPayout(agentId) {
    this.showToast(`Approved pending commission payout for agent ${agentId}!`, "success");
  },

  closeModal() {
    const backdrop = document.getElementById("modal-backdrop");
    if (backdrop) backdrop.classList.remove("active");
  },

  setupCommandPalette() {
    const list = document.getElementById("cmd-list");
    if (!list) return;

    const commands = [
      { label: "Switch to Admin Dashboard", role: "ADMIN", tab: "admin-overview", icon: "fa-chart-pie" },
      { label: "Manage Service Catalog", role: "ADMIN", tab: "admin-services", icon: "fa-cubes" },
      { label: "View Kiosk Workstation", role: "AGENT", tab: "agent-workstation", icon: "fa-store" },
      { label: "Submit Client Application", role: "AGENT", tab: "agent-new-request", icon: "fa-paper-plane" },
      { label: "Browse Financial Marketplace", role: "CUSTOMER", tab: "customer-portal", icon: "fa-shopping-bag" }
    ];

    list.innerHTML = commands.map(c => `
      <div onclick="FinfitApp.executeCommand('${c.role}', '${c.tab}')" class="cmd-item">
        <i class="fa-solid ${c.icon}"></i>
        <span>${c.label}</span>
        <span class="cmd-shortcut">${c.role}</span>
      </div>
    `).join("");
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
      <i class="fa-solid ${type === 'success' ? 'fa-circle-check text-emerald-400' : 'fa-circle-info text-blue-400'} text-lg"></i>
      <span>${message}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(100%)";
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }
};
