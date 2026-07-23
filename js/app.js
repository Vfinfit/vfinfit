/**
 * FinFit Dashboard Main Application Logic
 * Integrates invoice generator.html 2-column live editor & preview into the Generate Invoice action.
 * Automatically saves issued invoices to backend and displays them in the Customer Panel's Invoice Tab.
 */

document.addEventListener("DOMContentLoaded", () => {
  FinfitApp.init();
});

const FinfitApp = {
  activeRole: "ADMIN",
  activeTab: "admin-overview",
  activeTimeframe: "monthly",
  selectedCalendarDay: 18,
  calendarMonthIndex: 2, // 0: Jan, 1: Feb, 2: Mar, 3: Apr
  monthsList: ["January 2026", "February 2026", "March 2026", "April 2026", "May 2026"],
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
        { id: "admin-customers", icon: "fa-users-between-lines", label: "Customers & Invoices" },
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
        { id: "customer-invoices", icon: "fa-file-invoice-dollar", label: "Invoices & Receipts" },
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
        'admin-customers': 'Customer Directory & Invoices',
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
        'customer-invoices': 'Invoices & Receipts',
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
    else if (tabId === "customer-invoices") await this.renderCustomerInvoices();
    else if (tabId === "customer-vault") await this.renderCustomerVault();

    FinfitAnimations.animateStagger();
  },

  /* ==================== ADMIN OVERVIEW ==================== */

  async renderAdminOverview() {
    const res = await FinfitAPI.fetchAdminDashboard();
    const data = res.data;

    const tfRes = await FinfitAPI.fetchTimeframeData(this.activeTimeframe);
    const tfData = tfRes.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="grid-row-1">
        <div class="card-panel">
          <div class="card-header">
            <h2 class="card-title">Revenue Overview</h2>
            <div class="segmented-control">
              <button onclick="FinfitApp.switchTimeframe('weekly')" class="segmented-item ${this.activeTimeframe === 'weekly' ? 'active' : ''}">Weekly</button>
              <button onclick="FinfitApp.switchTimeframe('monthly')" class="segmented-item ${this.activeTimeframe === 'monthly' ? 'active' : ''}">Monthly</button>
              <button onclick="FinfitApp.switchTimeframe('yearly')" class="segmented-item ${this.activeTimeframe === 'yearly' ? 'active' : ''}">Yearly</button>
            </div>
          </div>

          <div class="hero-metric-row">
            <span class="hero-currency">₹</span>
            <span id="hero-revenue-val" class="hero-number tabular-nums">${tfData.revenue.toLocaleString()}</span>
            <div class="delta-badge"><span>▲</span><span>8.3%</span></div>
            <span class="delta-comparison">period: ${tfData.periodLabel}</span>
          </div>

          <div id="chart-bars-container" class="bar-chart-container">
            ${tfData.bars.map(b => `
              <div class="bar-col">
                <div class="bar-wrapper" style="height:${b.height};">
                  ${b.isActive ? `<div class="bar-tooltip">${b.value}</div><div class="bar-active" style="height:100%;"><span class="bar-active-val font-mono">${b.activeVal}</span></div>` : `<div class="bar-cap-marker"></div><div class="bar-inactive hatch" style="height:100%;"></div>`}
                </div>
                <span class="bar-label" style="${b.isActive ? 'color:var(--text-primary);font-weight:600;' : ''}">${b.label}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card-panel">
          <div class="calendar-nav">
            <button onclick="FinfitApp.changeCalendarMonth(-1)" class="w-7 h-7 rounded-full bg-[#171719] flex items-center justify-center text-[#6B6B70] text-xs hover:text-white"><i class="fa-solid fa-chevron-left"></i></button>
            <span id="calendar-month-text" class="calendar-month">${this.monthsList[this.calendarMonthIndex]}</span>
            <button onclick="FinfitApp.changeCalendarMonth(1)" class="w-7 h-7 rounded-full bg-[#171719] flex items-center justify-center text-[#6B6B70] text-xs hover:text-white"><i class="fa-solid fa-chevron-right"></i></button>
          </div>
          <div class="calendar-grid">
            <div class="weekday-head">S</div><div class="weekday-head">M</div><div class="weekday-head">T</div><div class="weekday-head">W</div><div class="weekday-head">T</div><div class="weekday-head">F</div><div class="weekday-head">S</div>
            <div class="date-cell hatch"></div><div class="date-cell hatch"></div>
            ${Array.from({length: 31}, (_, i) => {
              const day = i + 1;
              const isSelected = day === this.selectedCalendarDay;
              return `<div onclick="FinfitApp.selectCalendarDate(${day})" class="date-cell ${isSelected ? 'selected' : ''}">${day}</div>`;
            }).join('')}
          </div>
          <div class="calendar-stat-pill">
            <div>
              <div class="text-[11px] text-[#6B6B70]">Selected Day (${this.selectedCalendarDay}) Payouts</div>
              <div id="calendar-payout-val" class="text-xl font-bold text-white font-mono leading-none mt-0.5">₹${(this.selectedCalendarDay * 195).toLocaleString()}</div>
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

  async switchTimeframe(period) {
    this.activeTimeframe = period;
    await this.renderAdminOverview();
    FinfitAnimations.animateCountUp("hero-revenue-val");
    this.showToast(`Switched revenue chart view to ${period.toUpperCase()}`, "info");
  },

  selectCalendarDate(day) {
    this.selectedCalendarDay = day;
    this.renderAdminOverview();
    this.showToast(`Selected date: ${this.monthsList[this.calendarMonthIndex]} ${day}`, "success");
  },

  changeCalendarMonth(direction) {
    this.calendarMonthIndex = Math.max(0, Math.min(this.monthsList.length - 1, this.calendarMonthIndex + direction));
    this.renderAdminOverview();
    this.showToast(`Navigated to ${this.monthsList[this.calendarMonthIndex]}`, "info");
  },

  /* ==================== ADMIN INVOICE GENERATOR (INTEGRATING INVOICE GENERATOR.HTML) ==================== */

  async renderAdminCustomers() {
    const res = await FinfitAPI.fetchCustomers();
    const customers = res.data.items || res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h2 class="text-xl font-medium text-white">Customer Directory & Invoice Manager</h2>
          <span class="text-xs text-[#6B6B70]">Total ${customers.length} Registered Customers</span>
        </div>
        <div class="card-panel p-0 overflow-hidden">
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${customers.map(c => `
              <div class="p-4 flex items-center justify-between hover:bg-[#171719] transition">
                <div>
                  <div class="text-sm font-medium text-white">${c.name}</div>
                  <div class="text-xs text-[#6B6B70]">${c.email} • ${c.phone}</div>
                </div>
                <div class="flex items-center gap-3">
                  <button onclick="FinfitApp.openFullInvoiceGeneratorModal('${c.id}', '${c.name}', '${c.email}', '${c.phone}')" class="px-3.5 py-1.5 bg-[#00B774]/20 text-[#4BB279] hover:bg-[#00B774]/30 rounded-lg text-xs font-bold transition">
                    <i class="fa-solid fa-file-invoice mr-1"></i> Generate Invoice
                  </button>
                  <button onclick="FinfitApp.openCustomerDocumentsModal('${c.id}', '${c.name}')" class="px-3.5 py-1.5 bg-[#6DA4F8]/20 text-[#6DA4F8] hover:bg-[#6DA4F8]/30 rounded-lg text-xs font-bold transition">
                    <i class="fa-solid fa-folder-open mr-1"></i> View Docs
                  </button>
                  <button onclick="FinfitApp.openAttributionModal('${c.id}')" class="px-3 py-1.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] text-xs text-white rounded-lg">
                    Attribution
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  /* Opens full invoice generator.html 2-column live editor & preview modal */
  openFullInvoiceGeneratorModal(customerId, name, email, phone) {
    const today = new Date().toISOString().split("T")[0];
    const invNo = `INV-2026-${Math.floor(100 + Math.random() * 900)}`;

    const modalBackdrop = document.getElementById("modal-backdrop");
    const modalContent = document.getElementById("modal-content");

    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-6xl overflow-hidden shadow-2xl my-4";

    modalContent.innerHTML = `
      <div class="p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-lg bg-[#0f6b5c] text-white flex items-center justify-center font-bold text-xs"><i class="fa-solid fa-file-invoice"></i></div>
            <div>
              <h3 class="text-lg font-bold text-white">FinFit Official Invoice Generator</h3>
              <p class="text-xs text-[#6B6B70]">Live Bill of Supply Editor • Pre-filled for ${name}</p>
            </div>
          </div>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          <!-- LEFT COLUMN: EDITABLE FORM PANEL -->
          <div class="lg:col-span-5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl p-4 space-y-3 text-xs">
            <h4 class="text-sm font-bold text-[#6DA4F8]">Invoice & Buyer Details</h4>
            
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="text-[#A8A8AD] block mb-1">Invoice No.</label>
                <input type="text" id="gen-inv-no" class="w-full p-2 bg-[#1E1E20] border border-[rgba(255,255,255,0.06)] rounded text-white font-mono" value="${invNo}" oninput="FinfitApp.updateLiveInvoiceSheet()" />
              </div>
              <div>
                <label class="text-[#A8A8AD] block mb-1">Invoice Date</label>
                <input type="date" id="gen-inv-date" class="w-full p-2 bg-[#1E1E20] border border-[rgba(255,255,255,0.06)] rounded text-white" value="${today}" oninput="FinfitApp.updateLiveInvoiceSheet()" />
              </div>
            </div>

            <div>
              <label class="text-[#A8A8AD] block mb-1">Buyer Name</label>
              <input type="text" id="gen-buyer-name" class="w-full p-2 bg-[#1E1E20] border border-[rgba(255,255,255,0.06)] rounded text-white font-bold" value="${name}" oninput="FinfitApp.updateLiveInvoiceSheet()" />
            </div>

            <div>
              <label class="text-[#A8A8AD] block mb-1">Buyer Email & Address</label>
              <input type="text" id="gen-buyer-email" class="w-full p-2 bg-[#1E1E20] border border-[rgba(255,255,255,0.06)] rounded text-white" value="${email}" oninput="FinfitApp.updateLiveInvoiceSheet()" />
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="text-[#A8A8AD] block mb-1">Mobile</label>
                <input type="tel" id="gen-buyer-mobile" class="w-full p-2 bg-[#1E1E20] border border-[rgba(255,255,255,0.06)] rounded text-white" value="${phone}" oninput="FinfitApp.updateLiveInvoiceSheet()" />
              </div>
              <div>
                <label class="text-[#A8A8AD] block mb-1">State / Code</label>
                <input type="text" id="gen-buyer-state" class="w-full p-2 bg-[#1E1E20] border border-[rgba(255,255,255,0.06)] rounded text-white" value="07 / Delhi" oninput="FinfitApp.updateLiveInvoiceSheet()" />
              </div>
            </div>

            <h4 class="text-sm font-bold text-[#6DA4F8] pt-2 border-t border-[rgba(255,255,255,0.06)]">Line Item & Payment</h4>

            <div>
              <label class="text-[#A8A8AD] block mb-1">Service Description</label>
              <input type="text" id="gen-item-desc" class="w-full p-2 bg-[#1E1E20] border border-[rgba(255,255,255,0.06)] rounded text-white" value="Income Tax Filing (ITR-1/4) Consultancy & Compliance" oninput="FinfitApp.updateLiveInvoiceSheet()" />
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="text-[#A8A8AD] block mb-1">Amount (₹)</label>
                <input type="number" id="gen-item-amount" class="w-full p-2 bg-[#1E1E20] border border-[rgba(255,255,255,0.06)] rounded text-white font-mono" value="1499" oninput="FinfitApp.updateLiveInvoiceSheet()" />
              </div>
              <div>
                <label class="text-[#A8A8AD] block mb-1">GST Tax Rate</label>
                <input type="text" id="gen-item-gst" class="w-full p-2 bg-[#1E1E20] border border-[rgba(255,255,255,0.06)] rounded text-white font-mono" value="18%" readonly />
              </div>
            </div>

            <div class="flex gap-2 pt-3">
              <button onclick="FinfitApp.saveGeneratedInvoice('${customerId}')" class="flex-1 py-2.5 bg-[#00B774] text-white font-bold text-xs rounded-full hover:bg-[#009E63]">
                Save & Issue Invoice
              </button>
              <button onclick="window.print()" class="px-4 py-2.5 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200">
                <i class="fa-solid fa-print"></i> Print
              </button>
            </div>
          </div>

          <!-- RIGHT COLUMN: LIVE INVOICE PREVIEW SHEET (MATCHING INVOICE GENERATOR.HTML) -->
          <div class="lg:col-span-7 bg-white text-[#0A0A0A] p-6 rounded-xl border-2 border-[#0f6b5c] shadow-lg font-sans text-xs space-y-4">
            <p class="text-xl font-black text-center text-[#0f6b5c] tracking-wide m-0 uppercase">BILL OF SUPPLY</p>

            <table class="w-full border-collapse text-[11px] border border-gray-300">
              <tr>
                <td class="p-3 border border-gray-300 w-1/2 align-top">
                  <div class="font-bold text-[#0f6b5c] text-xs">FINFIT FINANCIAL SERVICES</div>
                  <div class="text-[10px] text-gray-600 mt-1">Connaught Place Financial Hub, Block C, New Delhi</div>
                  <div class="text-[10px] text-gray-600">GSTIN: 07AAAAA0000A1Z5 | Support: admin@finfit.io</div>
                </td>
                <td class="p-3 border border-gray-300 w-1/2 align-top">
                  <div><span class="font-bold text-gray-700">Invoice No:</span> <span id="sheet-inv-no" class="font-mono font-bold">${invNo}</span></div>
                  <div><span class="font-bold text-gray-700">Date:</span> <span id="sheet-inv-date">${today}</span></div>
                  <div><span class="font-bold text-gray-700">State:</span> 07 / Delhi</div>
                </td>
              </tr>
              <tr>
                <td colspan="2" class="p-3 border border-gray-300 bg-gray-50">
                  <div class="font-bold text-gray-900">Buyer Details (Bill To):</div>
                  <div id="sheet-buyer-name" class="font-bold text-xs text-[#0f6b5c]">${name}</div>
                  <div id="sheet-buyer-email" class="text-gray-600">${email}</div>
                  <div id="sheet-buyer-mobile" class="text-gray-600">Mobile: ${phone}</div>
                </td>
              </tr>
            </table>

            <table class="w-full border-collapse text-xs border border-gray-300">
              <thead>
                <tr class="bg-[#eef3f1] text-[#0a4a3f] font-bold border border-gray-300">
                  <th class="p-2 border border-gray-300 text-left">Description</th>
                  <th class="p-2 border border-gray-300 text-right">Subtotal</th>
                  <th class="p-2 border border-gray-300 text-right">GST (18%)</th>
                  <th class="p-2 border border-gray-300 text-right">Total (₹)</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border border-gray-300">
                  <td id="sheet-item-desc" class="p-2.5 border border-gray-300 font-semibold">Income Tax Filing (ITR-1/4) Consultancy & Compliance</td>
                  <td id="sheet-item-subtotal" class="p-2.5 border border-gray-300 text-right font-mono">₹1,499.00</td>
                  <td id="sheet-item-tax" class="p-2.5 border border-gray-300 text-right font-mono">₹269.82</td>
                  <td id="sheet-item-total" class="p-2.5 border border-gray-300 text-right font-mono font-bold text-[#0f6b5c]">₹1,768.82</td>
                </tr>
              </tbody>
            </table>

            <div class="flex justify-between items-end pt-3 border-t border-gray-300 text-[10px] text-gray-500">
              <div>
                <p class="font-semibold text-gray-700">Payment Methods: UPI / Bank Transfer / Card</p>
                <p>Computer-generated official tax invoice for FinFit services.</p>
              </div>
              <div class="text-right">
                <div class="font-bold text-gray-800 text-xs">FinFit Authorized Signatory</div>
                <div class="h-6"></div>
              </div>
            </div>
          </div>

        </div>
      </div>
    `;

    modalBackdrop.classList.remove("opacity-0", "pointer-events-none");
    this.updateLiveInvoiceSheet();
  },

  updateLiveInvoiceSheet() {
    const invNo = document.getElementById("gen-inv-no").value;
    const invDate = document.getElementById("gen-inv-date").value;
    const buyerName = document.getElementById("gen-buyer-name").value;
    const buyerEmail = document.getElementById("gen-buyer-email").value;
    const buyerMobile = document.getElementById("gen-buyer-mobile").value;
    const itemDesc = document.getElementById("gen-item-desc").value;
    const subtotal = parseFloat(document.getElementById("gen-item-amount").value || 0);

    const tax = subtotal * 0.18;
    const total = subtotal + tax;

    if (document.getElementById("sheet-inv-no")) document.getElementById("sheet-inv-no").innerText = invNo;
    if (document.getElementById("sheet-inv-date")) document.getElementById("sheet-inv-date").innerText = invDate;
    if (document.getElementById("sheet-buyer-name")) document.getElementById("sheet-buyer-name").innerText = buyerName;
    if (document.getElementById("sheet-buyer-email")) document.getElementById("sheet-buyer-email").innerText = buyerEmail;
    if (document.getElementById("sheet-buyer-mobile")) document.getElementById("sheet-buyer-mobile").innerText = `Mobile: ${buyerMobile}`;
    if (document.getElementById("sheet-item-desc")) document.getElementById("sheet-item-desc").innerText = itemDesc;
    if (document.getElementById("sheet-item-subtotal")) document.getElementById("sheet-item-subtotal").innerText = `₹${subtotal.toFixed(2)}`;
    if (document.getElementById("sheet-item-tax")) document.getElementById("sheet-item-tax").innerText = `₹${tax.toFixed(2)}`;
    if (document.getElementById("sheet-item-total")) document.getElementById("sheet-item-total").innerText = `₹${total.toFixed(2)}`;
  },

  async saveGeneratedInvoice(customerId) {
    const invNo = document.getElementById("gen-inv-no").value;
    const buyerName = document.getElementById("gen-buyer-name").value;
    const buyerEmail = document.getElementById("gen-buyer-email").value;
    const buyerMobile = document.getElementById("gen-buyer-mobile").value;
    const serviceName = document.getElementById("gen-item-desc").value;
    const subtotal = parseFloat(document.getElementById("gen-item-amount").value || 0);
    const taxAmount = subtotal * 0.18;
    const totalAmount = subtotal + taxAmount;

    const res = await FinfitAPI.createInvoice({
      id: invNo,
      customerId,
      customerName: buyerName,
      customerEmail: buyerEmail,
      customerPhone: buyerMobile,
      serviceName,
      subtotal,
      taxAmount,
      discountAmount: 0,
      totalAmount,
      issuedDate: document.getElementById("gen-inv-date").value
    });
    
    // Restore modal wrapper width reset
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-lg overflow-hidden shadow-2xl";

    this.closeModal();
    this.showToast(`Invoice ${res.data.id} issued & saved to customer profile!`, "success");
  },

  /* ==================== CUSTOMER INVOICES VIEW & PRINTABLE PAPER MODAL ==================== */

  async renderCustomerInvoices() {
    const user = FinfitAPI.getCurrentUser();
    const custRes = await FinfitAPI.fetchCustomers();
    const customers = custRes.data.items || custRes.data;
    const matchingCust = customers.find(c => c.email === user.email) || customers[0];

    const res = await FinfitAPI.fetchInvoices(matchingCust.id);
    const invoices = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h2 class="text-xl font-medium text-white">Invoices & Receipts</h2>
          <span class="text-xs text-[#6B6B70]">Total ${invoices.length} Invoices Logged</span>
        </div>
        <div class="card-panel p-0 overflow-hidden">
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${invoices.map(inv => `
              <div class="p-4 flex items-center justify-between hover:bg-[#171719] transition">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-bold text-white font-mono">${inv.id}</span>
                    <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold ${inv.status === 'PAID' ? 'bg-[#00B774]/20 text-[#4BB279]' : 'bg-[#FB8222]/20 text-[#FB8222]'}">${inv.status}</span>
                  </div>
                  <div class="text-xs text-[#6B6B70] mt-0.5">${inv.serviceName} • Issued ${inv.issuedDate}</div>
                </div>
                <div class="flex items-center gap-4">
                  <span class="text-sm font-bold text-white font-mono">₹${inv.totalAmount.toLocaleString()}</span>
                  <button onclick="FinfitApp.openViewInvoiceModal('${inv.id}')" class="px-3.5 py-1.5 bg-[#6DA4F8]/20 text-[#6DA4F8] hover:bg-[#6DA4F8]/30 rounded-lg text-xs font-bold transition">
                    <i class="fa-solid fa-file-pdf mr-1"></i> Download PDF / View
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  async openViewInvoiceModal(invoiceId) {
    const res = await FinfitAPI.fetchInvoices();
    const inv = res.data.find(i => i.id === invoiceId) || res.data[0];

    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-3xl overflow-hidden shadow-2xl";

    modalContent.innerHTML = `
      <div class="p-6 space-y-4 max-h-[85vh] overflow-y-auto bg-white text-[#0A0A0A] rounded-[20px]">
        <div class="text-center border-b border-gray-200 pb-3">
          <p class="text-xl font-extrabold tracking-wider text-[#0f6b5c] uppercase">BILL OF SUPPLY</p>
          <p class="text-[10px] text-gray-500 font-mono">Official Financial Tax Invoice • ${inv.id}</p>
        </div>

        <div class="grid grid-cols-2 gap-4 text-xs text-gray-700 border-b border-gray-200 pb-4">
          <div>
            <div class="font-bold text-[#0f6b5c] uppercase">FINFIT FINANCIAL SERVICES</div>
            <div class="text-[11px] text-gray-500">Connaught Place Financial Hub, New Delhi</div>
            <div class="text-[11px] text-gray-500">GSTIN: 07AAAAA0000A1Z5</div>
          </div>
          <div class="text-right">
            <div><span class="font-bold text-gray-900">Invoice No:</span> ${inv.id}</div>
            <div><span class="font-bold text-gray-900">Invoice Date:</span> ${inv.issuedDate}</div>
            <div><span class="font-bold text-gray-900">Due Date:</span> ${inv.dueDate}</div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4 text-xs text-gray-700 border-b border-gray-200 pb-4">
          <div>
            <div class="font-bold text-gray-900">Buyer (Bill To):</div>
            <div class="font-semibold text-gray-800">${inv.customerName}</div>
            <div class="text-gray-500">${inv.customerEmail}</div>
            <div class="text-gray-500">Mobile: ${inv.customerPhone}</div>
          </div>
          <div class="text-right">
            <div class="font-bold text-gray-900">Payment Status:</div>
            <span class="inline-block mt-1 px-3 py-0.5 rounded text-xs font-bold bg-green-100 text-green-800">${inv.status}</span>
          </div>
        </div>

        <table class="w-full text-xs text-left border-collapse my-2">
          <thead>
            <tr class="bg-[#eef3f1] text-[#0a4a3f] font-bold border border-gray-300">
              <th class="p-2 border border-gray-300">Description of Service</th>
              <th class="p-2 border border-gray-300 text-right">Subtotal</th>
              <th class="p-2 border border-gray-300 text-right">GST (18%)</th>
              <th class="p-2 border border-gray-300 text-right">Total (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr class="border border-gray-200">
              <td class="p-2.5 font-semibold text-gray-900 border border-gray-200">${inv.serviceName}</td>
              <td class="p-2.5 text-right font-mono border border-gray-200">₹${inv.subtotal.toFixed(2)}</td>
              <td class="p-2.5 text-right font-mono border border-gray-200">₹${inv.taxAmount.toFixed(2)}</td>
              <td class="p-2.5 text-right font-mono font-bold text-gray-900 border border-gray-200">₹${inv.totalAmount.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        <div class="flex justify-between items-center pt-3 border-t border-gray-300">
          <div class="text-[10px] text-gray-500">Computer-generated Tax Invoice. No signature required.</div>
          <button onclick="window.print()" class="px-5 py-2 bg-[#0f6b5c] text-white font-bold text-xs rounded-full hover:bg-[#0a4a3f]">
            <i class="fa-solid fa-print mr-1"></i> Print / Save PDF
          </button>
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  /* ==================== OTHER SECTIONS & UTILITY ==================== */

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
        </div>

        <div class="subtab-bar">
          <button onclick="FinfitApp.switchSubtab('overview')" class="subtab-btn ${this.requestDetailSubtab === 'overview' ? 'active' : ''}">Overview</button>
          <button onclick="FinfitApp.switchSubtab('documents')" class="subtab-btn ${this.requestDetailSubtab === 'documents' ? 'active' : ''}">Uploaded Documents (${req.documents.length})</button>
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
      return `
        <div class="grid grid-cols-2 gap-4">
          <div class="card-panel p-5 space-y-3">
            <h3 class="text-sm font-bold text-white">Customer Details</h3>
            <div class="text-xs text-[#A8A8AD] space-y-1">
              <div>Name: <span class="text-white font-medium">${req.customerName}</span></div>
              <div>Email: <span class="text-white font-medium">${req.customerEmail}</span></div>
              <div>Phone: <span class="text-white font-medium">${req.customerPhone}</span></div>
            </div>
          </div>
        </div>
      `;
    }
    return `<div class="card-panel p-5 text-xs text-[#A8A8AD]">Detail tab content.</div>`;
  },

  async renderCustomerMarketplace() {
    const res = await FinfitAPI.fetchServices();
    const services = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-6">
        <div class="grid grid-cols-2 gap-4">
          ${services.map(s => `
            <div class="card-panel p-6 flex flex-col justify-between space-y-4">
              <div>
                <div class="flex justify-between items-start"><h3 class="text-lg font-medium text-white">${s.name}</h3><span class="text-xl font-bold text-[#6DA4F8] font-mono">₹${s.price || 1999}</span></div>
                <p class="text-xs text-[#6B6B70] mt-2">${s.description || 'Service.'}</p>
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
      <div class="p-6 space-y-4">
        <h3 class="text-lg font-bold text-white">${serviceName} Application</h3>
        <form onsubmit="FinfitApp.handleServiceApplicationSubmit(event, '${serviceId}', ${price})" class="space-y-3">
          <input type="text" id="app-fullname" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white" value="${FinfitAPI.getCurrentUser().name}" required />
          <input type="tel" id="app-contact" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white" value="${FinfitAPI.getCurrentUser().phone}" required />
          <input type="date" id="app-dob" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white" required />
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full">Submit</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleServiceApplicationSubmit(e, serviceId, price) {
    e.preventDefault();
    await FinfitAPI.createRequest({ serviceId, amount: price });
    this.closeModal();
    this.showToast("Application submitted successfully!", "success");
    this.loadTab("customer-requests");
  },

  async renderCustomerRequests() {
    const res = await FinfitAPI.fetchRequests();
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="card-panel p-5"><h2 class="text-xl font-medium text-white">My Applications</h2></div>`;
  },

  renderCustomerVault() {
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="card-panel p-5"><h2 class="text-xl font-medium text-white">Deliverables Vault</h2></div>`;
  },

  async renderAdminUsers() {
    const res = await FinfitAPI.fetchUsers();
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="card-panel p-5"><h2 class="text-xl font-medium text-white">User & Role Management</h2></div>`;
  },

  async renderAdminKiosks() {
    const res = await FinfitAPI.fetchKiosks();
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="card-panel p-5"><h2 class="text-xl font-medium text-white">Kiosks & Agents</h2></div>`;
  },

  async renderAdminServices() {
    const res = await FinfitAPI.fetchServices();
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="card-panel p-5"><h2 class="text-xl font-medium text-white">Services Catalogue</h2></div>`;
  },

  async renderAdminDocuments() {
    const res = await FinfitAPI.fetchDocumentTypes();
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="card-panel p-5"><h2 class="text-xl font-medium text-white">Document Schemas</h2></div>`;
  },

  renderAdminOffers() {
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="card-panel p-5"><h2 class="text-xl font-medium text-white">Taxes & Offers</h2></div>`;
  },

  async renderAdminWallet() {
    const res = await FinfitAPI.fetchCommissions();
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="card-panel p-5"><h2 class="text-xl font-medium text-white">Commissions & Payouts</h2></div>`;
  },

  async renderAgentWorkstation() {
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="card-panel p-6"><h2 class="text-xl font-bold text-white">Kiosk Workstation</h2></div>`;
  },

  async renderAgentLeads() {
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="card-panel p-5"><h2 class="text-xl font-medium text-white">Walk-in Leads</h2></div>`;
  },

  async renderNewRequestForm() {
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="card-panel p-5"><h2 class="text-xl font-medium text-white">Submit Request</h2></div>`;
  },

  async renderAgentWallet() {
    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div class="card-panel p-6"><h2 class="text-xl font-bold text-white">Commission Wallet</h2></div>`;
  },

  async openCustomerDocumentsModal(customerId, customerName) {
    const res = await FinfitAPI.fetchCustomerDocuments(customerId);
    const docs = res.data;

    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-lg overflow-hidden shadow-2xl";

    modalContent.innerHTML = `
      <div class="p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-lg font-bold text-white">Uploaded Docs: ${customerName}</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <div class="space-y-3">
          ${docs.map(d => `
            <div class="p-3 bg-[#171719] rounded-xl flex justify-between items-center">
              <span class="text-xs text-white font-bold">${d.displayName || d.documentTypeName}</span>
              <a href="${d.fileUrl}" target="_blank" class="text-xs text-[#6DA4F8]">View</a>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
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
      { label: "Customer Directory & Invoices", role: "ADMIN", tab: "admin-customers" }
    ];

    list.innerHTML = commands.map(c => `
      <div onclick="FinfitApp.executeCommand('${c.role}', '${c.tab}')" class="p-2.5 hover:bg-[#171719] rounded-xl flex items-center justify-between text-xs text-[#A8A8AD] cursor-pointer">
        <span class="text-white">${c.label}</span>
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
