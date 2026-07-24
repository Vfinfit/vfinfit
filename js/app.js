/**
 * FinFit Dashboard Main Application Logic
 * Integrates Option B static invoice-generator.html with "Send to Client" functionality.
 * ZERO modifications to invoice-generator.html or invoice generator.html.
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
        'admin-overview': 'FINFIT Dashboard',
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
      headerTitle.innerText = titles[tabId] || 'FINFIT Dashboard';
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
        <div class="card-panel finbot-card">
          <div class="finbot-header">
            <div class="finbot-title-group">
              <i class="fa-solid fa-sparkles text-[#6DA4F8]"></i>
              <div>
                <h3 class="card-title finbot-title">FinBot</h3>
                <div class="finbot-subtitle">Mr Finfit CEO Assistant</div>
              </div>
            </div>
            <div class="finbot-header-actions">
              <span id="finbot-status" class="finbot-status"><span class="finbot-dot off"></span> checking…</span>
              <button id="finbot-gear" class="finbot-icon-btn" title="Server settings"><i class="fa-solid fa-gear"></i></button>
              <button id="finbot-clear" class="finbot-icon-btn" title="New chat"><i class="fa-solid fa-rotate-left"></i></button>
            </div>
          </div>

          <div id="finbot-settings" class="finbot-settings hidden">
            <label for="finbot-api-url">Server URL</label>
            <div class="finbot-settings-row">
              <input id="finbot-api-url" type="url" placeholder="https://finfit-agent.vercel.app" />
              <button id="finbot-api-save">Save</button>
            </div>
          </div>

          <div id="finbot-messages" class="finbot-messages"></div>

          <div id="finbot-chips" class="finbot-chips">
            <button data-q="Give me a quick company overview">📊 Overview</button>
            <button data-q="Which filings are pending or overdue? Who are they for?">⏰ Pending filings</button>
            <button data-q="How much payment is due from clients? List the outstanding invoices.">💰 Dues</button>
            <button data-q="Show me the revenue report month by month">📈 Revenue</button>
            <button data-q="How is each employee performing?">👥 Team</button>
          </div>

          <div id="finbot-upload-panel" class="finbot-upload hidden">
            <div class="finbot-upfile">
              <span id="finbot-up-icon">📄</span>
              <div class="finbot-upmeta">
                <b id="finbot-up-name">file.pdf</b>
                <small id="finbot-up-size">0 KB</small>
              </div>
              <button id="finbot-up-cancel" title="Remove"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="finbot-uprow">
              <input id="finbot-up-client" type="text" placeholder="Client name (optional)" />
              <select id="finbot-up-type">
                <option value="other">Other</option>
                <option value="id_proof">ID proof</option>
                <option value="aadhar">Aadhar</option>
                <option value="pan">PAN</option>
                <option value="income_slip">Income slip</option>
                <option value="address_proof">Address proof</option>
              </select>
            </div>
            <button id="finbot-up-send" class="finbot-upbtn">Upload to FinFit</button>
          </div>

          <div class="finbot-composer">
            <button id="finbot-attach" class="finbot-icon-btn finbot-attach-btn" title="Attach JPG / PNG / PDF"><i class="fa-solid fa-paperclip"></i></button>
            <input id="finbot-file" type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" hidden />
            <textarea id="finbot-input" rows="1" placeholder="Ask about clients, GST, dues…"></textarea>
            <button id="finbot-send" class="finbot-send-btn" title="Send"><i class="fa-solid fa-paper-plane"></i></button>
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

    if (window.FinBotWidget) FinBotWidget.mount();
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

  /* ==================== ADMIN INVOICE GENERATOR ==================== */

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
                  <button onclick="FinfitApp.sendInvoiceToClient('${c.id}', '${c.name}', '${c.email}', '${c.phone}')" class="px-3.5 py-1.5 bg-[#6DA4F8]/20 text-[#6DA4F8] hover:bg-[#6DA4F8]/30 rounded-lg text-xs font-bold transition">
                    <i class="fa-solid fa-paper-plane mr-1"></i> Send to Client
                  </button>
                  <button onclick="FinfitApp.openCustomerDocumentsModal('${c.id}', '${c.name}')" class="px-3.5 py-1.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] text-xs text-white rounded-lg hover:bg-[#1E1E20] transition">
                    <i class="fa-solid fa-folder-open mr-1"></i> View Docs
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  /* Sends invoice to client panel */
  async sendInvoiceToClient(customerId, name, email, phone) {
    const today = new Date().toISOString().split("T")[0];
    const invNo = `INV-2026-${Math.floor(100 + Math.random() * 900)}`;

    const res = await FinfitAPI.createInvoice({
      id: invNo,
      customerId,
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      serviceName: "Income Tax Filing (ITR-1/4) Consultancy & Compliance",
      subtotal: 1499,
      taxAmount: 269.82,
      discountAmount: 0,
      totalAmount: 1768.82,
      issuedDate: today
    });

    this.showToast(`Invoice ${res.data.id} sent to ${name}! Displayed in Client Panel.`, "success");
  },

  /* Launches static invoice-generator.html directly in an iframe pre-filled with customer props */
  openFullInvoiceGeneratorModal(customerId, name, email, phone) {
    const today = new Date().toISOString().split("T")[0];
    const invNo = `INV-2026-${Math.floor(100 + Math.random() * 900)}`;

    const modalBackdrop = document.getElementById("modal-backdrop");
    const modalContent = document.getElementById("modal-content");

    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-6xl overflow-hidden shadow-2xl my-2";

    const iframeUrl = `invoice-generator.html?name=${encodeURIComponent(name)}&email=${encodeURIComponent(email)}&mobile=${encodeURIComponent(phone)}&invNo=${invNo}&invDate=${today}`;

    // Auto save invoice record into backend for customer portal
    FinfitAPI.createInvoice({
      id: invNo,
      customerId,
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      serviceName: "Income Tax Filing (ITR-1/4) Consultancy & Compliance",
      subtotal: 1499,
      taxAmount: 269.82,
      discountAmount: 0,
      totalAmount: 1768.82,
      issuedDate: today
    });

    modalContent.innerHTML = `
      <div class="relative w-full h-[90vh] bg-[#111113]">
        <div class="absolute top-2 right-4 z-50 flex items-center gap-2">
          <button onclick="FinfitApp.sendInvoiceToClient('${customerId}', '${name}', '${email}', '${phone}'); FinfitApp.closeModal();" class="px-3 py-1.5 bg-[#00B774] text-white text-xs font-bold rounded-lg hover:bg-[#009E63] transition shadow-md flex items-center gap-1">
            <i class="fa-solid fa-paper-plane text-xs"></i> Send to Client Panel
          </button>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white text-2xl font-bold px-2">×</button>
        </div>
        <iframe
          src="${iframeUrl}"
          style="width: 100%; height: 90vh; border: none;"
          title="Invoice Generator"
        ></iframe>
      </div>
    `;

    modalBackdrop.classList.remove("opacity-0", "pointer-events-none");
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
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-4xl overflow-hidden shadow-2xl my-2";

    const iframeUrl = `invoice-generator.html?name=${encodeURIComponent(inv.customerName)}&email=${encodeURIComponent(inv.customerEmail)}&mobile=${encodeURIComponent(inv.customerPhone)}&invNo=${inv.id}&invDate=${inv.issuedDate}`;

    const iframeId = "client-invoice-viewer-" + Date.now();

    modalContent.innerHTML = `
      <div class="relative w-full h-[90vh] bg-white">
        <div class="absolute top-3 right-4 z-50 flex items-center gap-2">
          <button onclick="document.getElementById('${iframeId}').contentWindow.print()" class="px-3 py-1.5 bg-[#0f6b5c] text-white text-xs font-bold rounded-lg hover:bg-[#0a4a3f] transition shadow-md flex items-center gap-1">
            <i class="fa-solid fa-print text-xs"></i> Print / Save PDF
          </button>
          <button onclick="FinfitApp.closeModal()" class="w-8 h-8 rounded-full bg-[#111113] text-[#6B6B70] hover:text-white flex items-center justify-center text-lg font-bold">×</button>
        </div>
        <iframe
          id="${iframeId}"
          src="${iframeUrl}"
          style="width: 100%; height: 90vh; border: none; background: #f4f6f5;"
          title="Invoice View"
        ></iframe>
      </div>
    `;

    /* After iframe loads, inject CSS to hide the left editing panel and show only the invoice sheet (read-only view) */
    const iframe = document.getElementById(iframeId);
    iframe.addEventListener("load", () => {
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        const style = iframeDoc.createElement("style");
        style.textContent = `
          .panel, .no-print, .actions { display: none !important; }
          .shell { display: block !important; max-width: 900px !important; margin: 0 auto !important; grid-template-columns: 1fr !important; padding: 20px !important; }
          .sheet { margin: 0 auto; }
        `;
        iframeDoc.head.appendChild(style);
      } catch(e) {
        /* cross-origin fallback: do nothing, iframe shows as-is */
      }
    });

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
