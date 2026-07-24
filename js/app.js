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
          <div>
            <h2 class="text-xl font-medium text-white">Customer Directory & Invoice Manager</h2>
            <p class="text-xs text-[#6B6B70]">Total ${customers.length} Registered Customers in Database</p>
          </div>
          <button onclick="FinfitApp.openAddCustomerModal()" class="px-4 py-2 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 transition flex items-center gap-1.5 shadow-md">
            <i class="fa-solid fa-user-plus text-xs"></i> Add New Customer
          </button>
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

  openAddCustomerModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-md overflow-hidden shadow-2xl p-6";

    modalContent.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-base font-bold text-white">Add New Customer</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleCreateCustomerSubmit(event)" class="space-y-3">
          <div>
            <label class="text-xs text-[#A8A8AD]">Customer Full Name</label>
            <input type="text" id="cust-name" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="e.g. Ramesh Kumar" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Email Address</label>
            <input type="email" id="cust-email" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="ramesh@gmail.com" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Phone Number</label>
            <input type="tel" id="cust-phone" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="+91 98765 43210" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Referral Channel</label>
            <select id="cust-source" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 outline-none">
              <option value="SELF">Direct Website / Self</option>
              <option value="AGENT">Kiosk Agent Referral</option>
              <option value="WALK_IN">Walk-in Office Visit</option>
            </select>
          </div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 mt-2">Create Customer Profile</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateCustomerSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("cust-name").value;
    const email = document.getElementById("cust-email").value;
    const phone = document.getElementById("cust-phone").value;
    const referralSource = document.getElementById("cust-source").value;

    await FinfitAPI.createCustomer({ name, email, phone, referralSource });
    this.closeModal();
    this.showToast(`Customer ${name} added to directory!`, "success");
    this.renderAdminCustomers();
  },

  async openCustomerDocumentsModal(customerId, customerName) {
    const res = await FinfitAPI.fetchCustomerDocuments(customerId);
    const docs = res.data;

    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-2xl overflow-hidden shadow-2xl p-6";

    modalContent.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <div>
            <h3 class="text-base font-bold text-white">${customerName} — Uploaded Documents</h3>
            <p class="text-xs text-[#6B6B70]">Total ${docs.length} document(s) uploaded</p>
          </div>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>

        ${docs.length === 0 ? `
          <div class="p-8 text-center text-xs text-[#6B6B70]">No documents uploaded for this customer yet.</div>
        ` : `
          <div class="divide-y divide-[rgba(255,255,255,0.04)] bg-[#171719] rounded-xl border border-[rgba(255,255,255,0.06)] overflow-hidden">
            ${docs.map(d => `
              <div class="p-4 flex items-center justify-between hover:bg-[#1E1E20] transition">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-xl bg-[#6DA4F8]/15 text-[#6DA4F8] flex items-center justify-center font-bold text-sm">
                    <i class="fa-solid fa-file-pdf"></i>
                  </div>
                  <div>
                    <div class="text-sm font-bold text-white">${d.displayName || 'Client_Document.pdf'}</div>
                    <div class="text-xs text-[#6B6B70]">${d.serviceName} • Application #${d.requestId}</div>
                  </div>
                </div>
                <div class="flex items-center gap-3">
                  <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold ${d.status === 'APPROVED' ? 'bg-[#00B774]/20 text-[#4BB279]' : 'bg-[#FB8222]/20 text-[#FB8222]'}">
                    ${d.status || 'SUBMITTED'}
                  </span>
                  <button onclick="FinfitApp.previewDocumentFile('${d.displayName}', '${d.fileUrl || ''}')" class="px-3.5 py-1.5 bg-white text-[#0A0A0A] font-bold text-xs rounded-lg hover:bg-gray-200 transition">
                    <i class="fa-solid fa-eye mr-1"></i> View File
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  previewDocumentFile(fileName, fileUrl) {
    if (fileUrl && fileUrl.startsWith("data:")) {
      const win = window.open();
      if (win) {
        win.document.write(`
          <html>
            <head><title>Preview - ${fileName}</title></head>
            <body style="margin:0; background:#080808; display:flex; justify-content:center; align-items:center; height:100vh;">
              <iframe src="${fileUrl}" style="width:100%; height:100%; border:none;"></iframe>
            </body>
          </html>
        `);
      }
    } else {
      window.open(fileUrl || "https://example.com/docs/sample_document.pdf", "_blank");
    }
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

  /* ==================== ADMIN MANAGEMENT SECTIONS & MODALS ==================== */

  async renderAdminUsers() {
    const res = await FinfitAPI.fetchUsers();
    const users = res.data.items || res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <div>
            <h2 class="text-xl font-medium text-white">User & Role Management</h2>
            <p class="text-xs text-[#6B6B70]">Manage platform users, assign roles, and create new access accounts</p>
          </div>
          <button onclick="FinfitApp.openAddUserModal()" class="px-4 py-2 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 transition flex items-center gap-1.5">
            <i class="fa-solid fa-user-plus text-xs"></i> Add New User
          </button>
        </div>

        <div class="card-panel p-0 overflow-hidden">
          <div class="p-4 border-b border-[rgba(255,255,255,0.06)] bg-[#171719]/40 flex justify-between items-center text-xs text-[#A8A8AD]">
            <span>Active Platform Accounts (${users.length})</span>
            <span>Roles: ADMIN · AGENT · CUSTOMER</span>
          </div>
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${users.map(u => `
              <div class="p-4 flex items-center justify-between hover:bg-[#171719] transition">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-full bg-[#171719] border border-[rgba(255,255,255,0.06)] text-white flex items-center justify-center font-bold text-xs font-mono">
                    ${u.name.split(' ').map(n=>n[0]).join('')}
                  </div>
                  <div>
                    <div class="text-sm font-semibold text-white">${u.name}</div>
                    <div class="text-xs text-[#6B6B70]">${u.email} • ${u.phone}</div>
                  </div>
                </div>
                <div class="flex items-center gap-4">
                  <span class="text-[11px] px-2.5 py-0.5 rounded-full font-bold ${u.role === 'ADMIN' ? 'bg-[#6DA4F8]/20 text-[#6DA4F8]' : u.role === 'AGENT' ? 'bg-[#00B774]/20 text-[#4BB279]' : 'bg-[#FB8222]/20 text-[#FB8222]'}">
                    ${u.role}
                  </span>
                  <select onchange="FinfitApp.handleRoleChange('${u.id}', this.value)" class="bg-[#171719] text-xs text-white border border-[rgba(255,255,255,0.06)] rounded-lg px-2.5 py-1 outline-none cursor-pointer">
                    <option value="ADMIN" ${u.role === 'ADMIN' ? 'selected' : ''}>ADMIN</option>
                    <option value="AGENT" ${u.role === 'AGENT' ? 'selected' : ''}>AGENT</option>
                    <option value="CUSTOMER" ${u.role === 'CUSTOMER' ? 'selected' : ''}>CUSTOMER</option>
                  </select>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  async handleRoleChange(userId, newRole) {
    await FinfitAPI.updateUserRole(userId, newRole);
    this.showToast(`Updated user role to ${newRole}`, "success");
    this.renderAdminUsers();
  },

  openAddUserModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-md overflow-hidden shadow-2xl p-6";

    modalContent.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-base font-bold text-white">Add New User Account</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleCreateUserSubmit(event)" class="space-y-3">
          <div>
            <label class="text-xs text-[#A8A8AD]">Full Name</label>
            <input type="text" id="usr-name" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="e.g. Vikram Seth" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Email Address</label>
            <input type="email" id="usr-email" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="vikram@finfit.io" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Phone Number</label>
            <input type="tel" id="usr-phone" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="+91 9876543210" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Assign Role</label>
            <select id="usr-role" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 outline-none">
              <option value="CUSTOMER">CUSTOMER</option>
              <option value="AGENT">AGENT</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 mt-2">Create Account</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateUserSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("usr-name").value;
    const email = document.getElementById("usr-email").value;
    const phone = document.getElementById("usr-phone").value;
    const role = document.getElementById("usr-role").value;

    await FinfitAPI.createUser({ name, email, phone, role });
    this.closeModal();
    this.showToast(`User ${name} created successfully!`, "success");
    this.renderAdminUsers();
  },

  async renderAdminKiosks() {
    const res = await FinfitAPI.fetchKiosks();
    const kiosks = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <div>
            <h2 class="text-xl font-medium text-white">Kiosks & Agent Network</h2>
            <p class="text-xs text-[#6B6B70]">Physical franchisee kiosks, walk-in centers & local agents</p>
          </div>
          <button onclick="FinfitApp.openRegisterKioskModal()" class="px-4 py-2 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 transition flex items-center gap-1.5">
            <i class="fa-solid fa-store text-xs"></i> Register Kiosk / Agent
          </button>
        </div>

        <div class="grid grid-cols-2 gap-4">
          ${kiosks.map(k => `
            <div class="card-panel p-5 space-y-3 flex flex-col justify-between">
              <div class="space-y-2">
                <div class="flex justify-between items-start">
                  <div class="flex items-center gap-2.5">
                    <div class="w-8 h-8 rounded-xl bg-[#00B774]/20 text-[#4BB279] flex items-center justify-center font-bold text-sm"><i class="fa-solid fa-shop"></i></div>
                    <div>
                      <h3 class="text-sm font-bold text-white">${k.agentName}</h3>
                      <div class="text-xs text-[#6DA4F8]">${k.city}</div>
                    </div>
                  </div>
                  <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-[#00B774]/20 text-[#4BB279]">ACTIVE</span>
                </div>
                <p class="text-xs text-[#A8A8AD] bg-[#171719] p-2.5 rounded-xl border border-[rgba(255,255,255,0.04)]"><i class="fa-solid fa-location-dot text-[#6B6B70] mr-1.5"></i>${k.address}</p>
              </div>
              <div class="flex justify-between items-center pt-2 border-t border-[rgba(255,255,255,0.06)] text-xs text-[#6B6B70]">
                <span>Registered Clients: <b class="text-white font-mono">${k.customerCount || 0}</b></span>
                <span>Coordinates: <span class="font-mono text-[#A8A8AD]">${k.latitude}, ${k.longitude}</span></span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  openRegisterKioskModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-md overflow-hidden shadow-2xl p-6";

    modalContent.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-base font-bold text-white">Register Kiosk / Agent Center</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleCreateKioskSubmit(event)" class="space-y-3">
          <div>
            <label class="text-xs text-[#A8A8AD]">Agent / Kiosk Name</label>
            <input type="text" id="ksk-agent" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="e.g. Patna Maurya Lok Center" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">City</label>
            <input type="text" id="ksk-city" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="Patna" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Full Physical Address</label>
            <input type="text" id="ksk-addr" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="Shop #12, Maurya Lok Complex" required />
          </div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 mt-2">Register Kiosk</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateKioskSubmit(e) {
    e.preventDefault();
    const agentName = document.getElementById("ksk-agent").value;
    const city = document.getElementById("ksk-city").value;
    const address = document.getElementById("ksk-addr").value;

    await FinfitAPI.createKiosk({ agentName, city, address });
    this.closeModal();
    this.showToast(`Kiosk ${agentName} registered!`, "success");
    this.renderAdminKiosks();
  },

  async renderAdminServices() {
    const res = await FinfitAPI.fetchServices();
    const services = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <div>
            <h2 class="text-xl font-medium text-white">Services Catalogue</h2>
            <p class="text-xs text-[#6B6B70]">Tax, GST, Audit & Corporate Services offered to clients</p>
          </div>
          <button onclick="FinfitApp.openCreateServiceModal()" class="px-4 py-2 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 transition flex items-center gap-1.5">
            <i class="fa-solid fa-plus text-xs"></i> Add New Service
          </button>
        </div>

        <div class="grid grid-cols-2 gap-4">
          ${services.map(s => `
            <div class="card-panel p-5 space-y-3 flex flex-col justify-between">
              <div class="space-y-2">
                <div class="flex justify-between items-start">
                  <h3 class="text-base font-bold text-white">${s.name}</h3>
                  <span class="text-lg font-bold text-[#6DA4F8] font-mono">₹${(s.price || 1999).toLocaleString()}</span>
                </div>
                <p class="text-xs text-[#A8A8AD] line-clamp-2">${s.description || 'Professional consultancy service.'}</p>
              </div>
              <div class="flex justify-between items-center pt-3 border-t border-[rgba(255,255,255,0.06)]">
                <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold ${s.isActive !== false ? 'bg-[#00B774]/20 text-[#4BB279]' : 'bg-[#6B6B70]/20 text-[#6B6B70]'}">
                  ${s.isActive !== false ? 'ACTIVE' : 'INACTIVE'}
                </span>
                <span class="text-xs text-[#6B6B70] font-mono">ID: ${s.id}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  openCreateServiceModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-md overflow-hidden shadow-2xl p-6";

    modalContent.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-base font-bold text-white">Add New Service to Catalogue</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleCreateServiceSubmit(event)" class="space-y-3">
          <div>
            <label class="text-xs text-[#A8A8AD]">Service Title</label>
            <input type="text" id="srv-name" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="e.g. TDS Refund Claim & Appeal" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Price (₹ INR)</label>
            <input type="number" id="srv-price" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="2499" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Service Description</label>
            <textarea id="srv-desc" rows="3" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="Brief description of deliverables and workflow" required></textarea>
          </div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 mt-2">Publish Service</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateServiceSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("srv-name").value;
    const price = Number(document.getElementById("srv-price").value);
    const description = document.getElementById("srv-desc").value;

    await FinfitAPI.createService({ name, price, description });
    this.closeModal();
    this.showToast(`Service "${name}" added to catalogue!`, "success");
    this.renderAdminServices();
  },

  async renderAdminDocuments() {
    const res = await FinfitAPI.fetchDocumentTypes();
    const docTypes = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <div>
            <h2 class="text-xl font-medium text-white">Document Schemas</h2>
            <p class="text-xs text-[#6B6B70]">Required client documents & verification parameters</p>
          </div>
          <button onclick="FinfitApp.openAddDocumentSchemaModal()" class="px-4 py-2 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 transition flex items-center gap-1.5">
            <i class="fa-solid fa-file-circle-plus text-xs"></i> Add Document Schema
          </button>
        </div>

        <div class="card-panel p-0 overflow-hidden">
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${docTypes.map(d => `
              <div class="p-4 flex items-center justify-between hover:bg-[#171719] transition">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-full bg-[#171719] border border-[rgba(255,255,255,0.06)] text-[#6DA4F8] flex items-center justify-center font-bold text-sm">
                    <i class="fa-solid fa-file-contract"></i>
                  </div>
                  <div>
                    <div class="text-sm font-bold text-white">${d.name}</div>
                    <div class="text-xs text-[#6B6B70]">${d.description || 'Client verification document.'}</div>
                  </div>
                </div>
                <div class="flex items-center gap-3">
                  <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold ${d.isRequired ? 'bg-[#00B774]/20 text-[#4BB279]' : 'bg-[#FB8222]/20 text-[#FB8222]'}">
                    ${d.isRequired ? 'MANDATORY' : 'OPTIONAL'}
                  </span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  openAddDocumentSchemaModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-md overflow-hidden shadow-2xl p-6";

    modalContent.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-base font-bold text-white">Create Document Schema</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleCreateDocumentSchemaSubmit(event)" class="space-y-3">
          <div>
            <label class="text-xs text-[#A8A8AD]">Schema Name</label>
            <input type="text" id="doc-name" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="e.g. Form 16 / Income Statement" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Description</label>
            <input type="text" id="doc-desc" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="Employer salary certificate for tax deduction" required />
          </div>
          <div class="flex items-center gap-2 pt-1">
            <input type="checkbox" id="doc-required" checked class="w-4 h-4 accent-[#00B774]" />
            <label for="doc-required" class="text-xs text-white font-medium">Mark as mandatory for client applications</label>
          </div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 mt-2">Save Document Schema</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateDocumentSchemaSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("doc-name").value;
    const description = document.getElementById("doc-desc").value;
    const isRequired = document.getElementById("doc-required").checked;

    await FinfitAPI.createDocumentType({ name, description, isRequired });
    this.closeModal();
    this.showToast(`Document Schema "${name}" created!`, "success");
    this.renderAdminDocuments();
  },

  async renderAdminOffers() {
    const res = await FinfitAPI.fetchOffers();
    const offers = res.data;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <div>
            <h2 class="text-xl font-medium text-white">Taxes & Coupon Rules</h2>
            <p class="text-xs text-[#6B6B70]">GST rates, promotional coupon codes & discount rules</p>
          </div>
          <button onclick="FinfitApp.openCreateOfferModal()" class="px-4 py-2 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 transition flex items-center gap-1.5">
            <i class="fa-solid fa-ticket text-xs"></i> Create Offer / Coupon
          </button>
        </div>

        <div class="grid grid-cols-2 gap-4">
          ${offers.map(o => `
            <div class="card-panel p-5 space-y-3 flex flex-col justify-between">
              <div class="space-y-2">
                <div class="flex justify-between items-center">
                  <span class="text-sm font-bold text-white font-mono bg-[#171719] px-3 py-1 rounded-lg border border-[rgba(255,255,255,0.06)]">${o.code}</span>
                  <span class="text-sm font-bold text-[#4BB279]">${o.discountType === 'PERCENTAGE' ? o.value + '%' : '₹' + o.value} OFF</span>
                </div>
                <p class="text-xs text-[#A8A8AD]">${o.description || 'Special client discount offer.'}</p>
              </div>
              <div class="flex justify-between items-center pt-3 border-t border-[rgba(255,255,255,0.06)] text-xs text-[#6B6B70]">
                <span>Type: <b class="text-white">${o.discountType}</b></span>
                <span class="px-2 py-0.5 rounded-full ${o.isActive !== false ? 'bg-[#00B774]/20 text-[#4BB279]' : 'bg-[#6B6B70]/20 text-[#6B6B70]'} font-semibold">
                  ${o.isActive !== false ? 'ACTIVE' : 'EXPIRED'}
                </span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  openCreateOfferModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-md overflow-hidden shadow-2xl p-6";

    modalContent.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-base font-bold text-white">Create Coupon / Tax Discount Offer</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleCreateOfferSubmit(event)" class="space-y-3">
          <div>
            <label class="text-xs text-[#A8A8AD]">Coupon Code</label>
            <input type="text" id="off-code" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white font-mono uppercase mt-1" placeholder="e.g. TAXFEST50" required />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="text-xs text-[#A8A8AD]">Discount Type</label>
              <select id="off-type" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 outline-none">
                <option value="PERCENTAGE">PERCENTAGE (%)</option>
                <option value="FLAT">FLAT (₹)</option>
              </select>
            </div>
            <div>
              <label class="text-xs text-[#A8A8AD]">Value</label>
              <input type="number" id="off-val" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="20" required />
            </div>
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Description</label>
            <input type="text" id="off-desc" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="20% off on all ITR tax filings" required />
          </div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 mt-2">Publish Offer</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateOfferSubmit(e) {
    e.preventDefault();
    const code = document.getElementById("off-code").value;
    const discountType = document.getElementById("off-type").value;
    const value = document.getElementById("off-val").value;
    const description = document.getElementById("off-desc").value;

    await FinfitAPI.createOffer({ code, discountType, value, description });
    this.closeModal();
    this.showToast(`Coupon ${code.toUpperCase()} created!`, "success");
    this.renderAdminOffers();
  },

  async renderAdminWallet() {
    const res = await FinfitAPI.fetchCommissions();
    const commissions = res.data;

    const totalCommissions = commissions.reduce((sum, c) => sum + (c.amount || 0), 0);

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <div>
            <h2 class="text-xl font-medium text-white">Commissions & Payouts</h2>
            <p class="text-xs text-[#6B6B70]">Kiosk agent earnings, referral payouts & approvals</p>
          </div>
          <div class="text-right">
            <div class="text-xs text-[#6B6B70]">Total Logged Commissions</div>
            <div class="text-lg font-bold text-white font-mono">₹${totalCommissions.toLocaleString()}</div>
          </div>
        </div>

        <div class="card-panel p-0 overflow-hidden">
          <div class="divide-y divide-[rgba(255,255,255,0.04)]">
            ${commissions.map(c => `
              <div class="p-4 flex items-center justify-between hover:bg-[#171719] transition">
                <div>
                  <div class="text-sm font-bold text-white">${c.agentName}</div>
                  <div class="text-xs text-[#6B6B70]">Role: ${c.role} • Application #${c.requestId}</div>
                </div>
                <div class="flex items-center gap-4">
                  <span class="text-sm font-bold text-[#4BB279] font-mono">₹${c.amount}</span>
                  ${c.status === 'PENDING' ? `
                    <button onclick="FinfitApp.handleApproveCommission('${c.id}')" class="px-3.5 py-1.5 bg-[#00B774] text-white hover:bg-[#009E63] rounded-lg text-xs font-bold transition">
                      Approve & Pay Out
                    </button>
                  ` : `
                    <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-[#00B774]/20 text-[#4BB279]">PAID OUT</span>
                  `}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  async handleApproveCommission(id) {
    await FinfitAPI.approveCommission(id);
    this.showToast("Commission payout approved!", "success");
    this.renderAdminWallet();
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
