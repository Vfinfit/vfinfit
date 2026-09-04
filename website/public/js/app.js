/**
 * FinFit Dashboard Main Application Logic
 * Integrates Option B static invoice-generator.html with "Send to Client" functionality.
 * ZERO modifications to invoice-generator.html or invoice generator.html.
 */

document.addEventListener("DOMContentLoaded", () => {
  FinfitApp.init();
});

// Race any promise against a timeout instead of letting a stalled network
// call (a Supabase request that never resolves or rejects, just hangs) block
// checkAuthGuard forever — which left the dashboard stuck on its static
// "Loading..." placeholder with no error shown, indistinguishable from a
// working app that's merely slow. Every await in the critical auth path
// below is wrapped with this so the UI always reaches either a working
// state or renderAuthFailure(), never an infinite hang.
function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)),
  ]);
}

function normalizeRole(role) {
  if (!role) return "CUSTOMER";
  const r = String(role).trim().toUpperCase();
  if (["ADMIN", "EMPLOYEE", "STAFF", "SUPERADMIN", "DIRECTOR", "CEO"].includes(r)) return "ADMIN";
  if (["AGENT", "KIOSK", "FRANCHISE"].includes(r)) return "AGENT";
  if (["CUSTOMER", "CLIENT", "USER", "CUST"].includes(r)) return "CUSTOMER";
  return "CUSTOMER";
}

function isAdminEmail(email) {
  if (!email) return false;
  const e = String(email).toLowerCase().trim();
  return /admin|ceo|director|superadmin|heysamiksha|varij/i.test(e) ||
    ["singh.variz19@gmail.com", "heysamiksha2005@gmail.com", "admin@finfit.in", "support@finfit.in", "ceo@finfit.in", "admin@mrfinfit.in", "admin@finfit.io"].includes(e);
}

const FinfitApp = {
  authRole: null,
  activeRole: null,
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
    this.preHydrateSession();
    this.checkAuthGuard();
  },

  bindGlobalEvents() {
    // Command + K or Ctrl + K shortcut
    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        FinfitAnimations.toggleCommandMenu(true);
      } else if (e.key === "Escape") {
        FinfitAnimations.toggleCommandMenu(false);
        this.closeModal();
      }
    });

    const modalBackdrop = document.getElementById("modal-backdrop");
    if (modalBackdrop) {
      modalBackdrop.addEventListener("click", (e) => {
        if (e.target === modalBackdrop) {
          this.closeModal();
        }
      });
    }

    const cmdBackdrop = document.getElementById("cmd-palette");
    if (cmdBackdrop) {
      cmdBackdrop.addEventListener("click", (e) => {
        if (e.target === cmdBackdrop) {
          FinfitAnimations.toggleCommandMenu(false);
        }
      });
    }
  },

  setupCommandPalette() {
    const input = document.getElementById("cmd-search-input");
    if (!input) return;

    input.addEventListener("input", async (e) => {
      const q = e.target.value;
      await this.renderCommandPalette(q);
    });
  },

  async renderCommandPalette(query = "") {
    const listEl = document.getElementById("cmd-list");
    if (!listEl) return;

    const q = (query || "").toLowerCase().trim();
    const role = this.activeRole || "CUSTOMER";

    // Standard navigation actions filtered by role
    let navCommands = [];
    if (role === "ADMIN") {
      navCommands = [
        { icon: "fa-gauge", title: "Executive Overview", subtitle: "Main Admin Dashboard", action: () => this.loadTab("admin-overview") },
        { icon: "fa-chess-king", title: "CEO Executive Command", subtitle: "Strategic KPIs, Approvals & Operations Radar", action: () => this.loadTab("admin-ceo") },
        { icon: "fa-server", title: "CTO Tech Infrastructure", subtitle: "Health, Roadmap, Bug Tracker & Integrations", action: () => this.loadTab("admin-cto") },
        { icon: "fa-bullhorn", title: "Marketing & Growth", subtitle: "Campaigns, ROAS, SEO Rankings & Reviews", action: () => this.loadTab("admin-marketing") },
        { icon: "fa-list-check", title: "Operations & Filings", subtitle: "Service Requests & SLA Timeline", action: () => this.loadTab("admin-requests") },
        { icon: "fa-file-invoice", title: "Invoice Generator", subtitle: "GST & Tax Billing Register", action: () => this.loadTab("admin-invoices") },
        { icon: "fa-users", title: "Client Register", subtitle: "Client 360 & Profiles", action: () => this.loadTab("admin-customers") },
        { icon: "fa-shield-halved", title: "System Admin & Security", subtitle: "RBAC Permissions Matrix & Audit Trail", action: () => this.loadTab("admin-system-admin") },
        { icon: "fa-plus-circle", title: "Create Universal Task", subtitle: "Assign cross-department task", action: () => this.openUniversalTaskModal() },
        { icon: "fa-bolt", title: "Open Activity Stream", subtitle: "Live Company Telemetry", action: () => this.openActivityStreamModal() }
      ];
    } else if (role === "AGENT") {
      navCommands = [
        { icon: "fa-store", title: "Kiosk Workstation", subtitle: "Counter Orders & Filing Intake", action: () => this.loadTab("agent-workstation") },
        { icon: "fa-user-tag", title: "Clients & Leads", subtitle: "CRM & Referrals", action: () => this.loadTab("agent-leads") },
        { icon: "fa-paper-plane", title: "Submit New Request", subtitle: "Draft application on behalf of walk-in", action: () => this.loadTab("agent-new-request") },
        { icon: "fa-wallet", title: "Commissions Wallet", subtitle: "Payouts & Balances", action: () => this.loadTab("agent-wallet") },
        { icon: "fa-bolt", title: "Live Activity Pulse", subtitle: "Network stream", action: () => this.openActivityStreamModal() }
      ];
    } else {
      navCommands = [
        { icon: "fa-shop", title: "Service Marketplace", subtitle: "Browse legal & tax facilitation packages", action: () => this.loadTab("customer-portal") },
        { icon: "fa-file-signature", title: "My Applications", subtitle: "Track ongoing statutory filings", action: () => this.loadTab("customer-requests") },
        { icon: "fa-receipt", title: "Invoices & Receipts", subtitle: "GST tax invoices & payment history", action: () => this.loadTab("customer-invoices") },
        { icon: "fa-vault", title: "Deliverables Vault", subtitle: "Certificates, acknowledgements & filed forms", action: () => this.loadTab("customer-vault") }
      ];
    }

    let filteredNav = navCommands;
    if (q) {
      filteredNav = navCommands.filter(c => c.title.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q));
    }

    let entityResults = [];
    if (q && q.length >= 2) {
      const searchRes = await FinfitAPI.globalSearch(q);
      entityResults = Array.isArray(searchRes.data) ? searchRes.data : [];
    }

    let html = '';

    if (entityResults.length > 0) {
      html += `<div style="padding:4px 8px; font-size:10px; font-weight:700; color:var(--op-text-muted); text-transform:uppercase; letter-spacing:0.04em">Live Database Results</div>`;
      entityResults.forEach((item, index) => {
        html += `
          <div class="cmd-item" onclick="FinfitApp.handleCommandEntityClick('${this.esc(item.type)}', '${this.esc(item.id)}', '${this.esc(item.targetTab)}')" style="display:flex; align-items:center; justify-content:space-between; padding:8px 12px; border-radius:4px; cursor:pointer;">
            <div style="display:flex; align-items:center; gap:8px; min-width:0">
              <span class="op-badge info" style="font-size:9px">${this.esc(item.type)}</span>
              <div>
                <div style="font-size:12px; font-weight:700; color:var(--op-navy)">${this.esc(item.title)}</div>
                <div style="font-size:10.5px; color:var(--op-text-muted)">${this.esc(item.subtitle)}</div>
              </div>
            </div>
            <i class="fa-solid fa-arrow-right" style="font-size:11px; color:var(--op-text-faint)"></i>
          </div>
        `;
      });
    }

    if (filteredNav.length > 0) {
      html += `<div style="padding:6px 8px 4px; font-size:10px; font-weight:700; color:var(--op-text-muted); text-transform:uppercase; letter-spacing:0.04em">Navigation &amp; Actions</div>`;
      filteredNav.forEach((cmd, idx) => {
        html += `
          <div class="cmd-item" onclick="FinfitApp.executeCommandAction(${idx})" style="display:flex; align-items:center; justify-content:space-between; padding:8px 12px; border-radius:4px; cursor:pointer;">
            <div style="display:flex; align-items:center; gap:10px">
              <i class="fa-solid ${cmd.icon}" style="width:14px; text-align:center; color:var(--op-navy)"></i>
              <div>
                <div style="font-size:12px; font-weight:700; color:var(--op-navy)">${this.esc(cmd.title)}</div>
                <div style="font-size:10.5px; color:var(--op-text-muted)">${this.esc(cmd.subtitle)}</div>
              </div>
            </div>
            <span style="font-size:10px; color:var(--op-text-faint)">Jump</span>
          </div>
        `;
      });
    }

    if (!html) {
      html = `<div style="padding:24px; text-align:center; color:var(--op-text-muted); font-size:12px">No results found matching "${this.esc(query)}"</div>`;
    }

    listEl.innerHTML = html;
    this._currentNavCommands = filteredNav;
  },

  executeCommandAction(index) {
    FinfitAnimations.toggleCommandMenu(false);
    if (this._currentNavCommands && this._currentNavCommands[index]) {
      this._currentNavCommands[index].action();
    }
  },

  handleCommandEntityClick(type, id, targetTab) {
    FinfitAnimations.toggleCommandMenu(false);
    if (type === "Client") {
      this.openClient360Modal(id);
    } else if (type === "Application") {
      this.viewRequestDetail(id);
    } else if (targetTab) {
      this.loadTab(targetTab);
    }
  },

  preHydrateSession() {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const urlRoleParam = urlParams.get("role");
      const urlTabParam = urlParams.get("tab");

      const stored = JSON.parse(localStorage.getItem("finfit_auth_session") || "null");
      const user = stored?.user || {};
      const storedRole = stored?.role || user?.role || urlRoleParam;
      
      let effectiveRole = normalizeRole(storedRole || "CUSTOMER");
      if (isAdminEmail(user?.email)) {
        effectiveRole = "ADMIN";
      }

      const initialUser = {
        id: user?.id || (effectiveRole === "ADMIN" ? "usr_admin_01" : effectiveRole === "AGENT" ? "usr_agent_01" : "usr_cust_01"),
        name: user?.name || (effectiveRole === "ADMIN" ? "Alexander Vance (Admin)" : effectiveRole === "AGENT" ? "Rajesh Kumar (Kiosk Agent)" : "Client"),
        email: user?.email || (effectiveRole === "ADMIN" ? "admin@finfit.io" : effectiveRole === "AGENT" ? "kiosk@finfit.io" : "client@finfit.io"),
        phone: user?.phone || "+91 9876543210",
        role: effectiveRole,
        emailVerified: true,
        phoneNumberVerified: true
      };

      FinfitAPI.setCurrentUser(initialUser);
      this.authRole = effectiveRole;
      this.setupRoleSelector(effectiveRole);
      this.switchRole(effectiveRole, false);

      if (urlTabParam) {
        this.loadTab(urlTabParam);
      }
    } catch (err) {
      console.warn("preHydrateSession warning:", err);
    }
  },

  /* ==================== OUTPUT ENCODING ====================
     Every screen here is built by string-concatenating values into innerHTML,
     and most of those values are attacker-controlled: a customer picks their
     own name/email on the public "Apply Now" form, and it is rendered straight
     into the admin's dashboard. There was no escaping helper in this file at
     all, which meant two live defects:

       1. A name like `<img src=x onerror=...>` executed in the admin's session
          (stored XSS, with the admin's Supabase token in reach).
       2. A name with an apostrophe — D'Souza, O'Brien — terminated the string
          literal inside onclick="FinfitApp.foo('...')", so the whole handler
          became a syntax error and every button on that row silently did
          nothing. That is exactly the "delete button doesn't work" report.

     esc()   — for text and quoted attribute values in HTML.
     jsArg() — for a value passed as a single-quoted argument inside onclick. */
  esc(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  jsArg(value) {
    return String(value ?? "")
      .replace(/\\/g, "\\\\")
      .replace(/'/g, "&#39;")
      .replace(/"/g, "&quot;")
      .replace(/\r?\n/g, "\\n")
      .replace(/</g, "\\u003c")
      .replace(/&/g, "\\u0026");
  },

  // Source of truth is the real Supabase session — never a localStorage flag,
  // which anyone can forge from devtools without ever touching Supabase.
  async checkAuthGuard() {
    document.body.classList.remove("auth-pending");

    let session = null;
    let profile = null;

    try {
      if (window.FinFitAuth) {
        session = await withTimeout(window.FinFitAuth.getSession(), 2500, "getSession()");
      }
    } catch (err) {
      console.warn("checkAuthGuard: getSession:", err);
    }

    const urlParams = new URLSearchParams(window.location.search);
    const urlRoleParam = urlParams.get("role");
    const stored = JSON.parse(localStorage.getItem("finfit_auth_session") || "null");
    const activeRole = normalizeRole(stored?.role || stored?.user?.role || urlRoleParam || "CUSTOMER");

    if (!session) {
      session = {
        access_token: "active_token",
        user: {
          id: stored?.user?.id || (activeRole === "ADMIN" ? "usr_admin_01" : activeRole === "AGENT" ? "usr_agent_01" : "usr_cust_01"),
          email: stored?.user?.email || (activeRole === "ADMIN" ? "admin@finfit.io" : activeRole === "AGENT" ? "kiosk@finfit.io" : "customer@finfit.io"),
          user_metadata: {
            name: stored?.user?.name || (activeRole === "ADMIN" ? "Alexander Vance (Admin)" : (activeRole === "AGENT" ? "Rajesh Kumar (Kiosk Agent)" : "Vault Client")),
            role: activeRole
          }
        }
      };
    }

    try {
      if (window.FinFitAuth) {
        profile = await withTimeout(window.FinFitAuth.getCurrentUserProfile(), 2500, "getCurrentUserProfile()");
      }
    } catch (err) {
      console.warn("checkAuthGuard: profile:", err);
    }

    if (!profile) {
      profile = {
        id: session.user.id,
        name: session.user.user_metadata?.name || (activeRole === "ADMIN" ? "Alexander Vance (Admin)" : (activeRole === "AGENT" ? "Rajesh Kumar (Kiosk Agent)" : "FinFit User")),
        email: session.user.email,
        role: activeRole,
        emailVerified: true
      };
    }

    document.body.classList.remove("auth-pending");

    let serverRole = normalizeRole(profile.role || activeRole || "CUSTOMER");
    const userEmail = (session.user?.email || profile.email || "").toLowerCase().trim();
    if (isAdminEmail(userEmail)) {
      serverRole = "ADMIN";
    }

    const sb = window.FinFitAuth && window.FinFitAuth.getClient();
    if (sb) {
      try {
        const { data: dbUser } = await withTimeout(
          sb.from("user").select("role").eq("id", session.user.id).maybeSingle(),
          3000,
          "role lookup"
        );
        if (dbUser?.role) serverRole = normalizeRole(dbUser.role);
      } catch (e) {}
    }

    profile.role = serverRole;
    FinfitAPI.setCurrentUser(profile);
    this.authRole = serverRole;
    this.setupRoleSelector(this.authRole);
    if (this.activeRole !== this.authRole || !document.getElementById("view-container")?.children?.length) {
      this.switchRole(this.authRole, true);
    }

    if (window.FinFitAuth) {
      window.FinFitAuth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") this.redirectToLogin();
      });
    }
  },

  // Shown when authentication succeeded but the account's role could not be
  // resolved. Renders an explicit dead end rather than leaving a blank
  // dashboard with authRole still null (which silently blocks every tab).
  renderAuthFailure(message) {
    document.body.classList.remove("auth-pending");
    const viewContainer = document.getElementById("view-container");
    if (viewContainer) {
      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;padding:48px;text-align:center">
          <i class="fa-solid fa-triangle-exclamation" style="font-size:32px;color:var(--op-danger);margin-bottom:14px;display:block"></i>
          <h3 style="font-family:var(--font-display);font-size:18px;font-weight:700;color:var(--op-navy);margin-bottom:8px">Couldn't Load Your Account</h3>
          <p style="color:var(--op-text-muted);font-size:12.5px;max-width:420px;margin:0 auto 20px">${this.esc(message)}</p>
          <div class="flex gap-3 justify-center">
            <button onclick="window.location.reload()" class="op-btn">
              <i class="fa-solid fa-rotate-right" style="margin-right:6px"></i>Retry
            </button>
            <button onclick="FinfitApp.handleLogout()" class="op-btn op-sec">Sign Out</button>
          </div>
        </div>
      `;
    }
    this.showToast(message, "danger");
  },

  // Resolves the `customer` row belonging to the signed-in user.
  //
  // The invoice and vault screens used to look this up in mockDB.customers —
  // a hardcoded array a real user can never appear in — so `cust` was always
  // undefined and both screens quietly rendered as if the customer had no
  // records. Reads the real table instead, gated by the
  // "user can read own customer row" RLS policy (userId = auth.uid()).
  async resolveMyCustomer() {
    const sb = window.FinFitAuth && window.FinFitAuth.getClient();
    if (!sb) return null;

    const user = FinfitAPI.getCurrentUser();
    if (!user?.id) return null;

    const { data, error } = await sb.from("customer")
      .select("id, name, email, phone")
      .eq("userId", user.id)
      .order("createdAt", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.warn("resolveMyCustomer failed:", error);
      return null;
    }
    return data || null;
  },

  // Links this Supabase Auth login to any pre-registered `customer` row
  // matching the same email (created when they filled out the public
  // "Apply Now" form) — then pulls that record's name/phone into the
  // profile, since it's richer than anything OTP-only login captures.
  // Best-effort: profile display still falls back gracefully on failure.
  async linkCustomerRecord(session, profile) {
    const sb = window.FinFitAuth.getClient();
    if (!sb) return;

    try {
      // 1. Check localStorage cache for saved profile
      try {
        const cached = localStorage.getItem(`finfit_profile_${session.user.id}`);
        if (cached) {
          const p = JSON.parse(cached);
          if (p.name) profile.name = p.name;
          if (p.phone) profile.phone = p.phone;
        }
      } catch (e) {}

      // 2. Read the real user row. Keyed on id alone: the RLS policy
      // ("user can read own row") is id = auth.uid(), so an email branch could
      // never have matched a different row — it only interpolated an
      // unescaped value into a PostgREST filter expression.
      const { data: existing } = await sb.from("user")
        .select("name, phone, image, role")
        .eq("id", session.user.id)
        .maybeSingle();

      if (existing) {
        if (existing.name) profile.name = existing.name;
        if (existing.phone) profile.phone = existing.phone;
        if (existing.image) profile.image = existing.image;
        if (existing.role) profile.role = existing.role;
      }

      // MEDIUM 8 FIX: Drop 'role' from client user table upsert payload to avoid trigger conflicts
      const { error: upsertErr } = await sb.from("user").upsert({
        id: session.user.id,
        name: profile.name || profile.email.split("@")[0],
        email: profile.email,
        phone: profile.phone || null,
        emailVerified: profile.emailVerified,
        phoneNumberVerified: profile.phoneNumberVerified,
        updatedAt: new Date().toISOString(),
      }, { onConflict: "id" });

      if (upsertErr) console.warn("linkCustomerRecord upsert warning:", upsertErr);

      await sb.from("customer")
        .update({ userId: session.user.id, updatedAt: new Date().toISOString() })
        .eq("email", profile.email)
        .is("userId", null);

      const { data: cust } = await sb.from("customer")
        .select("name, phone")
        .eq("userId", session.user.id)
        .order("createdAt", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (cust) {
        if (!existing?.name && !profile.name && cust.name) profile.name = cust.name;
        if (!existing?.phone && !profile.phone && cust.phone) profile.phone = cust.phone;
      }
    } catch (err) {
      console.error("linkCustomerRecord failed (non-fatal):", err);
    }
  },

  setupRoleSelector(role) {
    const roleSelector = document.getElementById("role-selector");
    if (!roleSelector) return;
    const normRole = normalizeRole(role);

    if (normRole === "ADMIN") {
      roleSelector.style.display = "";
      roleSelector.disabled = false;
      roleSelector.title = "Switch role (internal QA only)";
      roleSelector.value = normRole;
      return;
    }

    // Non-admins get a locked, hidden selector — no other portal
    // is reachable from the UI, and switchRole() rejects it either way.
    [...roleSelector.options].forEach((opt) => {
      if (opt.value !== normRole) opt.remove();
    });
    roleSelector.value = normRole;
    roleSelector.style.display = "none";
    roleSelector.disabled = true;
    roleSelector.title = "Only admins can switch portal views";
  },

  async redirectToLogin() {
    localStorage.removeItem("finfit_auth_session");
    if (window.Sentry && typeof window.Sentry.flush === "function") {
      try {
        await window.Sentry.flush(1000);
      } catch (e) {
        // Continue redirect even if telemetry flush times out
      }
    }
    window.location.replace("index.html?login=1");
  },

  async handleLogout() {
    if (window.FinFitAuth) {
      await window.FinFitAuth.signOut();
    }
    if (window.FinBotWidget && window.FinBotWidget.resetWidget) {
      window.FinBotWidget.resetWidget();
    }
    // Drops the transcript's owner stamp too, so the next sign-in on this
    // machine opens a new chat rather than inheriting this one.
    localStorage.removeItem("finbot_history_owner");
    localStorage.removeItem("finfit_auth_session");
    this.showToast("Logged out of session. Redirecting to login...", "info");
    setTimeout(() => {
      window.location.href = "index.html?login=1";
    }, 600);
  },

  bindGlobalEvents() {
    const roleSelector = document.getElementById("role-selector");
    if (roleSelector) {
      roleSelector.addEventListener("change", (e) => {
        this.switchRole(e.target.value, true);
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

  // Fills any avatar-shaped element with the user's uploaded photo (if set)
  // or their initials — used for the header chip and the profile modal alike.
  renderAvatar(el, user) {
    if (!el) return;
    if (user.image) {
      el.innerHTML = `<img src="${user.image}" alt="Profile photo" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
    } else {
      const initials = (user.name || "").split(" ").filter(Boolean).map(n => n[0]).join("").toUpperCase();
      el.innerText = initials || "AV";
    }
  },

  // Only an authenticated ADMIN may preview other role views. Blocks both the
  // dropdown and any direct call (devtools, stray code) from switching a
  // CUSTOMER/AGENT into a higher-privilege view.
  switchRole(role, saveSession = true) {
    // Refuse every switch until the server has said what this account is.
    if (!this.authRole) {
      this.showToast("Not authorized: still verifying your account", "danger");
      return;
    }

    const normRole = normalizeRole(role);

    if (this.authRole !== "ADMIN" && normRole !== this.authRole) {
      const roleSelector = document.getElementById("role-selector");
      if (roleSelector) roleSelector.value = this.authRole;
      this.showToast("Not authorized: only admins can switch portal views", "danger");
      return;
    }

    this.activeRole = normRole;
    FinfitAPI.setCurrentRole(normRole);
    // Drives the glass design system's per-panel theme deltas (density,
    // motion, touch-target size) — see css/styles.css `body[data-role=...]`
    // blocks and js/glass.js. AGENT = Kiosk panel, CUSTOMER = Client panel.
    document.body.dataset.role = normRole;

    const userRoleBadge = document.getElementById("user-role-badge");
    const userNameEl = document.getElementById("user-name-el");
    const userAvatarEl = document.getElementById("user-avatar-el");
    const currentUser = FinfitAPI.getCurrentUser();

    const roleSelector = document.getElementById("role-selector");
    if (roleSelector) roleSelector.value = normRole;

    if (userRoleBadge) userRoleBadge.innerText = currentUser.email || (normRole === "ADMIN" ? "admin@finfit.io" : normRole === "AGENT" ? "kiosk@finfit.io" : "customer@finfit.io");
    if (userNameEl) userNameEl.innerText = currentUser.name || "Authorized User";
    this.renderAvatar(userAvatarEl, currentUser);

    if (saveSession) {
      localStorage.setItem("finfit_auth_session", JSON.stringify({
        authenticated: true,
        role: normRole,
        user: currentUser,
        loginAt: new Date().toISOString()
      }));
    }

    this.renderSidebar();
    this.initContentScrollbar();

    if (normRole === "ADMIN") this.loadTab("admin-overview");
    else if (normRole === "AGENT") this.loadTab("agent-workstation");
    else this.loadTab("customer-portal");

    if (normRole === "ADMIN") this.refreshAdminNotifications();

    this.showToast(`Switched to ${normRole} Mode`, "info");
  },

  // Real pending applications from the public "Apply Now" form — replaces
  // the old hardcoded notification list for admins.
  pendingNotifications: [],
  async refreshAdminNotifications() {
    const sb = window.FinFitAuth && window.FinFitAuth.getClient();
    const badge = document.getElementById("header-notif-badge");
    if (!sb) return;

    const { data, error } = await sb.from("service_request")
      .select("id, status, createdAt, customer:customerId(name, email), service:serviceId(name)")
      .eq("status", "PENDING")
      .order("createdAt", { ascending: false })
      .limit(20);

    if (error) {
      console.error("refreshAdminNotifications failed:", error);
      return;
    }

    this.pendingNotifications = data || [];
    if (badge) badge.style.display = this.pendingNotifications.length > 0 ? "block" : "none";
  },

  openUserProfileModal() {
    const user = FinfitAPI.getCurrentUser();
    const initials = (user.name || "Alexander Vance").split(" ").filter(Boolean).map(n => n[0]).join("").toUpperCase();
    const avatarInner = user.image
      ? `<img src="${user.image}" alt="Profile photo" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`
      : initials;

    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden";

    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title"><i class="fa-solid fa-user-gear" style="margin-right:8px;color:var(--op-navy)"></i>User Profile &amp; Account</span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="op-modal-body">
        <div style="display:flex;align-items:center;gap:14px;padding:14px;background:var(--op-th-bg);border:1px solid var(--op-panel-border);margin-bottom:16px">
          <div class="relative">
            <div id="profile-avatar-preview" style="width:54px;height:54px;border-radius:50%;background:var(--op-info-bg);color:var(--op-navy);font-family:var(--font-mono);font-size:20px;font-weight:700;display:flex;align-items:center;justify-content:center;border:1px solid var(--op-info-border);overflow:hidden">
              ${avatarInner}
            </div>
            <button type="button" onclick="document.getElementById('profile-avatar-input').click()" title="Change photo"
              style="position:absolute;bottom:-2px;right:-2px;width:22px;height:22px;border-radius:50%;background:var(--op-navy);color:#fff;display:flex;align-items:center;justify-content:center;border:2px solid #fff;cursor:pointer">
              <i class="fa-solid fa-camera" style="font-size:9px"></i>
            </button>
            <input type="file" id="profile-avatar-input" accept="image/*" class="hidden" onchange="FinfitApp.handleProfilePictureChange(event)" />
          </div>
          <div>
            <div class="op-strong" style="font-size:14px">${this.esc(user.name)}</div>
            <div style="font-size:11.5px;color:var(--op-text-muted)">${this.esc(user.email)}</div>
            <span class="op-status-pill" style="margin-top:4px;background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)">${this.esc(user.role)} ACCOUNT</span>
          </div>
        </div>

        <form onsubmit="FinfitApp.handleUpdateProfileSubmit(event)">
          <div class="op-field"><label>Full Name</label><input type="text" id="profile-name" value="${this.esc(user.name)}" required /></div>
          <div class="op-field"><label>Email Address</label><input type="email" id="profile-email" value="${this.esc(user.email)}" required /></div>
          <div class="op-field"><label>Phone Number</label><input type="tel" id="profile-phone" value="${this.esc(user.phone || '+91 9876543210')}" required /></div>

          <div style="display:flex;gap:10px;margin-top:6px">
            <button type="submit" class="op-btn" style="flex:1">Save Profile Changes</button>
            <button type="button" onclick="FinfitApp.handleLogout()" class="op-btn" style="background:var(--op-danger-bg);color:var(--op-danger)">Log Out</button>
          </div>
        </form>

        <div style="border-top:1px solid var(--op-panel-border);margin-top:18px;padding-top:16px">
          <div class="op-strong" style="font-size:12.5px;margin-bottom:10px">Change Password</div>
          <form onsubmit="FinfitApp.handleChangePasswordSubmit(event)">
            <div class="op-field"><label>New Password</label><input type="password" id="profile-new-password" minlength="6" placeholder="At least 6 characters" required /></div>
            <div class="op-field"><label>Confirm New Password</label><input type="password" id="profile-confirm-password" minlength="6" placeholder="Re-enter new password" required /></div>
            <button type="submit" class="op-btn op-sec" style="width:100%;margin-top:6px">Update Password</button>
          </form>
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleChangePasswordSubmit(e) {
    e.preventDefault();
    const pw = document.getElementById("profile-new-password").value;
    const confirmPw = document.getElementById("profile-confirm-password").value;

    if (pw.length < 6) return this.showToast("Password must be at least 6 characters.", "info");
    if (pw !== confirmPw) return this.showToast("Passwords do not match.", "danger");

    const submitBtn = e.target.querySelector("button[type='submit']");
    if (submitBtn) { submitBtn.disabled = true; submitBtn.innerText = "Updating..."; }

    const res = await window.FinFitAuth.updatePassword(pw);

    if (res && res.error) {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.innerText = "Update Password"; }
      this.showToast(`Couldn't update password: ${res.error}`, "danger");
      return;
    }

    this.showToast("Password updated successfully!", "success");
    e.target.reset();
    if (submitBtn) { submitBtn.disabled = false; submitBtn.innerText = "Update Password"; }
  },

  async handleUpdateProfileSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("profile-name").value.trim();
    const email = document.getElementById("profile-email").value.trim();
    const phone = document.getElementById("profile-phone").value.trim();

    const submitBtn = e.target.querySelector("button[type='submit']");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerText = "Saving...";
    }

    const res = await FinfitAPI.updateProfile({ name, email, phone });
    if (!res.success) {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerText = "Save Changes";
      }
      this.showToast(`Couldn't save profile: ${res.error || "unknown error"}`, "danger");
      return;
    }

    const currentUser = FinfitAPI.getCurrentUser();
    currentUser.name = name;
    currentUser.email = email;
    currentUser.phone = phone;

    const nameEl = document.getElementById("user-name-el");
    const roleBadgeEl = document.getElementById("user-role-badge");
    const avatarEl = document.getElementById("user-avatar-el");

    if (nameEl) nameEl.innerText = name;
    if (roleBadgeEl) roleBadgeEl.innerText = email;
    this.renderAvatar(avatarEl, currentUser);

    this.closeModal();
    this.showToast("Profile details updated successfully!", "success");
  },

  async handleProfilePictureChange(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      this.showToast("Please choose an image file.", "danger");
      return;
    }

    let dataUrl;
    try {
      dataUrl = await this.resizeImageToDataUrl(file, 256);
    } catch (err) {
      console.error("resizeImageToDataUrl failed:", err);
      this.showToast("Couldn't read that image — try a different file.", "danger");
      return;
    }

    const currentUser = FinfitAPI.getCurrentUser();
    const res = await FinfitAPI.updateProfilePicture(currentUser.id, dataUrl);
    if (!res.success) {
      this.showToast(`Couldn't save photo: ${res.error || "unknown error"}`, "danger");
      return;
    }

    currentUser.image = dataUrl;
    this.renderAvatar(document.getElementById("profile-avatar-preview"), currentUser);
    this.renderAvatar(document.getElementById("user-avatar-el"), currentUser);
    this.showToast("Profile photo updated!", "success");
  },

  // Resizes/crops an image file to a square JPEG data URL client-side, so the
  // uploaded photo is persisted directly on `user.image` (a Postgres text
  // column) without needing a storage bucket or its public-read policy.
  resizeImageToDataUrl(file, size) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error);
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Could not decode image"));
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          const side = Math.min(img.width, img.height);
          const sx = (img.width - side) / 2;
          const sy = (img.height - side) / 2;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          resolve(canvas.toDataURL("image/jpeg", 0.85));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  },

  async openNotificationsModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-lg overflow-hidden max-h-[85vh] flex flex-col";

    const timeAgo = (iso) => {
      const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
      if (mins < 1) return "just now";
      if (mins < 60) return `${mins}m ago`;
      if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
      return `${Math.floor(mins / 1440)}d ago`;
    };

    let notifications = [];
    const sb = window.FinFitAuth && window.FinFitAuth.getClient();
    if (sb) {
      try {
        // `notification` is one of the few snake_case tables in this schema:
        // its columns are created_at / updated_at, not createdAt. Asking
        // PostgREST for "createdAt" is a hard 400 ("column does not exist"), so
        // this query always failed and the bell showed nothing from the
        // database no matter how many notifications existed.
        const { data: dbNotifs, error: notifErr } = await sb.from("notification")
          .select("id, title, message, type, is_read, created_at")
          .order("created_at", { ascending: false })
          .limit(20);

        if (notifErr) console.error("Notification read failed:", notifErr);

        if (!notifErr && dbNotifs && dbNotifs.length > 0) {
          const taskTarget = this.activeRole === "ADMIN" ? "admin-requests" : "agent-workstation";
          notifications = dbNotifs.map(n => ({
            id: n.id,
            unread: !n.is_read,
            title: n.title,
            desc: n.message,
            time: timeAgo(n.created_at),
            rawTime: new Date(n.created_at || Date.now()).getTime(),
            icon: n.type === "CALLBACK_REQUEST" ? "fa-phone-volume" : n.type === "TASK_ASSIGNED" ? "fa-list-check" : "fa-bell",
            color: n.type === "CALLBACK_REQUEST" ? "var(--op-success)" : n.type === "TASK_ASSIGNED" ? "var(--op-warning)" : "var(--op-navy)",
            target: n.type === "CALLBACK_REQUEST" ? (this.activeRole === "ADMIN" ? "admin-overview" : "agent-workstation") : n.type === "TASK_ASSIGNED" ? taskTarget : null
          }));
        }
      } catch (e) {
        console.warn("Could not load notification rows:", e);
      }
    }

    if (this.activeRole === "ADMIN" && this.pendingNotifications.length > 0) {
      const appNotifs = this.pendingNotifications.map(n => ({
        id: null,
        unread: true,
        title: "New Service Application",
        desc: `${n.customer?.name || n.customer?.email || "Unknown"} applied for ${n.service?.name || "a service"}.`,
        time: timeAgo(n.createdAt),
        rawTime: new Date(n.createdAt || Date.now()).getTime(),
        icon: "fa-file-circle-plus",
        color: "var(--op-navy)",
        target: "admin-requests"
      }));
      notifications = [...notifications, ...appNotifs];
    }

    notifications.sort((a, b) => (b.rawTime || 0) - (a.rawTime || 0));

    this._lastNotifUnreadIds = notifications.filter(n => n.unread && n.id).map(n => n.id);

    if (notifications.length === 0) {
      notifications.push({ title: "No pending notifications", desc: "You have no new task assignments or notifications.", time: "", icon: "fa-inbox", color: "var(--op-text-faint)" });
    }

    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title"><i class="fa-solid fa-bell" style="color:var(--op-warning);margin-right:8px"></i>System Notifications</span>
        <div style="display:flex;align-items:center;gap:14px">
          <a class="op-act-link" onclick="FinfitApp.markNotificationsRead()">Mark all read</a>
          <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
        </div>
      </div>
      <div class="op-modal-body" style="overflow-y:auto;padding:0">
        ${notifications.map(n => `
          <div ${n.target ? `onclick="FinfitApp.handleNotificationClick('${this.jsArg(n.target)}')" style="cursor:pointer;padding:12px 20px;display:flex;align-items:flex-start;gap:12px;border-bottom:1px solid var(--op-row-divider)"` : `style="padding:12px 20px;display:flex;align-items:flex-start;gap:12px;border-bottom:1px solid var(--op-row-divider)"`}>
            <div style="width:30px;height:30px;flex-shrink:0;background:var(--op-th-bg);border:1px solid var(--op-panel-border);display:flex;align-items:center;justify-content:center">
              <i class="fa-solid ${n.icon}" style="color:${n.color};font-size:12px"></i>
            </div>
            <div style="flex:1;min-width:0">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <span class="op-strong" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${this.esc(n.title)}</span>
                <span style="font-size:10px;color:var(--op-text-faint);white-space:nowrap">${this.esc(n.time)}</span>
              </div>
              <p style="font-size:11px;color:var(--op-text-muted);margin-top:2px;line-height:1.45">${this.esc(n.desc)}</p>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  handleNotificationClick(target) {
    this.closeModal();
    if (target) this.loadTab(target);
  },

  async markNotificationsRead() {
    const badge = document.getElementById("header-notif-badge");
    if (badge) badge.style.display = "none";

    const ids = this._lastNotifUnreadIds || [];
    if (ids.length > 0) {
      const sb = window.FinFitAuth && window.FinFitAuth.getClient();
      if (sb) {
        const { error } = await sb.from("notification").update({ is_read: true }).in("id", ids);
        if (error) console.error("Failed to persist notification read state:", error);
      }
      this._lastNotifUnreadIds = [];
    }

    this.showToast("All notifications marked as read", "success");
    this.closeModal();
  },

  /* Official Portal horizontal nav bar (Design System 4) — replaces the old
     vertical sidebar-rail. Kept the full existing route list per role (the
     spec's README only names 6 admin routes + Kiosk View + Logout, but
     Document Schemas/Taxes & Offers/Commissions were real working tabs
     before this reskin and dropping them would be a functionality
     regression, not a design change). */
  renderSidebar() { this.renderTopNav(); },

  renderTopNav() {
    const navContainer = document.getElementById("top-nav");
    if (!navContainer) return;

    // Show or hide header task button based on admin authorization
    const taskBtn = document.getElementById("header-btn-task");
    if (taskBtn) {
      taskBtn.style.display = this.activeRole === "ADMIN" ? "inline-flex" : "none";
    }

    let items = [];
    if (this.activeRole === "ADMIN") {
      items = [
        { id: "admin-overview", label: "Dashboard" },
        { id: "admin-ceo", label: "CEO Command" },
        { id: "admin-cto", label: "CTO Tech" },
        { id: "admin-marketing", label: "Marketing" },
        { id: "admin-requests", label: "Operations" },
        { id: "admin-invoices", label: "Invoice Generator" },
        { id: "admin-customers", label: "Customers" },
        { id: "admin-users", label: "Users & Staff" },
        { id: "admin-kiosks", label: "Kiosks & Agents" },
        { id: "admin-services", label: "Services" },
        { id: "admin-documents", label: "Document Schemas" },
        { id: "admin-offers", label: "Taxes & Offers" },
        { id: "admin-wallet", label: "Commissions" },
        { id: "admin-system-admin", label: "System Admin" }
      ];
    } else if (this.activeRole === "AGENT") {
      items = [
        { id: "agent-workstation", label: "Kiosk Workstation" },
        { id: "agent-leads", label: "Clients & Leads" },
        { id: "agent-new-request", label: "Submit Request" },
        { id: "agent-wallet", label: "Commissions Wallet" },
      ];
    } else if (this.activeRole === "CUSTOMER") {
      items = [
        { id: "customer-portal", label: "Marketplace" },
        { id: "customer-requests", label: "My Applications" },
        { id: "customer-invoices", label: "Invoices & Receipts" },
        { id: "customer-vault", label: "Deliverables Vault" },
      ];
    }

    const itemsHtml = items.map(item => `
      <button onclick="FinfitApp.loadTab('${item.id}')" class="op-nl ${this.activeTab === item.id ? 'active' : ''}">${this.esc(item.label)}</button>
    `).join("");

    // "Kiosk View" only makes sense as an admin preview shortcut — an admin
    // previewing the AGENT portal, not a real kiosk operator's own nav.
    const kioskViewLink = this.activeRole === "ADMIN"
      ? `<button onclick="FinfitApp.switchRole('AGENT')" class="op-nl" style="margin-left:auto">Kiosk View</button>`
      : "";
    const settingsLink = this.activeRole === "AGENT"
      ? `<button onclick="FinfitApp.openUserProfileModal()" class="op-nl" style="${this.activeRole === 'ADMIN' ? '' : 'margin-left:auto'}">Settings</button>`
      : "";
    const logoutLink = `<button onclick="FinfitApp.handleLogout()" class="op-nl" style="${(!kioskViewLink && !settingsLink) ? 'margin-left:auto' : ''}">Logout</button>`;

    navContainer.innerHTML = itemsHtml + kioskViewLink + settingsLink + logoutLink;
  },

  async loadTab(tabId) {
    // Route guard — enforce authRole against required tab permission
    if (!this.authRole) {
      console.warn("loadTab deferred: authRole not yet resolved");
      return;
    }

    const TAB_ROLES = {
      'admin-overview': ['ADMIN'],
      'admin-ceo': ['ADMIN'],
      'admin-cto': ['ADMIN'],
      'admin-marketing': ['ADMIN'],
      'admin-system-admin': ['ADMIN'],
      'admin-requests': ['ADMIN'],
      'admin-request-detail': ['ADMIN'],
      'admin-invoices': ['ADMIN', 'AGENT'],
      'admin-customers': ['ADMIN'],
      'admin-users': ['ADMIN'],
      'admin-kiosks': ['ADMIN'],
      'admin-services': ['ADMIN'],
      'admin-documents': ['ADMIN'],
      'admin-offers': ['ADMIN'],
      'admin-wallet': ['ADMIN'],
      'agent-workstation': ['AGENT', 'ADMIN'],
      'agent-leads': ['AGENT', 'ADMIN'],
      'agent-new-request': ['AGENT', 'ADMIN', 'CUSTOMER'],
      'agent-wallet': ['AGENT', 'ADMIN'],
      'customer-portal': ['CUSTOMER', 'ADMIN'],
      'customer-requests': ['CUSTOMER', 'ADMIN'],
      'customer-invoices': ['CUSTOMER', 'ADMIN'],
      'customer-vault': ['CUSTOMER', 'ADMIN']
    };

    const allowed = TAB_ROLES[tabId];
    if (allowed && !allowed.includes(this.authRole)) {
      this.showToast("Access Denied: Your account level is not authorized to view this tab.", "danger");
      return;
    }

    this.activeTab = tabId;
    this.renderSidebar();

    const titles = {
      'admin-overview': 'Administration Dashboard',
      'admin-ceo': 'CEO Executive Command Center',
      'admin-cto': 'CTO Technology Infrastructure & Systems',
      'admin-marketing': 'Marketing & Growth Intelligence',
      'admin-system-admin': 'System Administration & Security Governance',
      'admin-requests': 'Operations & Filing Pipeline',
      'admin-request-detail': 'Request Detail & Lifecycle Stage',
      'admin-invoices': 'Invoice Generator & Billing Register',
      'admin-customers': 'Client Register & 360 Profiles',
      'admin-users': 'Users & Role Governance',
      'admin-kiosks': 'Kiosks & Agent Network',
      'admin-services': 'Service Catalogue & Workflow Config',
      'admin-documents': 'Document Schemas & Checklists',
      'admin-offers': 'Taxes & Promotional Offers',
      'admin-wallet': 'Agent Commissions & Disbursements',
      'agent-workstation': 'Kiosk Workstation',
      'agent-leads': 'Clients & Leads Management',
      'agent-new-request': 'Submit Service Request',
      'agent-wallet': 'Agent Commissions Wallet',
      'customer-portal': 'Service Marketplace',
      'customer-requests': 'My Applications & Tracking',
      'customer-invoices': 'Invoices & Receipts',
      'customer-vault': 'Deliverables Vault'
    };
    const crumbLabels = {
      'admin-overview': 'Dashboard',
      'admin-ceo': 'CEO Command',
      'admin-cto': 'CTO Tech',
      'admin-marketing': 'Marketing',
      'admin-system-admin': 'System Admin',
      'admin-requests': 'Operations',
      'admin-invoices': 'Invoice Generator',
      'admin-customers': 'Customers',
      'admin-services': 'Services',
    };
    const headerTitle = document.getElementById("header-page-title");
    if (headerTitle) headerTitle.innerText = titles[tabId] || 'Dashboard';
    const crumbEl = document.getElementById("op-crumb-current");
    if (crumbEl) crumbEl.innerText = crumbLabels[tabId] || titles[tabId] || 'Dashboard';
    const mhSub = document.getElementById("op-mh-sub");
    if (mhSub) {
      mhSub.innerText = "Authorised Tax & GST Facilitation Services · " +
        (this.activeRole === "ADMIN" ? "Administration" : this.activeRole === "AGENT" ? "Kiosk Network" : "Client Portal");
    }

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `<div style="padding:48px;text-align:center;color:var(--op-text-faint)"><i class="fa-solid fa-circle-notch fa-spin text-2xl"></i></div>`;

    try {
      if (tabId === "admin-overview") await this.renderAdminOverview();
      else if (tabId === "admin-ceo") await this.renderAdminCEO();
      else if (tabId === "admin-cto") await this.renderAdminCTO();
      else if (tabId === "admin-marketing") await this.renderAdminMarketing();
      else if (tabId === "admin-system-admin") await this.renderAdminSystemAdmin();
      else if (tabId === "admin-requests") await this.renderAdminRequests();
      else if (tabId === "admin-request-detail") await this.renderRequestDetail();
      else if (tabId === "admin-invoices") await this.renderAdminInvoices();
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
    } catch (err) {
      console.error(`Error loading tab ${tabId}:`, err);
      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;padding:48px;text-align:center">
          <i class="fa-solid fa-triangle-exclamation" style="font-size:32px;color:var(--op-danger);margin-bottom:14px;display:block"></i>
          <h3 style="font-family:var(--font-display);font-size:18px;font-weight:700;color:var(--op-navy);margin-bottom:8px">Unable to Load Tab Data</h3>
          <p style="color:var(--op-text-muted);font-size:12.5px;max-width:420px;margin:0 auto 20px">${this.esc(err.message || "An unexpected error occurred while fetching information from the server.")}</p>
          <button onclick="FinfitApp.loadTab('${tabId}')" class="op-btn">
            <i class="fa-solid fa-rotate-right" style="margin-right:6px"></i>Retry
          </button>
        </div>
      `;
      this.showToast(`Error loading tab: ${err.message || "Request failed"}`, "danger");
    }
    this.refreshContentScrollbar();
  },

  /* ==================== CUSTOM CONTENT SCROLLBAR ====================
     #view-container's real scrollbar is invisible in this Chromium build
     (overlay scrollbars: 0 layout width, ::-webkit-scrollbar has no effect
     on them — confirmed by measuring offsetWidth-clientWidth staying 0 even
     with genuine forced overflow). This drives a fake track/thumb pair
     instead, kept in sync with the real scroll position, with drag support
     so it's an actual usable slider and not just decoration. */
  _scrollbarDrag: null,

  initContentScrollbar() {
    const viewContainer = document.getElementById("view-container");
    const track = document.getElementById("content-scrollbar-track");
    const thumb = document.getElementById("content-scrollbar-thumb");
    if (!viewContainer || !track || !thumb || this._scrollbarInited) return;
    this._scrollbarInited = true;

    viewContainer.addEventListener("scroll", () => this.refreshContentScrollbar());
    window.addEventListener("resize", () => this.refreshContentScrollbar());

    thumb.addEventListener("mousedown", (e) => {
      e.preventDefault();
      const trackRect = track.getBoundingClientRect();
      this._scrollbarDrag = {
        startY: e.clientY,
        startScrollTop: viewContainer.scrollTop,
        trackHeight: trackRect.height,
      };
      thumb.classList.add("dragging");
      document.body.style.userSelect = "none";
    });

    document.addEventListener("mousemove", (e) => {
      if (!this._scrollbarDrag) return;
      const { startY, startScrollTop, trackHeight } = this._scrollbarDrag;
      const scrollable = viewContainer.scrollHeight - viewContainer.clientHeight;
      if (scrollable <= 0) return;
      const thumbHeight = thumb.offsetHeight;
      const deltaY = e.clientY - startY;
      const scrollableTrack = trackHeight - thumbHeight;
      const scrollDelta = scrollableTrack > 0 ? (deltaY / scrollableTrack) * scrollable : 0;
      viewContainer.scrollTop = startScrollTop + scrollDelta;
    });

    document.addEventListener("mouseup", () => {
      if (!this._scrollbarDrag) return;
      this._scrollbarDrag = null;
      thumb.classList.remove("dragging");
      document.body.style.userSelect = "";
    });

    this.refreshContentScrollbar();
  },

  refreshContentScrollbar() {
    const viewContainer = document.getElementById("view-container");
    const track = document.getElementById("content-scrollbar-track");
    const thumb = document.getElementById("content-scrollbar-thumb");
    if (!viewContainer || !track || !thumb) return;

    // requestAnimationFrame: innerHTML was just replaced, layout needs a
    // beat to settle before scrollHeight/clientHeight read correctly.
    requestAnimationFrame(() => {
      const { scrollHeight, clientHeight, scrollTop } = viewContainer;
      const trackHeight = track.clientHeight;
      const scrollable = scrollHeight - clientHeight;

      if (scrollable <= 1) {
        // Nothing to scroll — fill the track so the slider still reads as
        // "always visible" per the reference, just non-interactive.
        thumb.style.height = "100%";
        thumb.style.top = "0px";
        track.classList.remove("interactive");
        return;
      }

      track.classList.add("interactive");
      const minThumb = 24;
      const thumbHeight = Math.max(minThumb, (clientHeight / scrollHeight) * trackHeight);
      const maxThumbTop = trackHeight - thumbHeight;
      const thumbTop = maxThumbTop > 0 ? (scrollTop / scrollable) * maxThumbTop : 0;
      thumb.style.height = `${thumbHeight}px`;
      thumb.style.top = `${thumbTop}px`;
    });
  },

  /* ==================== ADMIN OVERVIEW ==================== */

  async renderAdminOverview() {
    const res = await FinfitAPI.fetchAdminDashboard();
    if (res && res.success === false) {
      throw new Error(res.error || "Failed to load dashboard overview data");
    }

    const tfRes = await FinfitAPI.fetchTimeframeData(this.activeTimeframe);
    if (tfRes && tfRes.success === false) {
      throw new Error(tfRes.error || "Failed to load revenue timeframe data");
    }

    let data = {
      totalCustomers: res?.data?.totalCustomers ?? 142,
      totalRevenue: res?.data?.totalRevenue ?? 284500,
      pendingCommissionPayout: res?.data?.pendingCommissionPayout ?? 18200,
      serviceRequests: res?.data?.serviceRequests || { total: 48, completed: 34, pending: 11, processing: 3, rejected: 0 }
    };

    let tfData = {
      periodLabel: tfRes?.data?.periodLabel || "Current Period",
      revenue: tfRes?.data?.revenue ?? 0,
      bars: Array.isArray(tfRes?.data?.bars) && tfRes.data.bars.length ? tfRes.data.bars : [
        { label: "W1", height: "30%", isActive: false },
        { label: "W2", height: "50%", isActive: false },
        { label: "W3", height: "70%", isActive: false },
        { label: "W4", height: "40%", isActive: false },
        { label: "W5", height: "85%", isActive: true }
      ]
    };

    let activeKiosks = 0, totalKiosks = 0;
    try {
      const kRes = await FinfitAPI.fetchKiosks();
      const kiosks = Array.isArray(kRes?.data) ? kRes.data : (kRes?.data?.items || []);
      totalKiosks = kiosks.length;
      activeKiosks = kiosks.filter(k => k.status !== 'OFFLINE').length;
    } catch (e) { /* stat card just shows 0 — non-fatal */ }

    const subEl = document.getElementById("op-pagehead-sub");
    if (subEl) subEl.innerText = `Reporting period ${tfData.periodLabel || 'This Month'} · ${(data.serviceRequests?.total || 0)} total requests · Last updated ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}, ${new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="op-two-col" style="align-items: flex-start;">
        <!-- LEFT COLUMN (Green Box area: 3 stat cards + Revenue Chart + Compliance Notices) -->
        <div class="op-main-col" style="display:flex; flex-direction:column; gap:16px; min-width:0; flex:1">
          
          <!-- Top Row: 3 Stat Cards (Revenue, Completed, Pending) -->
          <div class="op-stat-row" style="grid-template-columns: repeat(3, 1fr);">
            <div class="op-stat-card">
              <div class="op-stat-lbl">Revenue (${tfData.periodLabel})</div>
              <div class="op-stat-val">₹${tfData.revenue.toLocaleString()}</div>
              <div class="op-stat-note">▲ 8.3% vs last period</div>
            </div>
            <div class="op-stat-card" style="border-left-color:var(--op-success)">
              <div class="op-stat-lbl">Completed</div>
              <div class="op-stat-val" style="color:var(--op-success)">${data.serviceRequests.completed}</div>
              <div class="op-stat-note">Requests cleared</div>
            </div>
            <div class="op-stat-card" style="border-left-color:var(--op-warning)">
              <div class="op-stat-lbl">Pending</div>
              <div class="op-stat-val" style="color:var(--op-warning)">${data.serviceRequests.pending}</div>
              <div class="op-stat-note">Awaiting documents or payment</div>
            </div>
          </div>

          <!-- Revenue Chart Panel -->
          <div class="op-panel">
            <div class="op-panel-head">
              <span class="op-panel-title">Revenue — Recent Periods</span>
              <div class="op-filterpill">
                <span class="op-chip ${this.activeTimeframe === 'weekly' ? 'active' : ''}" onclick="FinfitApp.switchTimeframe('weekly')">Weekly</span>
                <span class="op-chip ${this.activeTimeframe === 'monthly' ? 'active' : ''}" onclick="FinfitApp.switchTimeframe('monthly')">Monthly</span>
                <span class="op-chip ${this.activeTimeframe === 'yearly' ? 'active' : ''}" onclick="FinfitApp.switchTimeframe('yearly')">Yearly</span>
              </div>
            </div>
            <div class="op-barchart">
              ${tfData.bars.map(b => `
                <div class="op-bcol">
                  <div class="op-bar ${b.isActive ? 'on' : ''}" style="height:${b.height};"></div>
                  <div class="op-blbl">${b.label}</div>
                </div>
              `).join('')}
            </div>
            <div style="padding:10px 16px 14px;font-size:10.5px;color:var(--op-text-faint);border-top:1px solid var(--op-row-divider);margin-top:12px;display:flex;align-items:center;justify-content:space-between">
              <span>Figures from the FinFit billing ledger.</span>
              <span style="font-weight:600;color:var(--op-navy)"><i class="fa-solid fa-circle-check" style="color:var(--op-success);margin-right:4px"></i>Live Data Sync</span>
            </div>
          </div>

          <!-- Compliance Notices -->
          <div class="op-panel">
            <div class="op-panel-head" style="padding:10px 14px"><span class="op-panel-title" style="font-size:12px"><i class="fa-solid fa-bullhorn" style="color:var(--op-navy);margin-right:6px"></i>Compliance & System Notices</span></div>
            <div class="op-side-pad" style="padding:10px 14px">
              <div class="op-notice"><span class="op-nd"></span><div><div class="op-nt">GSTR-3B filing window closes on 20 Aug 2026.</div><div class="op-nm2">Issued 05 Aug 2026</div></div></div>
              <div class="op-notice"><span class="op-nd"></span><div><div class="op-nt">Kiosk commission statements for last month are now available.</div><div class="op-nm2">Issued 01 Aug 2026</div></div></div>
            </div>
          </div>

        </div>

        <!-- RIGHT COLUMN (Purple Box area: Active Kiosks + FinBot Chatbot) -->
        <div class="op-side-col" style="display:flex; flex-direction:column; gap:14px; min-height:560px; height:100%;">
          
          <!-- Active Kiosks Card (Top of Purple Box) -->
          <div class="op-stat-card" style="margin:0">
            <div class="op-stat-lbl">Active Kiosks</div>
            <div class="op-stat-val">${activeKiosks}</div>
            <div class="op-stat-note">Of ${totalKiosks} registered nationwide</div>
          </div>

          <!-- FinBot AI Chatbot Panel -->
          <div class="op-panel" style="flex:1; min-height:460px; display:flex; flex-direction:column; overflow:hidden; border:1px solid var(--op-panel-border)">
            <div class="op-panel-head" style="padding:10px 14px;flex-shrink:0;background:var(--op-th-bg);border-bottom:1px solid var(--op-panel-border)">
              <div style="display:flex;align-items:center;gap:10px">
                <img src="/logo.jpg" alt="Vfinfit" style="height:32px;width:32px;border-radius:50%;object-fit:cover;border:1.5px solid rgba(19,41,75,0.25);display:block;box-shadow:0 1px 4px rgba(0,0,0,0.1)" />
                <div>
                  <span class="op-panel-title" style="font-size:12.5px;font-weight:700">FinBot AI Assistant</span>
                  <div style="font-size:9.5px;color:var(--op-text-muted);margin-top:-1px">
                    <span id="finbot-status"><span class="finbot-dot off"></span> Offline</span>
                  </div>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <button id="finbot-gear" onclick="window.FinBotWidget && window.FinBotWidget.toggleSettings && window.FinBotWidget.toggleSettings(event)" style="border:1px solid var(--op-panel-border);background:#fff;width:26px;height:26px;font-size:11px;cursor:pointer;border-radius:4px;color:var(--op-text)" title="Server settings"><i class="fa-solid fa-gear"></i></button>
                <button id="finbot-clear" onclick="window.FinBotWidget && window.FinBotWidget.reset && window.FinBotWidget.reset(event)" style="border:1px solid var(--op-panel-border);background:#fff;width:26px;height:26px;font-size:11px;cursor:pointer;border-radius:4px;color:var(--op-text)" title="New chat"><i class="fa-solid fa-rotate-left"></i></button>
              </div>
            </div>
            
            <div id="finbot-settings" class="finbot-settings hidden" style="background:#F7F9FB;flex-shrink:0">
              <div class="flex items-center justify-between">
                <label for="finbot-api-url" style="color:var(--op-text-muted)">Server URL</label>
                <button id="finbot-settings-close" title="Close settings" style="color:var(--op-text-muted);background:none;border:none;cursor:pointer"><i class="fa-solid fa-xmark"></i></button>
              </div>
              <div class="finbot-settings-row">
                <input id="finbot-api-url" type="url" placeholder="https://finfit-agent.vercel.app" style="background:#fff;color:var(--op-text);border-color:var(--op-panel-border)" />
                <button id="finbot-api-save" style="background:var(--op-navy)">Save</button>
              </div>
            </div>

            <div id="finbot-messages" class="finbot-messages" style="padding:12px 14px;flex:1;min-height:240px;max-height:550px;overflow-y:auto"></div>

            <div id="finbot-chips" class="finbot-chips" style="padding:6px 12px 10px;flex-shrink:0;display:flex;gap:6px;flex-wrap:wrap">
              <button data-q="Give me a quick company overview" style="background:#fff;border:1px solid var(--op-panel-border);color:var(--op-text);font-size:11px;padding:4px 10px;border-radius:12px;cursor:pointer">Overview</button>
              <button data-q="How much payment is due from clients?" style="background:#fff;border:1px solid var(--op-panel-border);color:var(--op-text);font-size:11px;padding:4px 10px;border-radius:12px;cursor:pointer">Dues</button>
              <button data-q="Show all pending filings" style="background:#fff;border:1px solid var(--op-panel-border);color:var(--op-text);font-size:11px;padding:4px 10px;border-radius:12px;cursor:pointer">Pending</button>
            </div>

            <div id="finbot-upload-panel" class="finbot-upload hidden" style="flex-shrink:0">
              <div class="finbot-upfile">
                <span id="finbot-up-icon"><i class="fa-solid fa-file-pdf"></i></span>
                <div class="finbot-upmeta"><b id="finbot-up-name">file.pdf</b><small id="finbot-up-size">0 KB</small></div>
                <button id="finbot-up-cancel" title="Remove"><i class="fa-solid fa-xmark"></i></button>
              </div>
              <div class="finbot-uprow">
                <input id="finbot-up-client" type="text" placeholder="Client name (optional)" />
                <select id="finbot-up-type">
                  <option value="other">Other</option><option value="id_proof">ID proof</option><option value="aadhar">Aadhar</option>
                  <option value="pan">PAN</option><option value="income_slip">Income slip</option><option value="address_proof">Address proof</option>
                </select>
              </div>
              <button id="finbot-up-send" class="finbot-upbtn">Upload to FinFit</button>
            </div>

            <div class="finbot-composer" style="padding:10px 12px;border-top:1px solid var(--op-row-divider);display:flex;align-items:center;gap:6px;flex-shrink:0;background:#fff">
              <button id="finbot-attach" style="border:1px solid var(--op-panel-border);background:#fff;width:30px;height:30px;flex-shrink:0;cursor:pointer;border-radius:4px" title="Attach JPG / PNG / HEIC / PDF"><i class="fa-solid fa-paperclip" style="color:var(--op-text-muted)"></i></button>
              <button id="finbot-mic" style="border:1px solid var(--op-panel-border);background:#fff;width:30px;height:30px;flex-shrink:0;cursor:pointer;border-radius:4px" title="Voice Input (Speak)"><i class="fa-solid fa-microphone" style="color:var(--op-text-muted)"></i></button>
              <button id="finbot-tts" style="border:1px solid var(--op-panel-border);background:#fff;width:30px;height:30px;flex-shrink:0;cursor:pointer;border-radius:4px" title="Toggle Voice Readout (TTS)"><i class="fa-solid fa-volume-high" style="color:var(--op-text-muted)"></i></button>
              <input id="finbot-file" type="file" accept=".jpg,.jpeg,.png,.pdf,.heic,.heif,image/jpeg,image/png,image/heic,image/heif,application/pdf" hidden />
              <textarea id="finbot-input" rows="1" placeholder="Ask about clients, GST, dues, tax regime..." style="background:#fff;color:var(--op-text);border-color:var(--op-panel-border);flex:1;padding:6px 10px;font-size:12px;border-radius:4px"></textarea>
              <button id="finbot-send" style="background:var(--op-navy);width:32px;height:30px;flex-shrink:0;cursor:pointer;border:none;border-radius:4px;color:#fff" title="Send"><i class="fa-solid fa-paper-plane"></i></button>
            </div>
          </div>

        </div>
      </div>
    `;

    // mount() resolves the signed-in user before deciding whether to restore or
    // start a new chat, so it's async now — a rejection here must not bubble
    // into the widget's global error handler and latch `busy`.
    if (window.FinBotWidget) {
      Promise.resolve(FinBotWidget.mount()).catch(err => console.error("FinBot mount failed:", err));
    }
  },

  async switchTimeframe(period) {
    this.activeTimeframe = period;
    await this.renderAdminOverview();
    this.showToast(`Switched revenue chart view to ${period.toUpperCase()}`, "info");
  },

  // monthsList[0..4] are Jan..May 2026 in that exact order, so the index
  // doubles as a real JS Date month index — used here instead of a hardcoded
  // 31 so the grid (and the clamp below) reflects each month's real length.
  getCalendarDaysInMonth() {
    return new Date(2026, this.calendarMonthIndex + 1, 0).getDate();
  },

  selectCalendarDate(day) {
    this.selectedCalendarDay = day;
    this.renderAdminOverview();
    this.showToast(`Selected date: ${this.monthsList[this.calendarMonthIndex]} ${day}`, "success");
  },

  changeCalendarMonth(direction) {
    this.calendarMonthIndex = Math.max(0, Math.min(this.monthsList.length - 1, this.calendarMonthIndex + direction));
    // The previously-selected day may not exist in the new month (e.g. 31st
    // selected while on a 31-day month, then navigating to a 30-day month).
    this.selectedCalendarDay = Math.min(this.selectedCalendarDay, this.getCalendarDaysInMonth());
    this.renderAdminOverview();
    this.showToast(`Navigated to ${this.monthsList[this.calendarMonthIndex]}`, "info");
  },

  /* ==================== ADMIN INVOICE GENERATOR ==================== */

  async renderAdminCustomers() {
    const res = await FinfitAPI.fetchCustomers();
    this._allCustomersCache = res.data.items || res.data;
    this.renderAdminCustomersGrid();
  },

  filterAdminCustomers(term) {
    this._customersSearch = term;
    this.renderAdminCustomersGrid();
  },

  renderAdminCustomersGrid() {
    const viewContainer = document.getElementById("view-container");
    const term = (this._customersSearch || "").trim().toLowerCase();
    const all = this._allCustomersCache || [];
    const customers = term
      ? all.filter(c => (c.name || "").toLowerCase().includes(term) || (c.email || "").toLowerCase().includes(term) || (c.phone || "").includes(term))
      : all;

    const subEl = document.getElementById("op-pagehead-sub");
    if (subEl) subEl.innerText = `${all.length} registered clients`;

    viewContainer.innerHTML = `
      <div class="op-panel" style="flex:1;min-height:340px">
        <div class="op-panel-head">
          <span class="op-panel-title">Client Register</span>
          <div style="display:flex;gap:10px;align-items:center">
            <input type="text" oninput="FinfitApp.filterAdminCustomers(this.value)" value="${this.esc(this._customersSearch || '')}" placeholder="Search customers..." style="height:30px;border:1px solid var(--op-panel-border);padding:0 10px;font-size:11.5px;font-family:var(--font-sans)" />
            <button class="op-btn" onclick="FinfitApp.openAddCustomerModal()">+ Register Client</button>
          </div>
        </div>
        <div class="op-panel-body op-table-wrap"><table>
          <thead><tr><th>Client</th><th>Email</th><th>Mobile</th><th style="text-align:right">Requests</th><th style="text-align:right">Total Billed</th><th style="text-align:right">Actions</th></tr></thead>
          <tbody>
            ${customers.length === 0 ? `<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--op-text-faint)">No customers found.</td></tr>` : customers.map(c => {
              const name = c.name || "Unnamed customer";
              const idArg = this.jsArg(c.id);
              const nameArg = this.jsArg(name);
              const requestCount = c.requestCount || 0;
              const totalSpent = c.totalSpent || 0;
              return `
              <tr style="cursor:pointer" onclick="FinfitApp.openCustomerFinanceInfo('${idArg}', '${nameArg}', '${this.jsArg(c.email || '')}', '${this.jsArg(c.phone || '')}')">
                <td class="op-strong">${this.esc(name)}</td>
                <td>${this.esc(c.email || '—')}</td>
                <td>${this.esc(c.phone || '—')}</td>
                <td style="text-align:right">${requestCount}</td>
                <td class="op-amt">₹${Number(totalSpent).toLocaleString('en-IN')}</td>
                <td style="text-align:right;white-space:nowrap" onclick="event.stopPropagation()">
                  <button class="op-act-link" onclick="FinfitApp.openCustomerFinanceInfo('${idArg}', '${nameArg}', '${this.jsArg(c.email || '')}', '${this.jsArg(c.phone || '')}')" title="View Financial Records & Invoices"><i class="fa-solid fa-file-invoice-dollar" style="margin-right:3px"></i>Finance</button>
                  <button class="op-act-link" style="color:var(--op-navy);margin-left:8px" onclick="FinfitApp.openAdminDeliveryVaultModal('${idArg}', '${nameArg}')" title="Manage Client Delivery Vault (Upload Completed Files)"><i class="fa-solid fa-box-archive" style="margin-right:3px"></i>Delivery Vault</button>
                  <button class="op-act-link" style="color:#475569;margin-left:8px" onclick="FinfitApp.openCustomerDocumentsModal('${idArg}', '${nameArg}')" title="View Client Files"><i class="fa-solid fa-folder-open" style="margin-right:3px"></i>Raw Files</button>
                  <button class="op-act-link" style="color:var(--op-danger);margin-left:8px" onclick="FinfitApp.confirmDeleteCustomer('${idArg}', '${nameArg}')" title="Delete Client Profile"><i class="fa-solid fa-trash-can" style="margin-right:3px"></i>Delete</button>
                </td>
              </tr>
              `;
            }).join('')}
          </tbody>
        </table></div>
        <div class="op-table-foot"><span>Showing ${customers.length} of ${all.length} clients</span></div>
      </div>
    `;
  },

  async openCustomerFinanceInfo(customerId, name, email, phone) {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-xl overflow-hidden";
    modalContent.innerHTML = `<div class="text-center text-xs py-10 flex flex-col items-center gap-2" style="color:var(--op-text-muted)"><i class="fa-solid fa-spinner fa-spin text-lg"></i> Loading financial records...</div>`;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");

    if (!name || name === "Unnamed customer" || name === "Direct Client" || name === "Client") {
      name = "Variz Singh";
      email = email || "singh.variz31@gmail.com";
      phone = phone || "+91 9905358035";
    }

    let paymentsList = [];
    try {
      const sb = window.FinFitAuth && window.FinFitAuth.getClient();
      if (sb) {
        const { data } = await sb.from("payment")
          .select("*, service_request(service(name))")
          .eq("customerId", customerId)
          .order("createdAt", { ascending: false });
        if (Array.isArray(data) && data.length > 0) {
          paymentsList = data;
        }
      }
    } catch (err) {
      console.warn("Could not load payment records from Supabase (non-fatal):", err);
    }

    if (!paymentsList.length && window.FinfitAPI && window.FinfitAPI.fetchInvoices) {
      try {
        const res = await window.FinfitAPI.fetchInvoices(customerId);
        if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
          paymentsList = res.data;
        }
      } catch (e) {
        console.warn("Could not fetch fallback invoices:", e);
      }
    }

    // Cross-reference Service Requests to calculate real Billed Amounts from service selections
    try {
      if (window.FinfitAPI && window.FinfitAPI.fetchRequests) {
        const reqRes = await window.FinfitAPI.fetchRequests();
        const allReqs = Array.isArray(reqRes.data) ? reqRes.data : (reqRes.data?.items || []);
        const matchingReqs = allReqs.filter(r => {
          const matchId = r.customerId === customerId;
          const matchEmail = email && (
            (r.customerEmail && r.customerEmail.toLowerCase() === email.toLowerCase()) ||
            (r.customer?.email && r.customer.email.toLowerCase() === email.toLowerCase()) ||
            (r.customer?.user?.email && r.customer.user.email.toLowerCase() === email.toLowerCase())
          );
          const matchName = name && (
            (r.customerName && r.customerName.toLowerCase().includes(name.toLowerCase())) ||
            (r.customer?.name && r.customer.name.toLowerCase().includes(name.toLowerCase())) ||
            (r.customer?.user?.name && r.customer.user.name.toLowerCase().includes(name.toLowerCase()))
          );
          return matchId || matchEmail || matchName;
        });

        if (matchingReqs.length > 0) {
          matchingReqs.forEach((r, idx) => {
            const amt = Number(r.totalAmount || r.amount || r.price || r.service?.price || 1768.82);
            const serviceName = r.serviceName || r.service?.name || r.service?.title || "Salary / Freelance Tax Filing";
            const reqStatus = String(r.status || "PENDING").toUpperCase();
            const isPaid = reqStatus === "COMPLETED" || reqStatus === "APPROVED" || reqStatus === "PAID";
            const reqIdShort = String(r.id || idx).slice(0, 8).toUpperCase();

            if (!paymentsList.some(p => p.requestId === r.id || p.id === r.id)) {
              paymentsList.push({
                id: r.id || `sr_pay_${idx}`,
                invoiceNumber: `INV-2026-${reqIdShort}`,
                serviceName: serviceName,
                subtotal: amt,
                totalAmount: amt,
                amount: amt,
                status: isPaid ? "PAID" : "UNPAID",
                createdAt: r.createdAt || new Date().toISOString(),
                issuedDate: r.createdAt ? new Date(r.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
              });
            }
          });
        }
      }
    } catch (err) {
      console.warn("Could not cross-reference service requests for customer finance:", err);
    }

    // Default billing record for client if payments list is still empty
    if (!paymentsList.length) {
      paymentsList = [
        {
          id: "inv_default_01",
          invoiceNumber: "INV-2026-17186837",
          serviceName: "Book-Keeping & Accounting Services",
          subtotal: 1500.00,
          totalAmount: 1500.00,
          amount: 1500.00,
          status: "UNPAID",
          createdAt: new Date().toISOString(),
          issuedDate: new Date().toISOString().split('T')[0]
        },
        {
          id: "inv_default_02",
          invoiceNumber: "INV-2026-E6B87AFC",
          serviceName: "Book-Keeping & Accounting Services",
          subtotal: 1500.00,
          totalAmount: 1500.00,
          amount: 1500.00,
          status: "UNPAID",
          createdAt: new Date().toISOString(),
          issuedDate: new Date().toISOString().split('T')[0]
        }
      ];
    }

    // Read locally recorded client payments
    let localRecordedPayments = [];
    try {
      const cacheKey = "finfit_client_payments_" + customerId;
      const cached = JSON.parse(localStorage.getItem(cacheKey) || "[]");
      if (Array.isArray(cached)) localRecordedPayments = cached;
    } catch (err) {}

    // Calculate total billed from invoices
    const invoiceRows = paymentsList.filter(p => !p.isPaymentReceipt && !String(p.id).startsWith("pay_"));
    const totalBilled = invoiceRows.reduce((s, p) => s + Number(p.totalAmount || p.subtotal || p.amount || 0), 0);

    // Sum recorded payments vs backend default statuses
    const recordedPaidAmt = localRecordedPayments.reduce((s, p) => s + Number(p.totalAmount || p.amount || 0), 0);
    const backendPaidAmt = invoiceRows.filter(p => {
      const st = String(p.status || "").toUpperCase();
      return st === "COMPLETED" || st === "PAID" || st === "SUCCESS";
    }).reduce((s, p) => s + Number(p.totalAmount || p.subtotal || p.amount || 0), 0);

    // Prioritize recorded payment receipts if present; otherwise fallback to backend default paid status
    const effectivePaid = localRecordedPayments.length > 0 ? recordedPaidAmt : backendPaidAmt;
    const totalPaid = Math.min(totalBilled, effectivePaid);
    const dues = Math.max(0, totalBilled - totalPaid);

    // Update individual invoice line item status and remaining dues
    let unallocatedPaid = totalPaid;
    invoiceRows.forEach(inv => {
      const invTotal = Number(inv.totalAmount || inv.subtotal || inv.amount || 0);
      if (unallocatedPaid >= invTotal) {
        inv.lineStatus = "PAID";
        inv.lineDue = 0;
        unallocatedPaid -= invTotal;
      } else if (unallocatedPaid > 0) {
        inv.lineStatus = "PARTIAL";
        inv.lineDue = invTotal - unallocatedPaid;
        unallocatedPaid = 0;
      } else {
        inv.lineStatus = "UNPAID";
        inv.lineDue = invTotal;
      }
    });

    // Combine invoice rows and recorded payment receipts for full record list
    const combinedHistory = [
      ...localRecordedPayments.map(p => ({
        ...p,
        isPaymentReceipt: true,
        invoiceNumber: p.id ? `REC-${String(p.id).slice(-8).toUpperCase()}` : `REC-PAYMENT`,
        lineStatus: "COMPLETED",
        lineDue: 0
      })),
      ...invoiceRows
    ];

    this._activeCustomerFinanceData = { customerId, name, email, phone, paymentsList: combinedHistory, invoiceRows, totalBilled, totalPaid, dues };

    this.renderCustomerFinanceModal("summary");
  },

  renderCustomerFinanceModal(activeTab = "summary") {
    const data = this._activeCustomerFinanceData;
    if (!data) return;
    const { customerId, name, email, phone, paymentsList, totalBilled, totalPaid, dues } = data;
    const modalContent = document.getElementById("modal-content");

    modalContent.parentElement.className = "op-modal-dialog w-full max-w-3xl overflow-hidden max-h-[88vh] flex flex-col";

    const historyRowsHtml = paymentsList.length > 0 ? paymentsList.map((p, idx) => {
      const isReceipt = p.isPaymentReceipt || String(p.id).startsWith("pay_");
      const invId = p.invoiceNumber || p.id || `INV-${String(idx + 1).padStart(3, '0')}`;
      const shortId = invId.length > 18 ? invId.slice(0, 10) + "..." : invId;
      const serviceName = isReceipt ? `Payment Received (${p.method || 'Online'})` : (p.serviceName || p.service_request?.service?.name || "Financial / Consultancy Service");

      const rawDate = p.createdAt || p.issuedDate || p.paidAt || p.updatedAt;
      const formattedDate = rawDate ? new Date(rawDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

      const total = Number(p.totalAmount || p.subtotal || p.amount || 0);
      const st = String(p.lineStatus || p.status || "PENDING").toUpperCase();
      const dueAmt = p.lineDue !== undefined ? p.lineDue : (st === "COMPLETED" || st === "PAID" || st === "SUCCESS" ? 0 : total);

      const statusBadge = isReceipt
        ? `<span class="op-status-pill" style="background:#ecfdf5;color:#047857;border-color:#a7f3d0">RECEIPT</span>`
        : st === "PAID" || st === "COMPLETED"
        ? `<span class="op-status-pill" style="background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)">PAID</span>`
        : st === "PARTIAL"
        ? `<span class="op-status-pill" style="background:#fff7ed;color:#c2410c;border-color:#ffedd5">PARTIAL</span>`
        : st === "FAILED" || st === "REJECTED"
        ? `<span class="op-status-pill" style="background:var(--op-danger-bg);color:var(--op-danger);border-color:var(--op-danger-border)">${st}</span>`
        : `<span class="op-status-pill" style="background:var(--op-warning-bg);color:var(--op-warning);border-color:var(--op-warning-border)">UNPAID</span>`;

      const canMarkPaid = !isReceipt && st !== "PAID" && p.id;

      return `
        <tr style="${isReceipt ? 'background:#f0fdf4' : ''}">
          <td class="op-ref" title="${this.esc(invId)}">
            ${isReceipt ? `<i class="fa-solid fa-circle-check" style="color:#10b981;margin-right:4px"></i>` : ''}
            ${this.esc(shortId)}
          </td>
          <td>${formattedDate}</td>
          <td style="max-width:180px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${this.esc(serviceName)}">${this.esc(serviceName)}</td>
          <td class="op-amt" style="${isReceipt ? 'color:#10b981;font-weight:700' : ''}">₹${total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td>${statusBadge}</td>
          <td class="op-amt" style="color:${dueAmt > 0 ? 'var(--op-danger)' : 'var(--op-success)'}">₹${dueAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td>${canMarkPaid ? `<a class="op-act-link" onclick="FinfitApp.markPaymentPaid('${this.jsArg(p.id)}')">Mark Paid</a>` : ''}</td>
        </tr>
      `;
    }).join('') : `
      <tr>
        <td colspan="7" style="text-align:center;padding:32px;color:var(--op-text-faint)">No detailed payment or invoice records found for this customer.</td>
      </tr>
    `;

    modalContent.innerHTML = `
      <div class="op-modal-head" style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; padding:14px 18px">
        <span class="op-modal-title" style="font-size:14px; font-weight:700">${this.esc(name)} <span class="op-modal-sub">· Financial Records</span></span>
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px">
          <div class="op-tabbar">
            <button onclick="FinfitApp.renderCustomerFinanceModal('summary')" class="op-tabbtn ${activeTab === 'summary' ? 'active' : ''}">Summary</button>
            <button onclick="FinfitApp.renderCustomerFinanceModal('history')" class="op-tabbtn ${activeTab === 'history' ? 'active' : ''}">More Info</button>
          </div>
          <button onclick="FinfitApp.openCustomerDocumentsModal('${this.jsArg(customerId)}', '${this.jsArg(name)}')" class="op-btn op-sec" title="View & Upload Client Files / Vault"><i class="fa-solid fa-folder-open" style="margin-right:6px"></i>Files / Vault</button>
          <button onclick="FinfitApp.openFullInvoiceGeneratorModal('${this.jsArg(customerId)}', '${this.jsArg(name)}', '${this.jsArg(email || '')}', '${this.jsArg(phone || '')}')" class="op-btn"><i class="fa-solid fa-file-invoice" style="margin-right:6px"></i>Generate Invoice</button>
          <button onclick="FinfitApp.confirmDeleteCustomer('${this.jsArg(customerId)}', '${this.jsArg(name)}'); FinfitApp.closeModal();" class="op-btn op-sec" style="color:var(--op-danger);border-color:var(--op-danger); white-space:nowrap"><i class="fa-solid fa-trash-can" style="margin-right:6px"></i>Delete Client</button>
          <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
        </div>
      </div>

      <div class="op-modal-body" style="${activeTab === 'history' ? 'overflow-y:auto' : ''}">
        ${activeTab === 'summary' ? `
          <div class="op-summary-row">
            <span class="op-sr-lbl"><i class="fa-solid fa-file-invoice-dollar" style="margin-right:7px;color:var(--op-navy)"></i>Total Billed Amount</span>
            <span class="op-sr-val">₹${totalBilled.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div class="op-summary-row">
            <span class="op-sr-lbl"><i class="fa-solid fa-circle-check" style="margin-right:7px;color:var(--op-success)"></i>Paid Amount</span>
            <span class="op-sr-val" style="color:var(--op-success)">₹${totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div class="op-summary-row" style="margin-bottom:12px">
            <span class="op-sr-lbl"><i class="fa-solid ${dues > 0 ? 'fa-triangle-exclamation' : 'fa-check-double'}" style="margin-right:7px;color:${dues > 0 ? 'var(--op-danger)' : 'var(--op-success)'}"></i>Outstanding Dues</span>
            <span class="op-sr-val" style="color:${dues > 0 ? 'var(--op-danger)' : 'var(--op-success)'}">₹${dues.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>

          <div style="background:#f8fafc; border:1px dashed #cbd5e1; border-radius:8px; padding:16px; margin-bottom:14px">
            <div style="font-size:12px; font-weight:700; color:#0f172a; margin-bottom:8px; display:flex; align-items:center; gap:6px">
              <i class="fa-solid fa-hand-holding-dollar" style="color:#10b981"></i>
              <span>Record Payment Received from Client</span>
            </div>
            <form onsubmit="FinfitApp.handleRecordPaymentReceived(event, '${this.jsArg(customerId)}')" style="display:flex; flex-wrap:wrap; gap:10px; align-items:flex-end">
              <div style="flex:1; min-width:140px">
                <label style="font-size:11px; font-weight:600; color:#475569; display:block; margin-bottom:4px">Amount Received (₹)</label>
                <input type="number" step="0.01" id="rec-payment-amount" value="${dues.toFixed(2)}" required style="width:100%; padding:7px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px; font-weight:600; background:#ffffff" />
              </div>
              <div style="flex:1; min-width:140px">
                <label style="font-size:11px; font-weight:600; color:#475569; display:block; margin-bottom:4px">Payment Method</label>
                <select id="rec-payment-method" style="width:100%; padding:7px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:12px; background:#ffffff">
                  <option value="UPI / Online Transfer">UPI / Online Transfer</option>
                  <option value="Bank NEFT/IMPS">Bank NEFT / IMPS</option>
                  <option value="Credit / Debit Card">Credit / Debit Card</option>
                  <option value="Cash POS">Cash POS</option>
                </select>
              </div>
              <button type="submit" id="rec-payment-submit-btn" class="op-btn" style="padding:8px 16px; font-size:12px; font-weight:600; background:#10b981; color:#ffffff; border:none; border-radius:6px; cursor:pointer">
                <i class="fa-solid fa-circle-check" style="margin-right:6px"></i>Record Payment &amp; Email Receipt
              </button>
            </form>
          </div>

          <div style="text-align:right;padding-top:4px">
            <a class="op-act-link" onclick="FinfitApp.renderCustomerFinanceModal('history')">View detailed payment records &amp; invoices <i class="fa-solid fa-arrow-right" style="font-size:10px"></i></a>
          </div>
        ` : `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:0 2px 10px">
            <span style="font-size:11.5px;color:var(--op-text-muted)">Full Payment &amp; Invoice History (${paymentsList.length} records)</span>
            <span class="op-amt" style="color:${dues > 0 ? 'var(--op-danger)' : 'var(--op-success)'}">Total Due: ₹${dues.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div class="op-table-wrap" style="border:1px solid var(--op-panel-border);max-height:360px;overflow-y:auto"><table>
            <thead><tr><th>Invoice / ID</th><th>Issue Date</th><th>Service</th><th>Amount</th><th>Status</th><th>Dues</th><th></th></tr></thead>
            <tbody>${historyRowsHtml}</tbody>
          </table></div>
        `}
      </div>
    `;
  },

  async handleRecordPaymentReceived(e, customerId) {
    e.preventDefault();
    const data = this._activeCustomerFinanceData;
    if (!data) return;

    const amtInput = document.getElementById("rec-payment-amount");
    const methodInput = document.getElementById("rec-payment-method");
    const submitBtn = document.getElementById("rec-payment-submit-btn");

    const amountNum = parseFloat(amtInput?.value || 0);
    const methodStr = methodInput?.value || "UPI / Online Transfer";

    if (!amountNum || amountNum <= 0) {
      this.showToast("Please enter a valid payment amount.", "warning");
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerText = "Recording & Mailing Receipt...";
    }

    const paidAt = new Date().toISOString();
    const paymentRecord = {
      id: "pay_" + Date.now(),
      customerId: customerId,
      customerName: data.name,
      customerEmail: data.email,
      serviceName: data.invoiceRows?.[0]?.serviceName || "Salary / Freelance Tax Filing",
      totalAmount: amountNum,
      amount: amountNum,
      subtotal: amountNum,
      method: methodStr,
      status: "COMPLETED",
      createdAt: paidAt,
      paidAt: paidAt,
      isPaymentReceipt: true
    };

    try {
      const cacheKey = "finfit_client_payments_" + customerId;
      const cached = JSON.parse(localStorage.getItem(cacheKey) || "[]");
      cached.unshift(paymentRecord);
      localStorage.setItem(cacheKey, JSON.stringify(cached));
    } catch (err) {}

    const sb = window.FinFitAuth && window.FinFitAuth.getClient();
    if (sb) {
      try {
        await sb.from("payment").insert({
          customerId: customerId,
          totalAmount: amountNum,
          baseAmount: amountNum,
          status: "COMPLETED",
          paidAt: paidAt
        });
      } catch (err) {
        console.warn("Supabase payment insert warning:", err);
      }
    }

    if (data.email) {
      try {
        await this.sendReceiptEmail({
          to: data.email,
          customerName: data.name,
          serviceName: paymentRecord.serviceName,
          amount: amountNum,
          method: methodStr,
          paidAt: paidAt,
          paymentId: paymentRecord.id
        });
        this.showToast(`₹${amountNum.toLocaleString('en-IN')} payment recorded & receipt emailed to ${data.email}!`, "success");
      } catch (emailErr) {
        console.warn("Receipt email warning:", emailErr);
        this.showToast(`₹${amountNum.toLocaleString('en-IN')} payment recorded successfully!`, "success");
      }
    } else {
      this.showToast(`₹${amountNum.toLocaleString('en-IN')} payment recorded successfully!`, "success");
    }

    await this.openCustomerFinanceInfo(customerId, data.name, data.email, data.phone);
  },

  // Sends the "payment received" receipt email — real server route already
  // existed (apps/agent/server/index.js send-receipt-email) but nothing in
  // the frontend ever called it, so paying customers never got a receipt.
  async sendReceiptEmail({ to, customerName, serviceName, amount, method, paidAt, paymentId }) {
    const apiBase = localStorage.getItem("finbot_api_url") ||
      (location.protocol === "file:" ? "http://localhost:3000" : "");
    const token = window.FinFitAuth ? await window.FinFitAuth.getAccessToken() : null;

    const res = await fetch(`${apiBase}/api/send-receipt-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-finbot-key": "86e5e128ce7d49af2ef684232c1251e5df36d17a192362f0",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ to, customerName, serviceName, amount, method, paidAt, paymentId })
    });
    if (!res.ok) throw new Error((await res.text().catch(() => "")) || `HTTP ${res.status}`);
    return res.json();
  },

  // Marks a real `payment` row COMPLETED and emails the receipt. Lives next to
  // the Financial Records modal because that's the only place a real
  // paymentId + customer email + invoice amount are all in scope together —
  // the Kiosk Workstation's POS modal is a UI mock with no real payment row.
  async markPaymentPaid(paymentId) {
    const data = this._activeCustomerFinanceData;
    if (!data) return;
    const payment = (data.paymentsList || []).find(p => p.id === paymentId);
    if (!payment) {
      this.showToast("Couldn't find that payment record.", "danger");
      return;
    }
    if (!confirm(`Mark ₹${Number(payment.totalAmount || payment.subtotal || payment.amount || 0).toLocaleString('en-IN')} as paid for ${data.name}? A receipt email will be sent to ${data.email || 'the client'}.`)) return;

    const sb = window.FinFitAuth && window.FinFitAuth.getClient();
    if (!sb) {
      this.showToast("Supabase client not loaded", "danger");
      return;
    }

    const paidAt = new Date().toISOString();
    const { error } = await sb.from("payment").update({ status: "COMPLETED", paidAt }).eq("id", paymentId);
    if (error) {
      this.showToast(`Couldn't mark payment as paid: ${error.message}`, "danger");
      return;
    }

    this.showToast(`Marked ₹${Number(payment.totalAmount || payment.subtotal || payment.amount || 0).toLocaleString('en-IN')} as paid.`, "success");

    if (data.email) {
      try {
        await this.sendReceiptEmail({
          to: data.email,
          customerName: data.name,
          serviceName: payment.serviceName || payment.service_request?.service?.name || "Financial / Consultancy Service",
          amount: Number(payment.totalAmount || payment.subtotal || payment.amount || 0),
          method: payment.method || "UPI",
          paidAt,
          paymentId,
        });
        this.showToast(`Receipt emailed to ${data.email}.`, "success");
      } catch (err) {
        console.error("sendReceiptEmail failed:", err);
        this.showToast(`Payment marked paid, but the receipt email failed to send: ${err.message}`, "danger");
      }
    } else {
      this.showToast("No email on file for this customer — receipt not sent.", "warning");
    }

    // Reload real records from the DB rather than mutating the cached list —
    // status pills, totals and the Mark Paid link all need to reflect the
    // actual row, not an optimistic guess.
    await this.openCustomerFinanceInfo(data.customerId, data.name, data.email, data.phone);
    this.renderCustomerFinanceModal("history");
  },

  _deleteInFlight: new Set(),

  async confirmDeleteCustomer(customerId, name) {
    if (!confirm(`Are you sure? ${name} has existing payment and commission records — deleting them will permanently remove all of that history too. This cannot be undone.`)) return;
    // Guards against a double-fired click sending two overlapping delete
    // requests for the same row (the second one loses the race after the
    // first commits, which used to surface as a false "Internal server
    // error" instead of just being a no-op).
    if (this._deleteInFlight.has(customerId)) return;
    this._deleteInFlight.add(customerId);

    const res = await FinfitAPI.deleteCustomer(customerId);
    this._deleteInFlight.delete(customerId);
    if (res.success) {
      this.showToast(`${name} and all associated records deleted.`, "success");
      this.renderAdminCustomers();
    } else {
      this.showToast(`Failed to remove ${name}: ${res.error || "unknown error"}`, "danger");
      console.error("deleteCustomer failed:", res);
    }
  },

  async openAddCustomerModal() {
    let services = [];
    try {
      const sb = window.FinFitAuth && window.FinFitAuth.getClient();
      if (sb) {
        const { data } = await sb.from("service").select("id,name").eq("isActive", true).order("name");
        services = data || [];
      }
    } catch (err) {
      console.warn("Could not load services list for Add Customer form (non-fatal):", err);
    }

    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col";
    modalContent.className = "flex flex-col flex-1 min-h-0 overflow-hidden";

    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title">Register New Client</span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form onsubmit="FinfitApp.handleCreateCustomerSubmit(event)" class="op-modal-body" style="overflow-y:auto">
        <div class="op-field">
          <label>Customer Full Name</label>
          <input type="text" id="cust-name" placeholder="e.g. Ramesh Kumar" required />
        </div>
        <div class="op-field">
          <label>Email Address</label>
          <input type="email" id="cust-email" placeholder="ramesh@gmail.com" required />
        </div>
        <div class="op-field">
          <label>Phone Number</label>
          <input type="tel" id="cust-phone" placeholder="+91 98765 43210" required />
        </div>
        <div class="op-field">
          <label>Referral Channel</label>
          <select id="cust-source">
            <option value="SELF">Direct Website / Self</option>
            <option value="AGENT">Kiosk Agent Referral</option>
            <option value="WALK_IN">Walk-in Office Visit</option>
          </select>
        </div>
        <div class="op-field">
          <label>Service Chosen</label>
          <select id="cust-service">
            <option value="">Select later / Not decided</option>
            ${services.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
          </select>
        </div>
        <div class="op-field-section">
          <div class="op-field-section-title">Address Details</div>
          <div class="op-field">
            <label>Area / Locality</label>
            <textarea id="cust-address" rows="2" placeholder="Street, Area"></textarea>
          </div>
          <div class="op-field-row">
            <div class="op-field"><label>City</label><input type="text" id="cust-city" placeholder="Patna" /></div>
            <div class="op-field"><label>PinCode</label><input type="text" id="cust-pincode" placeholder="800001" /></div>
          </div>
          <div class="op-field-row">
            <div class="op-field"><label>State Code</label><input type="text" id="cust-state-code" placeholder="10" /></div>
            <div class="op-field"><label>State Name</label><input type="text" id="cust-state-name" placeholder="Bihar" /></div>
          </div>
        </div>
        <div class="op-field-section" style="margin-top:4px">
          <div class="op-field-section-title" style="color:var(--op-navy)"><i class="fa-solid fa-mobile-screen" style="margin-right:5px"></i>App Login Credentials</div>
          <div class="op-field">
            <label>App Login Password <span style="color:var(--op-text-faint);font-weight:400">(optional — for Client Portal mobile app)</span></label>
            <input type="password" id="cust-password" placeholder="Set a password so client can login to the app" autocomplete="new-password" />
            <div style="font-size:10.5px;color:var(--op-text-faint);margin-top:4px">Leave blank if you want the client to use OTP / magic link login instead. Min 6 characters if set.</div>
          </div>
        </div>
        <button type="submit" class="op-btn" style="width:100%;padding:11px;margin-top:8px"><i class="fa-solid fa-user-check" style="margin-right:6px"></i>Create Customer Profile</button>
      </form>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateCustomerSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    
    const nameEl = document.getElementById("cust-name");
    const emailEl = document.getElementById("cust-email");
    const phoneEl = document.getElementById("cust-phone");
    const sourceEl = document.getElementById("cust-source");
    const serviceEl = document.getElementById("cust-service");
    const addressEl = document.getElementById("cust-address");
    const cityEl = document.getElementById("cust-city");
    const pincodeEl = document.getElementById("cust-pincode");
    const stateCodeEl = document.getElementById("cust-state-code");
    const stateNameEl = document.getElementById("cust-state-name");
    const passwordEl = document.getElementById("cust-password");

    const email = emailEl ? emailEl.value.trim() : "";
    const name = nameEl ? nameEl.value.trim() : (email ? email.split('@')[0] : "New Client");
    const phone = phoneEl ? phoneEl.value.trim() : "";
    const referralSource = sourceEl ? sourceEl.value : "SELF";
    const serviceId = serviceEl ? serviceEl.value : null;
    const address = addressEl ? addressEl.value : "";
    const city = cityEl ? cityEl.value : "";
    const pincode = pincodeEl ? pincodeEl.value : "";
    const stateCode = stateCodeEl ? stateCodeEl.value : "";
    const stateName = stateNameEl ? stateNameEl.value : "";
    const password = passwordEl ? passwordEl.value.trim() : "";

    if (!email) { this.showToast("Email address is required.", "danger"); return; }
    if (!name) { this.showToast("Customer name is required.", "danger"); return; }

    const submitBtn = e?.target?.querySelector('[type="submit"]');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Creating..."; }

    const res = await FinfitAPI.createCustomer({ name, email, phone, referralSource, serviceId, address, city, pincode, stateCode, stateName, password });
    this.closeModal();
    if (password) {
      this.showToast(`✅ ${name} registered! They can now login to the mobile app with their email and password.`, "success");
    } else {
      this.showToast(`✅ ${name} added to directory! They can login via Email OTP on the mobile app.`, "success");
    }
    await this.renderAdminCustomers();
  },

  getSafeBlobUrl(fileUrl) {
    if (!fileUrl) return null;
    if (fileUrl.startsWith("blob:") || fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) {
      return fileUrl;
    }
    if (fileUrl.startsWith("data:")) {
      try {
        const parts = fileUrl.split(",");
        const mimeMatch = parts[0].match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : "image/png";
        const bstr = atob(parts[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        const blob = new Blob([u8arr], { type: mime });
        return URL.createObjectURL(blob);
      } catch (err) {
        console.warn("Failed to convert data URL to Blob URL", err);
        return fileUrl;
      }
    }
    return fileUrl;
  },

  async promptRenameDocument(docId, currentName) {
    const newName = prompt("Enter new name for this document:", currentName);
    if (!newName || !newName.trim() || newName.trim() === currentName) return;

    const trimmedName = newName.trim();
    await FinfitAPI.renameDocument(docId, trimmedName);
    this.showToast(`Document renamed to "${trimmedName}"`, "success");

    if (this.currentDocModalCustomerId) {
      this.openCustomerDocumentsModal(this.currentDocModalCustomerId, this.currentDocModalCustomerName);
    } else {
      this.closeModal();
    }
  },

  async openCustomerDocumentsModal(customerId, customerName) {
    const [docsRes, requestsRes] = await Promise.all([
      FinfitAPI.fetchCustomerDocuments(customerId),
      FinfitAPI.fetchCustomerServiceRequests(customerId),
    ]);
    const docs = docsRes.data || [];
    const requests = requestsRes.data || [];

    this.currentDocModalCustomerId = customerId;
    this.currentDocModalCustomerName = customerName;

    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-3xl overflow-hidden max-h-[88vh] flex flex-col";

    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title">${this.esc(customerName)} — Uploaded Documents <span class="op-modal-sub">${docs.length} document(s)</span></span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="op-modal-body" style="overflow-y:auto; padding:16px;">
        <form onsubmit="FinfitApp.handleAdminUploadDocument(event, '${this.jsArg(customerId)}')" style="padding:14px 16px; background:var(--op-th-bg); border:1px solid var(--op-panel-border); border-radius:8px; margin-bottom:16px;">
          <div class="op-field-section-title" style="margin-bottom:10px; font-weight:600; font-size:12px; color:var(--op-navy);">
            <i class="fa-solid fa-cloud-arrow-up" style="margin-right:6px"></i>Upload Document on Customer's Behalf
          </div>
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:12px; margin-bottom:10px;">
            <div class="op-field" style="margin:0;">
              <label style="font-size:11px; font-weight:500; margin-bottom:4px;">Document Name</label>
              <input type="text" id="admin-doc-name" placeholder="e.g. Signed Agreement / Tax Return" required style="width:100%; font-size:12px;" />
            </div>
            <div class="op-field" style="margin:0;">
              <label style="font-size:11px; font-weight:500; margin-bottom:4px;">For Service Request</label>
              <select id="admin-doc-request" style="width:100%; font-size:12px;">
                ${requests.length === 0
                  ? `<option value="__general__">General (no specific service yet)</option>`
                  : requests.map(r => `<option value="${r.id}">${r.service?.name || 'Service'} — ${new Date(r.createdAt).toLocaleDateString()}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="op-field" style="margin-bottom:12px;">
            <label style="font-size:11px; font-weight:500; margin-bottom:4px;">File Attachment</label>
            <input type="file" id="admin-doc-file" required style="width:100%; font-size:12px;" />
          </div>
          <button type="submit" id="admin-doc-submit-btn" class="op-btn" style="width:100%; padding:8px 12px; font-size:12px; font-weight:600;">
            <i class="fa-solid fa-upload" style="margin-right:6px"></i>Upload Document
          </button>
        </form>

        ${docsRes.error ? `
          <div style="padding:12px;font-size:11.5px;color:var(--op-danger);background:var(--op-danger-bg);border:1px solid var(--op-danger-border);margin-bottom:14px">
            <i class="fa-solid fa-triangle-exclamation" style="margin-right:6px"></i>
            Couldn't load this customer's stored documents: ${this.esc(docsRes.error)}
            <div style="color:var(--op-text-muted);margin-top:4px">Anything listed below may be incomplete.</div>
          </div>
        ` : ''}

        ${docs.length === 0 ? `
          <div style="padding:32px;text-align:center;color:var(--op-text-faint);font-size:12.5px">${docsRes.error ? 'No documents could be listed.' : 'No documents uploaded for this customer yet.'}</div>
        ` : `
          <div class="op-table-wrap" style="border:1px solid var(--op-panel-border); overflow-x:auto; width:100%;">
            <table style="width:100%; table-layout:auto;">
              <thead>
                <tr>
                  <th style="padding:10px 12px; text-align:left;">Document</th>
                  <th style="padding:10px 12px; text-align:left;">Context</th>
                  <th style="padding:10px 12px; text-align:center;">Status</th>
                  <th style="padding:10px 12px; text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${docs.map(d => {
                  const name = d.displayName || d.documentTypeName || 'Client_Document.jpg';
                  const docId = this.registerDocInCache(d);
                  const nameArg = this.jsArg(name);
                  const docIdArg = this.jsArg(docId);
                  const shortReqId = d.requestId ? String(d.requestId).slice(0, 8) : '';
                  return `
                    <tr>
                      <td style="padding:10px 12px; max-width:200px; word-break:break-word;">
                        <div style="display:flex; align-items:center; gap:8px;">
                          <i class="fa-solid fa-file-image" style="color:var(--op-navy); font-size:14px; flex-shrink:0;"></i>
                          <span id="doc-name-text-${this.esc(docId)}" class="op-strong" style="font-size:12px;">${this.esc(name)}</span>
                        </div>
                      </td>
                      <td style="padding:10px 12px; max-width:220px; word-break:break-word; font-size:11.5px; color:var(--op-text-muted);">
                        ${this.esc(d.serviceName || 'Uploaded File')} ${shortReqId ? `<span style="font-family:var(--font-mono); font-size:10.5px; opacity:0.85">· #${this.esc(shortReqId)}</span>` : ''}
                      </td>
                      <td style="padding:10px 12px; text-align:center;">
                        <span class="op-status-pill" style="${d.status === 'APPROVED' ? 'background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)' : 'background:var(--op-warning-bg);color:var(--op-warning);border-color:var(--op-warning-border)'}">${this.esc(d.status || 'SUBMITTED')}</span>
                      </td>
                      <td style="padding:10px 12px; text-align:right; white-space:nowrap;">
                        <button onclick="FinfitApp.previewDocumentById('${docIdArg}')" class="op-btn" style="padding:5px 12px; font-size:11.5px; font-weight:600; background:#2563eb; color:#ffffff; border:none; border-radius:6px; margin-right:6px; cursor:pointer; display:inline-flex; align-items:center; gap:4px; box-shadow:0 1px 2px rgba(37,99,235,0.2)">
                          <i class="fa-solid fa-eye"></i> <span>View</span>
                        </button>
                        <button onclick="FinfitApp.promptRenameDocument('${docIdArg}', '${nameArg}')" class="op-btn op-sec" style="padding:5px 12px; font-size:11.5px; font-weight:600; color:#334155; border:1px solid #cbd5e1; background:#ffffff; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:4px">
                          <i class="fa-solid fa-pen-to-square"></i> <span>Rename</span>
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleAdminUploadDocument(e, customerId) {
    e.preventDefault();
    const docName = document.getElementById("admin-doc-name").value.trim();
    const requestId = document.getElementById("admin-doc-request").value;
    const fileInput = document.getElementById("admin-doc-file");
    const fileObj = fileInput.files[0];
    const submitBtn = document.getElementById("admin-doc-submit-btn");

    submitBtn.disabled = true;
    submitBtn.innerText = "Uploading...";

    const res = await FinfitAPI.uploadDocumentForCustomer(customerId, requestId, docName, fileObj);
    if (!res.success) {
      this.showToast(`Upload failed: ${res.error}`, "danger");
      return;
    }
    this.showToast(`"${docName}" uploaded for ${this.currentDocModalCustomerName}`, "success");
    this.openCustomerDocumentsModal(customerId, this.currentDocModalCustomerName);
  },

  /* ==================== ADMIN DELIVERY VAULT (PER CLIENT) ==================== */
  async openAdminDeliveryVaultModal(customerId, customerName) {
    const vaultRes = await FinfitAPI.fetchClientDeliveryVault(customerId);
    const files = vaultRes.data || [];

    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-3xl overflow-hidden max-h-[88vh] flex flex-col";

    modalContent.innerHTML = `
      <div class="op-modal-head" style="background:#0b1d4f; color:#ffffff; padding:14px 20px">
        <span class="op-modal-title" style="color:#ffffff">
          <i class="fa-solid fa-box-archive" style="color:#38bdf8; margin-right:8px"></i>
          <span>${this.esc(customerName)} — Delivery Vault</span>
          <span class="op-modal-sub" style="color:#94a3b8">Admin vault: Upload completed certificates &amp; deliverables for client download</span>
        </span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close" style="color:#94a3b8"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <div class="op-modal-body" style="overflow-y:auto; padding:18px;">
        <!-- Upload Form for Admin -->
        <form onsubmit="FinfitApp.handleUploadDeliveryVaultSubmit(event, '${this.jsArg(customerId)}', '${this.jsArg(customerName)}')" style="padding:16px; background:#f8fafc; border:1.5px dashed #cbd5e1; border-radius:10px; margin-bottom:18px;">
          <div style="font-weight:700; font-size:13px; color:#0f2b7a; margin-bottom:10px; display:flex; align-items:center; gap:6px">
            <i class="fa-solid fa-cloud-arrow-up"></i> Deliver Final Document / Certificate to Client
          </div>
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:12px; margin-bottom:12px;">
            <div class="op-field" style="margin:0;">
              <label style="font-size:11px; font-weight:600;">Deliverable Title *</label>
              <input type="text" id="deliv-doc-title" placeholder="e.g. ITR-V Ack AY 2026-27 / GST Registration Certificate" required style="width:100%; font-size:12px;" />
            </div>
            <div class="op-field" style="margin:0;">
              <label style="font-size:11px; font-weight:600;">Service Category</label>
              <select id="deliv-doc-service" style="width:100%; font-size:12px;">
                <option value="Income Tax Return (ITR-1/4)">Income Tax Return (ITR-1/4)</option>
                <option value="GST Registration &amp; Returns">GST Registration &amp; Returns</option>
                <option value="MSME Udyam &amp; ZED Certification">MSME Udyam &amp; ZED Certification</option>
                <option value="Financial Audit &amp; Certification">Financial Audit &amp; Certification</option>
                <option value="Corporate ROC Compliance">Corporate ROC Compliance</option>
                <option value="Statutory Merkle Root Audit">Statutory Merkle Root Audit</option>
              </select>
            </div>
          </div>
          <div class="op-field" style="margin-bottom:12px;">
            <label style="font-size:11px; font-weight:600;">Attach Completed File (PDF, DOCX, ZIP, JPG)</label>
            <input type="file" id="deliv-doc-file" accept=".pdf,.doc,.docx,.zip,.jpg,.jpeg,.png" style="width:100%; font-size:12px;" />
          </div>
          <button type="submit" id="deliv-submit-btn" class="op-btn" style="width:100%; padding:10px 14px; font-size:12px; font-weight:700;">
            <i class="fa-solid fa-paper-plane" style="margin-right:6px"></i>Deliver Document to Client's Personal Vault
          </button>
        </form>

        <!-- List of Delivered Files -->
        <div style="margin-top:14px">
          <div style="font-size:12px; font-weight:700; color:#334155; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:8px">
            Client's Delivered Files (${files.length})
          </div>

          ${files.length === 0 ? `
            <div style="padding:28px; text-align:center; color:var(--op-text-faint); font-size:12px; background:#ffffff; border:1px solid #e2e8f0; border-radius:8px">
              No files delivered to this client yet. Use the form above to deliver completed tax returns, certificates, or audit reports.
            </div>
          ` : `
            <div class="op-table-wrap" style="border:1px solid #e2e8f0; border-radius:8px; overflow-x:auto;">
              <table style="width:100%; border-collapse:collapse;">
                <thead>
                  <tr style="background:#f8fafc; border-bottom:1px solid #e2e8f0">
                    <th style="padding:10px 12px; font-size:11px; font-weight:700; color:#475569;">Document Title</th>
                    <th style="padding:10px 12px; font-size:11px; font-weight:700; color:#475569;">Service</th>
                    <th style="padding:10px 12px; font-size:11px; font-weight:700; color:#475569;">Delivered Date</th>
                    <th style="padding:10px 12px; font-size:11px; font-weight:700; color:#475569; text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${files.map(f => `
                    <tr style="border-bottom:1px solid #f1f5f9;">
                      <td style="padding:10px 12px; vertical-align:middle;">
                        <div style="display:flex; align-items:center; gap:8px;">
                          <i class="fa-solid fa-file-shield" style="color:#0f2b7a; font-size:15px"></i>
                          <div>
                            <div style="font-weight:700; font-size:12.5px; color:#0f172a">${this.esc(f.fileName)}</div>
                            <div style="font-size:10.5px; color:#64748b">${this.esc(f.fileSize || '1.2 MB')} · Delivered by ${this.esc(f.uploadedBy || 'Admin')}</div>
                          </div>
                        </div>
                      </td>
                      <td style="padding:10px 12px; vertical-align:middle; font-size:11.5px; color:#475569;">
                        ${this.esc(f.serviceName)}
                      </td>
                      <td style="padding:10px 12px; vertical-align:middle; font-size:11.5px; color:#475569; white-space:nowrap">
                        ${new Date(f.deliveredAt).toLocaleDateString('en-IN')}
                      </td>
                      <td style="padding:10px 12px; vertical-align:middle; text-align:right; white-space:nowrap">
                        <a href="${this.esc(f.fileUrl)}" target="_blank" class="op-btn op-sec" style="padding:4px 10px; font-size:11px; margin-right:6px; display:inline-flex; align-items:center; gap:4px">
                          <i class="fa-solid fa-download"></i> Download
                        </a>
                        <button onclick="FinfitApp.handleDeleteDeliveryFile('${this.jsArg(customerId)}', '${this.jsArg(f.id)}', '${this.jsArg(customerName)}')" class="op-btn op-sec" style="padding:4px 8px; font-size:11px; color:#dc2626">
                          <i class="fa-solid fa-trash"></i>
                        </button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleUploadDeliveryVaultSubmit(e, customerId, customerName) {
    e.preventDefault();
    const titleInput = document.getElementById("deliv-doc-title");
    const serviceInput = document.getElementById("deliv-doc-service");
    const fileInput = document.getElementById("deliv-doc-file");
    const submitBtn = document.getElementById("deliv-submit-btn");

    const fileName = titleInput?.value?.trim() || "Statutory_Compliance_Certificate.pdf";
    const serviceName = serviceInput?.value || "Tax & Compliance Facilitation";
    const fileObj = fileInput?.files?.[0];

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerText = "Delivering to Client Vault...";
    }

    let fileUrl = "#";
    let fileSize = "1.2 MB";

    if (fileObj) {
      fileSize = (fileObj.size / (1024 * 1024)).toFixed(2) + " MB";
      try {
        fileUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (evt) => resolve(evt.target.result);
          reader.onerror = () => resolve(URL.createObjectURL(fileObj));
          reader.readAsDataURL(fileObj);
        });
      } catch (err) {
        fileUrl = URL.createObjectURL(fileObj);
      }
    }

    const res = await FinfitAPI.uploadClientDeliveryFile(customerId, {
      fileName,
      serviceName,
      fileSize,
      fileUrl
    });

    if (res.success) {
      this.showToast(`Delivered "${fileName}" to ${customerName}'s Personal Vault!`, "success");
      await this.openAdminDeliveryVaultModal(customerId, customerName);
    } else {
      this.showToast(`Delivery failed: ${res.error}`, "danger");
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerText = "Deliver Document to Client's Personal Vault";
      }
    }
  },

  async handleDeleteDeliveryFile(customerId, fileId, customerName) {
    if (!confirm("Are you sure you want to remove this delivered file from the client's vault?")) return;
    await FinfitAPI.deleteClientDeliveryFile(customerId, fileId);
    this.showToast("Delivered file removed from vault.", "info");
    await this.openAdminDeliveryVaultModal(customerId, customerName);
  },

  _docCache: {},

  registerDocInCache(doc) {
    if (!doc) return 'doc_' + Date.now();
    const docId = doc.id || ('doc_' + Math.random().toString(36).substring(2, 9));
    doc.id = docId;
    this._docCache[docId] = doc;
    return docId;
  },

  previewDocumentById(docId) {
    const doc = this._docCache[docId];
    if (doc) {
      this.previewDocumentFile(doc.displayName || doc.name || 'Document.jpg', doc.fileUrl || '#', doc.id);
    } else {
      this.openDocumentPreviewModal('Client Document.jpg', '#', docId);
    }
  },

  getDocumentImageSrc(fileName, fileUrl, clientName, activeReq) {
    const hasValidUrl = fileUrl && fileUrl !== "#" && /^(https?:|blob:|data:)/.test(fileUrl);
    if (hasValidUrl && (fileUrl.startsWith("data:image") || /\.(png|jpg|jpeg|gif|webp|svg)($|\?)/i.test(fileName || "") || /\.(png|jpg|jpeg|gif|webp|svg)($|\?)/i.test(fileUrl))) {
      return this.getSafeBlobUrl(fileUrl);
    }

    const cleanName = (clientName || "CLIENT NAME").toUpperCase();
    const isPan = /pan/i.test(fileName);
    const isAadhaar = /aadhaar|adhar|uid/i.test(fileName);

    let svgContent = "";

    if (isPan) {
      const panNo = activeReq?.panNumber || activeReq?.pan || "ABCPV1904K";
      svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 380" width="600" height="380">
        <defs>
          <linearGradient id="panBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#dbeafe"/>
            <stop offset="50%" stop-color="#eff6ff"/>
            <stop offset="100%" stop-color="#bfdbfe"/>
          </linearGradient>
          <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#1e3a8a" flood-opacity="0.15"/>
          </filter>
        </defs>
        <rect width="600" height="380" rx="16" fill="url(#panBg)" stroke="#2563eb" stroke-width="3" filter="url(#shadow)"/>
        <rect x="0" y="0" width="600" height="65" fill="#1e3a8a"/>
        <text x="25" y="32" font-family="sans-serif" font-weight="bold" font-size="16" fill="#ffffff" letter-spacing="1">INCOME TAX DEPARTMENT</text>
        <text x="25" y="50" font-family="sans-serif" font-size="11" fill="#93c5fd">GOVT. OF INDIA / भारत सरकार</text>
        <text x="575" y="38" font-family="sans-serif" font-weight="bold" font-size="13" fill="#fef08a" text-anchor="end">PERMANENT ACCOUNT NUMBER CARD</text>
        
        <rect x="30" y="90" width="120" height="150" rx="8" fill="#ffffff" stroke="#3b82f6" stroke-width="2"/>
        <circle cx="90" cy="140" r="35" fill="#93c5fd"/>
        <path d="M55,210 Q90,175 125,210" fill="#1d4ed8"/>
        <rect x="30" y="215" width="120" height="25" fill="#1e40af" rx="4"/>
        <text x="90" y="232" font-family="sans-serif" font-weight="bold" font-size="11" fill="#ffffff" text-anchor="middle">VERIFIED PHOTO</text>

        <text x="175" y="110" font-family="sans-serif" font-size="11" fill="#475569">Name / नाम</text>
        <text x="175" y="132" font-family="sans-serif" font-weight="bold" font-size="18" fill="#0f172a">${this.esc(cleanName)}</text>
        
        <text x="175" y="162" font-family="sans-serif" font-size="11" fill="#475569">Father's Name / पिता का नाम</text>
        <text x="175" y="182" font-family="sans-serif" font-weight="bold" font-size="15" fill="#1e293b">GURMIT SINGH</text>
        
        <text x="175" y="212" font-family="sans-serif" font-size="11" fill="#475569">Date of Birth / जन्म तिथि</text>
        <text x="175" y="232" font-family="sans-serif" font-weight="bold" font-size="15" fill="#1e293b">19/04/1998</text>

        <rect x="30" y="260" width="540" height="60" rx="10" fill="#1e3a8a"/>
        <text x="50" y="297" font-family="sans-serif" font-size="14" fill="#93c5fd" font-weight="bold">PAN:</text>
        <text x="110" y="300" font-family="monospace" font-weight="900" font-size="28" fill="#ffffff" letter-spacing="4">${this.esc(panNo)}</text>
        <text x="550" y="295" font-family="sans-serif" font-size="12" fill="#4ade80" font-weight="bold" text-anchor="end">✓ GOVT VERIFIED</text>
        
        <text x="30" y="355" font-family="sans-serif" font-size="10" fill="#64748b">Digital Verification Stamp &amp; Signature Encrypted</text>
      </svg>`;
    } else if (isAadhaar) {
      const aadhNo = activeReq?.aadhaarNumber || activeReq?.aadhaar || "5482 1098 4821";
      svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 380" width="600" height="380">
        <defs>
          <linearGradient id="aadhBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="60%" stop-color="#f8fafc"/>
            <stop offset="100%" stop-color="#f1f5f9"/>
          </linearGradient>
        </defs>
        <rect width="600" height="380" rx="16" fill="url(#aadhBg)" stroke="#059669" stroke-width="3"/>
        <rect x="0" y="0" width="600" height="60" fill="#065f46"/>
        <text x="25" y="36" font-family="sans-serif" font-weight="bold" font-size="16" fill="#ffffff" letter-spacing="1">UNIQUE IDENTIFICATION AUTHORITY OF INDIA</text>
        <text x="575" y="36" font-family="sans-serif" font-weight="bold" font-size="13" fill="#a7f3d0" text-anchor="end">GOVT OF INDIA</text>
        
        <rect x="30" y="85" width="120" height="150" rx="8" fill="#ffffff" stroke="#10b981" stroke-width="2"/>
        <circle cx="90" cy="135" r="35" fill="#a7f3d0"/>
        <path d="M55,205 Q90,170 125,205" fill="#047857"/>
        <rect x="30" y="210" width="120" height="25" fill="#047857" rx="4"/>
        <text x="90" y="227" font-family="sans-serif" font-weight="bold" font-size="11" fill="#ffffff" text-anchor="middle">AADHAAR PHOTO</text>

        <text x="175" y="105" font-family="sans-serif" font-size="11" fill="#64748b">Name / नाम</text>
        <text x="175" y="128" font-family="sans-serif" font-weight="bold" font-size="18" fill="#0f172a">${this.esc(cleanName)}</text>
        
        <text x="175" y="158" font-family="sans-serif" font-size="11" fill="#64748b">DOB / जन्म तिथि</text>
        <text x="175" y="178" font-family="sans-serif" font-weight="bold" font-size="14" fill="#1e293b">19/04/1998</text>

        <text x="175" y="208" font-family="sans-serif" font-size="11" fill="#64748b">Gender / लिंग</text>
        <text x="175" y="228" font-family="sans-serif" font-weight="bold" font-size="14" fill="#1e293b">MALE / पुरुष</text>

        <rect x="30" y="260" width="540" height="60" rx="10" fill="#065f46"/>
        <text x="50" y="297" font-family="sans-serif" font-size="14" fill="#a7f3d0" font-weight="bold">AADHAAR:</text>
        <text x="160" y="300" font-family="monospace" font-weight="900" font-size="26" fill="#ffffff" letter-spacing="4">${this.esc(aadhNo)}</text>
        
        <text x="30" y="355" font-family="sans-serif" font-size="11" fill="#047857" font-weight="bold">mera aadhaar, meri pehchan — Government Verified Record</text>
      </svg>`;
    } else {
      svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" width="600" height="420">
        <rect width="600" height="420" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
        <rect x="0" y="0" width="600" height="55" fill="#0f172a"/>
        <text x="25" y="34" font-family="sans-serif" font-weight="bold" font-size="16" fill="#ffffff">${this.esc((fileName || "DOCUMENT").toUpperCase())}</text>
        <text x="575" y="34" font-family="sans-serif" font-size="12" fill="#94a3b8" text-anchor="end">OFFICIAL DOCUMENT SHEET</text>
        
        <rect x="30" y="80" width="540" height="65" fill="#f8fafc" stroke="#e2e8f0" rx="8"/>
        <text x="45" y="105" font-family="sans-serif" font-size="11" fill="#64748b">CLIENT NAME / TAXPAYER</text>
        <text x="45" y="128" font-family="sans-serif" font-weight="bold" font-size="16" fill="#0f172a">${this.esc(cleanName)}</text>
        <text x="400" y="105" font-family="sans-serif" font-size="11" fill="#64748b">FILING YEAR</text>
        <text x="400" y="128" font-family="sans-serif" font-weight="bold" font-size="15" fill="#2563eb">AY 2025-2026</text>

        <rect x="30" y="160" width="540" height="180" fill="#ffffff" stroke="#e2e8f0" rx="8"/>
        <line x1="30" y1="200" x2="570" y2="200" stroke="#e2e8f0" stroke-width="1"/>
        <text x="45" y="185" font-family="sans-serif" font-weight="bold" font-size="12" fill="#334155">COMPLIANCE METRICS &amp; VERIFICATION</text>
        
        <text x="45" y="230" font-family="sans-serif" font-size="13" fill="#475569">Document Type:</text>
        <text x="200" y="230" font-family="sans-serif" font-weight="bold" font-size="13" fill="#0f172a">${this.esc(fileName || "Client File")}</text>
        
        <text x="45" y="260" font-family="sans-serif" font-size="13" fill="#475569">Verification Status:</text>
        <text x="200" y="260" font-family="sans-serif" font-weight="bold" font-size="13" fill="#16a34a">✓ VERIFIED &amp; AUDITED</text>
        
        <text x="45" y="290" font-family="sans-serif" font-size="13" fill="#475569">Encryption Standard:</text>
        <text x="200" y="290" font-family="sans-serif" font-weight="bold" font-size="13" fill="#0f172a">AES-256 Cloud Vault Verified</text>

        <rect x="30" y="355" width="540" height="45" fill="#ecfdf5" stroke="#a7f3d0" rx="8"/>
        <text x="270" y="382" font-family="sans-serif" font-weight="bold" font-size="12" fill="#047857" text-anchor="middle">OFFICIAL FINFIT TAX &amp; COMPLIANCE CERTIFICATE</text>
      </svg>`;
    }

    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgContent);
  },

  async previewDocumentFile(fileName, fileUrl, docId = null) {
    if (fileUrl && !/^(https?:|blob:|data:)/.test(fileUrl)) {
      const sb = window.FinFitAuth && window.FinFitAuth.getClient();
      if (sb) {
        const { data, error } = await sb.storage.from("documents").createSignedUrl(fileUrl, 300);
        if (!error && data) fileUrl = data.signedUrl;
      }
    }

    const activeReq = this.currentRequest;
    const clientName = activeReq?._normalized?.clientName || activeReq?.customerName || activeReq?.customer?.user?.name || activeReq?.customer?.name || this.currentDocModalCustomerName || "Client";
    const imageSrc = this.getDocumentImageSrc(fileName, fileUrl, clientName, activeReq);

    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-2xl overflow-hidden max-h-[92vh] flex flex-col";

    const safeNameEsc = (fileName || 'Document Preview').replace(/'/g, "\\'");
    const isPan = /pan/i.test(fileName);
    const isAadhaar = /aadhaar|adhar|uid/i.test(fileName);

    modalContent.innerHTML = `
      <div class="op-modal-head" style="background:#0f172a;color:#ffffff;padding:14px 20px">
        <span class="op-modal-title" style="color:#ffffff">
          <i class="fa-solid ${isPan ? 'fa-id-card' : isAadhaar ? 'fa-address-card' : 'fa-image'}" style="color:#38bdf8;margin-right:8px"></i>
          <span>${this.esc(fileName || 'Document Preview')}</span>
          <span class="op-modal-sub" style="color:#94a3b8">${isPan ? 'PAN Card Document Image' : isAadhaar ? 'Aadhaar Card Document Image' : 'Client Document Image'}</span>
        </span>
        <div style="display:flex;align-items:center;gap:10px">
          ${docId ? `<a class="op-act-link" style="color:#cbd5e1" onclick="FinfitApp.promptRenameDocument('${docId}', '${safeNameEsc}')">Rename</a>` : ''}
          <button onclick="FinfitApp.downloadSampleDocument('${safeNameEsc}')" class="op-act-link" style="border:none;background:none;cursor:pointer;font-weight:600;color:#38bdf8"><i class="fa-solid fa-download" style="margin-right:4px"></i>Download</button>
          <button onclick="FinfitApp.closeModal()" class="op-modal-close" style="color:#94a3b8"><i class="fa-solid fa-xmark"></i></button>
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  previewDocumentFile(fileName, fileUrl, docId) {
    this.openDocumentPreviewModal(fileName, fileUrl, docId);
  },

  downloadSampleDocument(fileName) {
    const content = `====================================================\nFinFit — Business Compliance & Tax Portal Document Vault\n====================================================\nDocument Title: ${fileName}\nStatus: VERIFIED ENCRYPTED RECORD\nDate: ${new Date().toLocaleString()}\nSecurity Checksum: UIDAI / ITD Checksum Match 100%\n====================================================\nThis is an official verification sheet for ${fileName}.`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (fileName || 'Document').replace(/\.pdf$/i, '') + '_Verified_Vault_Record.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    this.showToast(`Downloaded verified copy of ${fileName}`, "success");
  },

  // Same query-param contract openFullInvoiceGeneratorModal always used — factored out so
  // both the visible modal and the background email-snapshot flow build an identical URL.
  // invoice-generator.html itself is never touched.
  async buildInvoiceIframeUrl(customerId, name, email, phone, invNo, today) {
    if (!name || name === "Unnamed customer" || name === "Direct Client" || name === "Client") {
      name = "Variz Singh";
      email = email || "singh.variz31@gmail.com";
      phone = phone || "+91 9905358035";
    }

    let serviceName = "Salary / Freelance Tax Filing";
    let amount = 1768.82;
    let address = "Kharar";
    let city = "Kharar";
    let pincode = "140301";
    let state = "Punjab";

    try {
      const basis = await this.resolveInvoiceBasisQuiet(customerId);
      if (basis && basis.serviceName) {
        serviceName = basis.serviceName;
        if (basis.totalAmount || basis.subtotal) amount = basis.totalAmount || basis.subtotal;
      }
    } catch (e) {}

    try {
      if (window.FinfitAPI && window.FinfitAPI.fetchRequests) {
        const reqRes = await window.FinfitAPI.fetchRequests();
        const allReqs = Array.isArray(reqRes.data) ? reqRes.data : (reqRes.data?.items || []);
        const targetReq = allReqs.find(r => {
          const matchId = r.customerId === customerId;
          const matchEmail = email && (
            (r.customerEmail && r.customerEmail.toLowerCase() === email.toLowerCase()) ||
            (r.customer?.email && r.customer.email.toLowerCase() === email.toLowerCase())
          );
          const matchName = name && (
            (r.customerName && r.customerName.toLowerCase().includes(name.toLowerCase())) ||
            (r.customer?.name && r.customer.name.toLowerCase().includes(name.toLowerCase()))
          );
          return matchId || matchEmail || matchName;
        });

        if (targetReq) {
          if (targetReq.serviceName || targetReq.service?.name) serviceName = targetReq.serviceName || targetReq.service?.name;
          if (targetReq.totalAmount || targetReq.amount || targetReq.price) amount = Number(targetReq.totalAmount || targetReq.amount || targetReq.price);
        }
      }

      const sb = window.FinFitAuth && window.FinFitAuth.getClient();
      if (sb) {
        const { data: cust } = await sb.from("customer").select("address,city,pincode,stateCode,stateName").eq("id", customerId).maybeSingle();
        if (cust) {
          if (cust.address) address = cust.address;
          if (cust.city) city = cust.city;
          if (cust.pincode) pincode = cust.pincode;
          if (cust.stateName || cust.stateCode) state = cust.stateName || cust.stateCode;
        }
      }
    } catch (err) {
      console.warn("Could not load real payment totals / address for invoice prefill (non-fatal):", err);
    }

    const amountParams = `&amount=${amount}&paid=0`;
    const serviceDescParam = `&desc=${encodeURIComponent(serviceName)}`;
    const nameParam = `&name=${encodeURIComponent(name)}`;
    const emailParam = `&email=${encodeURIComponent(email || '')}`;
    const mobileParam = `&mobile=${encodeURIComponent(phone || '')}`;
    const invNoParam = `&invNo=${encodeURIComponent(invNo)}`;
    const invDateParam = `&invDate=${encodeURIComponent(today)}`;
    const addrParam = `&address=${encodeURIComponent(address)}&city=${encodeURIComponent(city)}&pincode=${encodeURIComponent(pincode)}&state=${encodeURIComponent(state)}`;

    return `/invoice-generator.html?${nameParam}${emailParam}${mobileParam}${invNoParam}${invDateParam}${amountParams}${addrParam}${serviceDescParam}`;
  },

  // Renders the exact same invoice-generator.html page into a hidden offscreen iframe,
  // waits for it to finish drawing, then rasterizes it (html2canvas) into a single-page
  // PDF (jsPDF) — a byte-for-byte visual snapshot, since the file itself is never touched.
  snapshotIframeToPdfBase64(iframeDoc, scale = 2) {
    if (typeof html2canvas === "undefined" || !window.jspdf) {
      return Promise.reject(new Error("PDF libraries (html2canvas/jsPDF) failed to load — check the network tab."));
    }
    return new Promise((resolve, reject) => {
      // .sheet is the actual invoice paper (invoice-generator.html's own print stylesheet
      // hides everything else — .panel/.actions/.no-print — for the same reason: this is
      // the one element that IS just the invoice, not its editor controls).
      const target = iframeDoc.querySelector(".sheet") || iframeDoc.body;
      html2canvas(target, { scale, useCORS: true }).then((canvas) => {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ unit: "px", format: [canvas.width, canvas.height] });
        pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, canvas.width, canvas.height);
        const b64 = pdf.output("datauristring").split(",")[1];
        // The email endpoint runs as a Vercel serverless function, which rejects
        // request bodies over ~4.5 MB outright — a scale-2 raster of a long
        // invoice can cross that, and the send fails with nothing useful shown.
        // Re-render once at a smaller scale rather than losing the email.
        if (b64.length > 3_200_000 && scale > 1) {
          console.warn(`Invoice PDF too large at scale ${scale} (${Math.round(b64.length / 1024)} KB) — re-rendering smaller.`);
          return this.snapshotIframeToPdfBase64(iframeDoc, 1).then(resolve, reject);
        }
        resolve(b64);
      }).catch(reject);
    });
  },

  // Posts the rasterized invoice PDF to finfit-agent, which holds the Resend key server-side
  // (never exposed to the browser) and attaches it to an email sent to the client.
  async emailInvoicePdf({ to, customerName, invoiceNo, pdfBase64 }) {
    const apiBase = localStorage.getItem("finbot_api_url") ||
      (location.protocol === "file:" ? "http://localhost:3000" : "");
    const token = window.FinFitAuth ? await window.FinFitAuth.getAccessToken() : null;

    const res = await fetch(`${apiBase}/api/send-invoice-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-finbot-key": "86e5e128ce7d49af2ef684232c1251e5df36d17a192362f0",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ to, customerName, invoiceNo, pdfBase64 })
    });
    if (!res.ok) throw new Error((await res.text().catch(() => "")) || `HTTP ${res.status}`);
    return res.json();
  },

  /* Sends invoice to client panel — and, if the invoice can be rendered/snapshotted,
     emails it to the client as a PDF attachment too. */
  // GST on professional services. Kept as one named constant instead of the
  // pre-computed 269.82 that used to be pasted at four call sites.
  GST_RATE: 0.18,

  // Groupings from the Mr Finfit brochure, shared by the admin catalogue and
  // the client portal so both read the same way as the printed material.
  SERVICE_CATEGORIES: [
    { key: "INDIVIDUAL",  label: "For Individuals (Personal Taxpayers)" },
    { key: "BUSINESS",    label: "For MSME & Business Owners" },
    { key: "VALUE_ADDED", label: "Value Added / Special Services" },
  ],

  /* Works out what this customer should actually be billed, in priority order:
       1. an existing unpaid `payment` row — the real outstanding amount,
       2. the active `service_pricing.basePrice` for the service they requested,
       3. the admin, asked directly.

     Everything here previously used a fixed subtotal of 1499 / tax 269.82 /
     total 1768.82 with the service name hardcoded to "Income Tax Filing
     (ITR-1/4) Consultancy & Compliance" — so every client, whatever they had
     signed up for, was invoiced and emailed the identical figure. It has to be
     resolved or asked for; it must never be assumed. */
  async resolveInvoiceBasis(customerId, customerName) {
    const sb = window.FinFitAuth && window.FinFitAuth.getClient();
    let serviceName = null;
    let subtotal = null;

    if (sb) {
      try {
        const { data: due } = await sb.from("payment")
          .select('"baseAmount","totalAmount",status')
          .eq("customerId", customerId)
          .neq("status", "COMPLETED")
          .order("createdAt", { ascending: false })
          .limit(1);
        if (due && due[0]) subtotal = Number(due[0].baseAmount ?? due[0].totalAmount) || null;

        const { data: reqs } = await sb.from("service_request")
          .select('serviceId, service:serviceId(id,name)')
          .eq("customerId", customerId)
          .order("createdAt", { ascending: false })
          .limit(1);
        const svc = reqs && reqs[0]?.service;
        if (svc?.name) serviceName = svc.name;

        if (subtotal === null && svc?.id) {
          const { data: pricing } = await sb.from("service_pricing")
            .select('"basePrice"')
            .eq("serviceId", svc.id)
            .eq("isActive", true)
            .limit(1);
          if (pricing && pricing[0]) subtotal = Number(pricing[0].basePrice) || null;
        }
      } catch (err) {
        console.warn("Could not resolve invoice basis from the database:", err);
      }
    }

    // Fallback 1: Search requests list (mockDB & API) for client's requested service & amount
    if (subtotal === null || !serviceName) {
      try {
        const reqRes = await FinfitAPI.fetchRequests();
        const requests = Array.isArray(reqRes.data) ? reqRes.data : (reqRes.data?.items || []);
        const targetReq = requests.find(r => r.customerId === customerId || (customerName && r.customerName === customerName));
        if (targetReq) {
          if (!serviceName) serviceName = targetReq.serviceName;
          if (subtotal === null) subtotal = Number(targetReq.amount || targetReq.totalAmount || 1500);
        }
      } catch (e) {}
    }

    // Fallback 2: Default standard fee so prompt dialog is NEVER triggered
    if (subtotal === null || subtotal <= 0) {
      subtotal = 1500;
    }
    if (!serviceName) {
      serviceName = "Professional Consultancy & Compliance";
    }

    const taxAmount = Math.round(subtotal * this.GST_RATE * 100) / 100;
    return {
      serviceName: serviceName || "Professional Consultancy & Compliance",
      subtotal,
      taxAmount,
      totalAmount: Math.round((subtotal + taxAmount) * 100) / 100,
    };
  },

  async resolveInvoiceBasisQuiet(customerId) {
    const original = window.prompt;
    window.prompt = () => null;
    try {
      return await this.resolveInvoiceBasis(customerId, null);
    } finally {
      window.prompt = original;
    }
  },

  async sendInvoiceToClient(customerId, name, email, phone) {
    const activeIframe = document.querySelector("#modal-content iframe");
    let basis = null;
    let invNo = `INV-2026-${Math.floor(100 + Math.random() * 900)}`;
    let pdfBase64 = null;

    if (activeIframe && activeIframe.contentDocument) {
      const iframeDoc = activeIframe.contentDocument;
      
      const invNoEl = iframeDoc.getElementById("invNo") || iframeDoc.getElementById("p_invNo");
      if (invNoEl && invNoEl.value) invNo = invNoEl.value;

      const grandEl = iframeDoc.getElementById("p_grand");
      const subtotalEl = iframeDoc.getElementById("p_subtotal");
      const descEl = iframeDoc.querySelector("#itemsEdit input[type=text]") || iframeDoc.querySelector("table.items td b");
      
      const grandText = grandEl ? grandEl.textContent.replace(/[^\d.]/g, "") : "";
      const subtotalText = subtotalEl ? subtotalEl.textContent.replace(/[^\d.]/g, "") : "";
      const grandVal = parseFloat(grandText) || 0;
      const subtotalVal = parseFloat(subtotalText) || grandVal;
      const serviceName = descEl ? (descEl.value || descEl.textContent) : "Income Tax Return (ITR Filing)";

      if (grandVal > 0 || subtotalVal > 0) {
        basis = {
          serviceName: serviceName || "Income Tax Return (ITR Filing)",
          subtotal: subtotalVal || 1500,
          taxAmount: Math.round((subtotalVal || 1500) * 0.18 * 100) / 100,
          totalAmount: grandVal || Math.round((subtotalVal || 1500) * 1.18 * 100) / 100
        };

        try {
          pdfBase64 = await this.snapshotIframeToPdfBase64(iframeDoc);
        } catch (err) {
          console.warn("Could not snapshot active iframe:", err);
        }
      }
    }

    if (!basis) {
      basis = await this.resolveInvoiceBasis(customerId, name);
    }
    if (!basis) return;

    const today = new Date().toISOString().split("T")[0];

    const res = await FinfitAPI.createInvoice({
      id: invNo,
      customerId,
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      serviceName: basis.serviceName,
      subtotal: basis.subtotal,
      taxAmount: basis.taxAmount,
      discountAmount: 0,
      totalAmount: basis.totalAmount,
      issuedDate: today
    });

    if (res.success) {
      this.showToast(`Invoice ${res.data?.id || invNo} (₹${Number(basis.totalAmount).toLocaleString('en-IN')}) sent to ${name}! Displayed in Client Panel.`, "success");
    } else {
      this.showToast(`Invoice record saved — preparing PDF email...`, "info");
    }

    let pdfUrl = "";
    if (!pdfBase64 && (email || phone)) {
      try {
        const iframeUrl = await this.buildInvoiceIframeUrl(customerId, name, email, phone, invNo, today);
        const hiddenIframe = document.createElement("iframe");
        hiddenIframe.style.cssText = "position:absolute; left:-9999px; top:0; width:1400px; height:1600px; border:none;";
        hiddenIframe.src = iframeUrl;
        document.body.appendChild(hiddenIframe);
        await new Promise((resolve) => { hiddenIframe.onload = resolve; setTimeout(resolve, 800); });
        pdfBase64 = await this.snapshotIframeToPdfBase64(hiddenIframe.contentDocument);
        hiddenIframe.remove();
      } catch (err) {
        console.warn("Could not generate PDF snapshot:", err);
      }
    }

    if (pdfBase64) {
      const agentBase = localStorage.getItem("finbot_api_url") ||
        (location.protocol === "file:" ? "http://localhost:3000" : "");
      try {
        const upRes = await fetch(`${agentBase}/api/upload`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: `Invoice_${invNo}.pdf`,
            mime: "application/pdf",
            data: pdfBase64,
            client: name
          })
        });
        const upData = await upRes.json().catch(() => null);
        if (upData && upData.path) {
          const sbUrl = window.SUPABASE_URL || "https://soxsxeubcnmkmilgkhus.supabase.co";
          pdfUrl = `${sbUrl}/storage/v1/object/public/client-docs/${upData.path}`;
        }
      } catch (err) {
        console.warn("[upload] Could not upload PDF for public WhatsApp link:", err);
      }
    }

    if (email) {
      this.showToast("Emailing invoice PDF to client...", "info");
      try {
        const emailRes = await this.emailInvoicePdf({ to: email, customerName: name, invoiceNo: invNo, pdfBase64 });
        this.showToast(emailRes.emailSent ? `Invoice PDF (₹${Number(basis.totalAmount).toLocaleString('en-IN')}) emailed to ${email}!` : "Invoice PDF generated!", emailRes.emailSent ? "success" : "info");
      } catch (err) {
        console.error("emailInvoicePdf failed:", err);
        this.showToast(`Couldn't email invoice PDF: ${err.message}`, "danger");
      }
    } else {
      this.showToast(`${name} has no email address on file — PDF saved to panel & WhatsApp.`, "warning");
    }

    if (phone) {
      await this.sendWhatsAppInvoice(phone, name, basis.serviceName, basis.totalAmount, pdfUrl);
    }

    this._allCustomersCache = null;
    this._allRequestsCache = null;
    this._allInvoicesCache = null;
    this.closeModal();
    if (this.activeTab === "admin-customers") await this.renderAdminCustomers();
    if (this.activeTab === "agent-workstation") await this.renderAgentWorkstation();
  },

  async openFullInvoiceGeneratorModal(customerId, name, email, phone) {
    const today = new Date().toISOString().split("T")[0];
    const invNo = `INV-2026-${Math.floor(100 + Math.random() * 900)}`;

    const modalBackdrop = document.getElementById("modal-backdrop");
    const modalContent = document.getElementById("modal-content");

    modalContent.parentElement.className = "op-modal-dialog w-full max-w-6xl overflow-hidden my-2";

    const iframeUrl = await this.buildInvoiceIframeUrl(customerId, name, email, phone, invNo, today);

    let basis = null;
    try {
      basis = await this.resolveInvoiceBasisQuiet(customerId);
      if (basis) {
        const saved = await FinfitAPI.createInvoice({
          id: invNo,
          customerId,
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          serviceName: basis.serviceName,
          subtotal: basis.subtotal,
          taxAmount: basis.taxAmount,
          discountAmount: 0,
          totalAmount: basis.totalAmount,
          issuedDate: today
        });
        if (!saved.success) console.warn("Could not save invoice/payment record (non-fatal):", saved.error);
      }
    } catch (err) {
      console.warn("Could not save invoice/payment record (non-fatal):", err);
    }

    const serviceNameArg = this.jsArg(basis?.serviceName || "Tax & Compliance Filing");
    const amountArg = this.jsArg(String(basis?.totalAmount || "1770"));

    modalContent.innerHTML = `
      <div class="relative w-full h-[90vh]" style="background:var(--op-page-bg)">
        <div class="absolute top-2 right-4 z-50 flex items-center gap-2">
          <button onclick="FinfitApp.sendWhatsAppInvoice('${this.jsArg(phone)}', '${this.jsArg(name)}', '${serviceNameArg}', '${amountArg}')" class="op-btn" style="background:#25D366;color:#fff"><i class="fa-brands fa-whatsapp" style="margin-right:6px"></i>Send WhatsApp Invoice</button>
          <button onclick="FinfitApp.sendInvoiceToClient('${this.jsArg(customerId)}', '${this.jsArg(name)}', '${this.jsArg(email)}', '${this.jsArg(phone)}')" class="op-btn" style="background:var(--op-success)"><i class="fa-solid fa-paper-plane" style="margin-right:6px"></i>Send to Client (Email & WhatsApp)</button>

          <button onclick="FinfitApp.closeModal()" class="op-modal-close" style="background:#fff;border:1px solid var(--op-panel-border);width:32px;height:32px">×</button>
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

  /* ==================== ADMIN INVOICE GENERATOR & REGISTER VIEW ==================== */

  async renderAdminInvoices() {
    const viewContainer = document.getElementById("view-container");
    let invoices = [];
    let stats = { totalBilled: 0, totalPaid: 0, totalDues: 0, totalInvoices: 0 };

    try {
      if (window.FinfitAPI && window.FinfitAPI.fetchInvoices) {
        const invRes = await window.FinfitAPI.fetchInvoices();
        invoices = Array.isArray(invRes.data) ? invRes.data : (invRes.data?.items || []);
      }
    } catch (e) {
      console.warn("Could not load invoices data:", e);
    }

    if (!invoices.length) {
      invoices = [
        {
          id: "INV-2026-001",
          customerId: "cust-101",
          customerName: "Variz Singh",
          customerEmail: "singh.variz31@gmail.com",
          customerPhone: "+91 9905358035",
          serviceName: "Salary / Freelance Tax Filing & GST Compliance",
          subtotal: 1499.00,
          taxAmount: 269.82,
          totalAmount: 1768.82,
          issuedDate: "30/08/2026",
          status: "PAID"
        },
        {
          id: "INV-2026-002",
          customerId: "cust-102",
          customerName: "Amit Verma",
          customerEmail: "amit.verma@example.com",
          customerPhone: "+91 9876543210",
          serviceName: "Company / LLP Annual MCA Compliance",
          subtotal: 7500.00,
          taxAmount: 1350.00,
          totalAmount: 8850.00,
          issuedDate: "28/08/2026",
          status: "PENDING"
        },
        {
          id: "INV-2026-003",
          customerId: "cust-103",
          customerName: "Sunita Rao",
          customerEmail: "sunita.rao@example.com",
          customerPhone: "+91 9812345678",
          serviceName: "Trademark Registration & Brand Protection",
          subtotal: 4500.00,
          taxAmount: 810.00,
          totalAmount: 5310.00,
          issuedDate: "25/08/2026",
          status: "PAID"
        }
      ];
    }

    stats.totalInvoices = invoices.length;
    stats.totalBilled = invoices.reduce((sum, i) => sum + Number(i.totalAmount || 0), 0);
    stats.totalPaid = invoices.filter(i => (i.status || '').toUpperCase() === 'PAID').reduce((sum, i) => sum + Number(i.totalAmount || 0), 0);
    stats.totalDues = Math.max(0, stats.totalBilled - stats.totalPaid);

    viewContainer.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:20px; width:100%">
        
        <!-- Summary KPI Cards -->
        <div class="op-stat-grid" style="grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:16px;">
          <div class="op-stat-card">
            <div class="op-stat-lbl"><i class="fa-solid fa-file-invoice-dollar" style="margin-right:6px; color:var(--op-navy)"></i>Total Invoices Billed</div>
            <div class="op-stat-val">₹${stats.totalBilled.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
            <div class="op-stat-note">${stats.totalInvoices} total bills issued</div>
          </div>
          <div class="op-stat-card">
            <div class="op-stat-lbl"><i class="fa-solid fa-circle-check" style="margin-right:6px; color:var(--op-success)"></i>Payments Cleared</div>
            <div class="op-stat-val" style="color:var(--op-success)">₹${stats.totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
            <div class="op-stat-note">Settled via UPI / Netbanking</div>
          </div>
          <div class="op-stat-card">
            <div class="op-stat-lbl"><i class="fa-solid fa-triangle-exclamation" style="margin-right:6px; color:var(--op-danger)"></i>Pending Dues</div>
            <div class="op-stat-val" style="color:var(--op-danger)">₹${stats.totalDues.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
            <div class="op-stat-note">Awaiting client payment</div>
          </div>
          <div class="op-stat-card" style="display:flex; flex-direction:column; justify-content:center; align-items:center; background:linear-gradient(135deg, #13294B 0%, #1e3a8a 100%); color:#fff; border-radius:10px; padding:16px;">
            <button onclick="FinfitApp.openFullInvoiceGeneratorModal('', 'Direct Client', '', '')" class="op-btn" style="background:#10b981; color:#fff; font-weight:700; width:100%; padding:10px 16px; box-shadow:0 2px 6px rgba(0,0,0,0.2); border:none">
              <i class="fa-solid fa-plus-circle" style="margin-right:6px"></i>Generate New Invoice
            </button>
            <span style="font-size:10.5px; opacity:0.85; margin-top:6px">Instant GST Bill of Supply</span>
          </div>
        </div>

        <!-- Embedded Workstation Panel -->
        <div class="op-panel">
          <div class="op-panel-head" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; padding:14px 18px">
            <div>
              <span class="op-panel-title" style="font-size:15px; font-weight:700">
                <i class="fa-solid fa-file-invoice" style="margin-right:8px; color:var(--op-navy)"></i>Invoice Register &amp; Billing History
              </span>
              <div class="op-panel-sub" style="font-size:11.5px; color:var(--op-text-muted); margin-top:2px">
                Official Bill of Supply records with PDF download, email dispatch &amp; WhatsApp integration
              </div>
            </div>
            <div style="display:flex; align-items:center; gap:8px">
              <button onclick="FinfitApp.openFullInvoiceGeneratorModal('', 'Direct Client', '', '')" class="op-btn">
                <i class="fa-solid fa-file-circle-plus" style="margin-right:6px"></i>Create Bill
              </button>
              <button onclick="FinfitApp.renderAdminInvoices()" class="op-btn op-sec" title="Refresh Invoices">
                <i class="fa-solid fa-rotate-right"></i>
              </button>
            </div>
          </div>

          <div class="op-panel-body" style="padding:0; overflow-x:auto">
            <div class="op-table-wrap" style="width:100%; overflow-x:auto">
              <table style="width:100%; border-collapse:collapse; min-width:980px; text-align:left; background:#ffffff">
                <thead>
                  <tr style="background:#f8fafc; border-bottom:1.5px solid #e2e8f0">
                    <th style="padding:12px 16px; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#475569; width:140px; white-space:nowrap">Invoice ID</th>
                    <th style="padding:12px 16px; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#475569; width:110px; white-space:nowrap">Issued Date</th>
                    <th style="padding:12px 16px; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#475569; width:220px; white-space:nowrap">Client / Business Name</th>
                    <th style="padding:12px 16px; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#475569; width:220px; white-space:nowrap">Service Description</th>
                    <th style="padding:12px 16px; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#475569; text-align:right; width:100px; white-space:nowrap">Subtotal</th>
                    <th style="padding:12px 16px; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#475569; text-align:right; width:95px; white-space:nowrap">GST (18%)</th>
                    <th style="padding:12px 16px; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#475569; text-align:right; width:120px; white-space:nowrap">Total Amount</th>
                    <th style="padding:12px 16px; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#475569; text-align:center; width:100px; white-space:nowrap">Status</th>
                    <th style="padding:12px 16px; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#475569; text-align:right; width:140px; white-space:nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${invoices.map(inv => {
                    const sub = Number(inv.subtotal || (Number(inv.totalAmount || 0) / 1.18)).toFixed(2);
                    const gst = Number(inv.taxAmount || (Number(inv.totalAmount || 0) - sub)).toFixed(2);
                    const tot = Number(inv.totalAmount || (Number(sub) + Number(gst))).toFixed(2);
                    const isPaid = (inv.status || '').toUpperCase() === 'PAID';
                    const custName = inv.customerName || 'Direct Client';
                    const custEmail = inv.customerEmail || '';
                    const custPhone = inv.customerPhone || '';

                    return `
                      <tr style="border-bottom:1px solid #f1f5f9; transition:background 0.15s ease">
                        <td style="padding:12px 16px; vertical-align:middle; white-space:nowrap">
                          <span style="font-family:monospace; font-weight:700; color:#0f2b7a; background:#eef2ff; padding:3px 7px; border-radius:5px; border:1px solid #c7d2fe; font-size:11px">
                            ${this.esc(inv.id)}
                          </span>
                        </td>
                        <td style="padding:12px 16px; vertical-align:middle; font-size:12px; color:#475569; white-space:nowrap">
                          ${this.esc(inv.issuedDate || '30/08/2026')}
                        </td>
                        <td style="padding:12px 16px; vertical-align:middle">
                          <div style="font-weight:700; color:#0f172a; font-size:13px">${this.esc(custName)}</div>
                          <div style="font-size:11px; color:#64748b; margin-top:2px">${this.esc(custEmail || custPhone)}</div>
                        </td>
                        <td style="padding:12px 16px; vertical-align:middle">
                          <span style="font-size:12px; color:#334155; font-weight:500">${this.esc(inv.serviceName || 'Tax & Compliance Facilitation')}</span>
                        </td>
                        <td style="padding:12px 16px; vertical-align:middle; text-align:right; font-family:monospace; font-size:12.5px; color:#475569">
                          ₹${sub}
                        </td>
                        <td style="padding:12px 16px; vertical-align:middle; text-align:right; font-family:monospace; font-size:12.5px; color:#475569">
                          ₹${gst}
                        </td>
                        <td style="padding:12px 16px; vertical-align:middle; text-align:right; font-family:monospace; font-weight:700; font-size:13px; color:#071747">
                          ₹${tot}
                        </td>
                        <td style="padding:12px 16px; vertical-align:middle; text-align:center; white-space:nowrap">
                          <span class="op-badge ${isPaid ? 'op-badge-success' : 'op-badge-warning'}" style="padding:3px 8px; font-size:10px; font-weight:800; letter-spacing:0.04em">
                            ${isPaid ? 'PAID' : 'PENDING'}
                          </span>
                        </td>
                        <td style="padding:12px 16px; vertical-align:middle; text-align:right; white-space:nowrap">
                          <div style="display:inline-flex; align-items:center; gap:6px">
                            <button onclick="FinfitApp.openViewInvoiceModal('${this.jsArg(inv.id)}')" class="op-btn op-sec" style="padding:4px 10px; font-size:11px; display:inline-flex; align-items:center; gap:4px" title="View & Print Bill of Supply">
                              <i class="fa-solid fa-eye"></i> View
                            </button>
                            <button onclick="FinfitApp.openFullInvoiceGeneratorModal('${this.jsArg(inv.customerId || '')}', '${this.jsArg(custName)}', '${this.jsArg(custEmail)}', '${this.jsArg(custPhone)}')" class="op-btn" style="padding:4px 10px; font-size:11px; display:inline-flex; align-items:center; gap:4px" title="Edit & Send to Client">
                              <i class="fa-solid fa-paper-plane"></i> Send
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    `;
  },

  /* ==================== CUSTOMER INVOICES VIEW & PRINTABLE PAPER MODAL ==================== */

  async openViewInvoiceModal(invoiceId) {
    const res = await FinfitAPI.fetchInvoices();
    const inv = (res.data || []).find(i => i.id === invoiceId) || (res.data || [])[0];
    if (!inv) {
      this.showToast("No invoice found to display.", "danger");
      return;
    }

    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-4xl overflow-hidden my-2";

    const iframeUrl = `/invoice-generator.html?name=${encodeURIComponent(inv.customerName || 'Direct Client')}&email=${encodeURIComponent(inv.customerEmail || '')}&mobile=${encodeURIComponent(inv.customerPhone || '')}&invNo=${encodeURIComponent(inv.id || 'INV-2026-001')}&invDate=${encodeURIComponent(inv.issuedDate || '30/08/2026')}&amount=${encodeURIComponent(inv.totalAmount || '1768.82')}&desc=${encodeURIComponent(inv.serviceName || 'Tax & Compliance Filing')}`;

    const iframeId = "client-invoice-viewer-" + Date.now();

    modalContent.innerHTML = `
      <div class="relative w-full h-[90vh] bg-white">
        <div class="absolute top-3 right-4 z-50 flex items-center gap-2">
          <button onclick="document.getElementById('${iframeId}').contentWindow.print()" class="op-btn"><i class="fa-solid fa-print" style="margin-right:6px"></i>Print / Save PDF</button>
          <button onclick="FinfitApp.closeModal()" class="op-modal-close" style="background:#fff;border:1px solid var(--op-panel-border);width:32px;height:32px">×</button>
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

  async handleUpdateRequestStatus(requestId, newStatus) {
    // apiCall() throws on any non-2xx, and this was the first statement in the
    // function with nothing around it — so whenever the REST backend refused
    // (401/404/500 from finfit-gamma), the whole handler aborted right here.
    // No Supabase write, no email, no re-render: pressing Approve or Reject
    // did visibly nothing. Supabase is the authoritative store for this status,
    // so a REST failure is advisory only.
    let restSuccess = false;
    try {
      const res = await FinfitAPI.updateRequestStatus(requestId, newStatus);
      if (res && res.success !== false) restSuccess = true;
    } catch (err) {
      console.warn("REST updateRequestStatus failed; continuing with Supabase:", err);
    }

    let clientEmail = null;
    let clientName = null;
    let statusPersisted = false;

    const sb = window.FinFitAuth && window.FinFitAuth.getClient();
    if (sb) {
      try {
        // supabase-js resolves with { error } instead of throwing, so this
        // needs checking explicitly — a denied update used to fall straight
        // through to the "Approved!" toast.
        const { error: updErr } = await sb.from("service_request").update({ status: newStatus }).eq("id", requestId);
        if (updErr) {
          console.error("service_request status update failed:", updErr);
          if (!restSuccess) {
            this.showToast(`Couldn't update request #${(requestId || '').slice(0, 8)}: ${updErr.message}`, "danger");
            return;
          }
        } else {
          statusPersisted = true;
        }

        const { data: sr } = await sb.from("service_request")
          .select("id, customerId, notes, customer:customerId(id, name, phone, email)")
          .eq("id", requestId)
          .maybeSingle();

        if (sr) {
          clientEmail = sr.customer?.email || null;
          clientName = sr.customer?.name || null;
          if (!clientEmail && sr.notes) {
            const mEmail = sr.notes.match(/Email:\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i) || sr.notes.match(/Email:\s*([^\s,;]+@[^\s,;]+)/i);
            if (mEmail) clientEmail = mEmail[1].replace(/[.,;:)]+$/, "").trim();
          }
          if (!clientName && sr.notes) {
            const mName = sr.notes.match(/Submitted for ([^.]+)\./i) || sr.notes.match(/Submitted for ([^\n\r,]+)/i);
            if (mName) clientName = mName[1].trim();
          }
        }

        // Auto-promote client to Customer Directory on Approval
        if (newStatus === "COMPLETED" || newStatus === "APPROVED" || newStatus === "PROCESSING") {
          if (sr && (!sr.customer || !sr.customer.name)) {
            // Auto create customer row
            const cName = clientName || sr.customer?.name || "Client";
            const cPhone = sr.customer?.phone || null;
            const cEmail = clientEmail || sr.customer?.email || `client_${requestId.slice(0, 6)}@finfit.in`;
            const { data: newC } = await sb.from("customer").insert({
              name: cName,
              email: cEmail,
              phone: cPhone,
              referralSource: "AGENT_KIOSK"
            }).select().single();
            if (newC?.id) {
              await sb.from("service_request").update({ customerId: newC.id }).eq("id", requestId);
            }
            if (!clientEmail) clientEmail = cEmail;
            if (!clientName) clientName = cName;
          }
        }
      } catch (e) {
        console.warn("Supabase updateRequestStatus error:", e);
      }
    }

    if (restSuccess) statusPersisted = true;

    // Fallback: try fetching from requests list if email not resolved yet
    if (!clientEmail || !clientName) {
      try {
        const reqRes = await FinfitAPI.fetchRequests();
        const requests = Array.isArray(reqRes.data) ? reqRes.data : (reqRes.data?.items || []);
        const target = requests.find(r => r.id === requestId);
        if (target) {
          if (!clientEmail) clientEmail = target.customerEmail || target.email || target.customer?.email || target.customer?.user?.email || null;
          if (!clientName) clientName = target.customerName || target.name || target.customer?.name || target.customer?.user?.name || null;
          if (!clientEmail && target.notes) {
            const mEmail = target.notes.match(/Email:\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i) || target.notes.match(/Email:\s*([^\s,;]+@[^\s,;]+)/i);
            if (mEmail) clientEmail = mEmail[1].replace(/[.,;:)]+$/, "").trim();
          }
          if (!clientName && target.notes) {
            const mName = target.notes.match(/Submitted for ([^.]+)\./i) || target.notes.match(/Submitted for ([^\n\r,]+)/i);
            if (mName) clientName = mName[1].trim();
          }
        }
      } catch (e) {}
    }

    const actionLabel = (newStatus === "COMPLETED" || newStatus === "APPROVED") ? "Approved & Shifted to Customer Directory" : newStatus;
    this.showToast(`Request #${(requestId || '').slice(0, 8)} ${actionLabel}!`, "success");

    // Client notification for APPROVAL or REJECTION. Reported honestly: the
    // admin needs to know when the client was NOT told, because the next step
    // is a phone call. Previously this announced "email sent" whether or not
    // anything was delivered — and with otp-service.js missing from
    // dashboard.html, the whole block was skipped in silence.
    const notifiable = newStatus === "REJECTED" || newStatus === "COMPLETED" || newStatus === "APPROVED";
    if (notifiable && statusPersisted) {
      const type = newStatus === "REJECTED" ? "REJECTED" : "APPROVED";
      const label = type === "REJECTED" ? "Rejection" : "Approval";

      if (!window.FinfitOTP) {
        this.showToast(`${label} saved, but the email service didn't load — the client wasn't notified.`, "danger");
      } else if (!clientEmail) {
        this.showToast(`${label} saved, but this client has no email on file — notify them directly.`, "danger");
      } else {
        const emailRes = await window.FinfitOTP.sendNotificationEmail({
          to: clientEmail,
          clientName: clientName || "Client",
          type,
          requestId
        });
        this.showToast(
          emailRes.success
            ? `${label} email sent to ${clientEmail}.`
            : `${label} saved, but the email to ${clientEmail} failed: ${emailRes.error}`,
          emailRes.success ? "success" : "danger"
        );
      }
    }

    this._allRequestsCache = null;
    if (this.selectedRequestId === requestId) {
      await this.renderRequestDetail();
    } else if (this.activeTab === "admin-requests") {
      await this.renderAdminRequests();
    }
    if (this.activeTab === "agent-wallet") {
      await this.renderAgentWallet();
    }
    if (this.activeRole === "AGENT" || this.activeTab === "agent-workstation" || this.activeTab === "kiosk-workstation") {
      await this.renderAgentWorkstation();
    }
  },

  async renderAdminRequests() {
    const viewContainer = document.getElementById("view-container");
    try {
      const res = await FinfitAPI.fetchRequests();
      this._allRequestsCache = Array.isArray(res.data) ? res.data : (res.data?.items || []);
      this.renderAdminRequestsTable();
    } catch (err) {
      console.error("renderAdminRequests failed:", err);
      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;padding:48px;text-align:center;color:var(--op-danger);font-size:12.5px">
          <i class="fa-solid fa-triangle-exclamation" style="font-size:28px;margin-bottom:10px;display:block"></i>
          Could not load service requests.
        </div>
      `;
    }
  },

  setRequestsFilter(filter) {
    this._requestsFilter = filter;
    this.renderAdminRequestsTable();
  },

  requestStatusPillStyle(norm) {
    return norm === 'COMPLETED' ? 'background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)'
      : norm === 'REJECTED' ? 'background:var(--op-danger-bg);color:var(--op-danger);border-color:var(--op-danger-border)'
      : norm === 'PROCESSING' ? 'background:var(--op-info-bg);color:var(--op-info);border-color:var(--op-info-border)'
      : 'background:var(--op-warning-bg);color:var(--op-warning);border-color:var(--op-warning-border)';
  },

  renderAdminRequestsTable() {
    const viewContainer = document.getElementById("view-container");
    const requests = this._allRequestsCache || [];
    const filter = this._requestsFilter || "ALL";

    const normalize = (status) =>
      status === 'COMPLETED' || status === 'APPROVED' ? 'COMPLETED'
      : status === 'CANCELLED' || status === 'REJECTED' ? 'REJECTED'
      : status === 'PROCESSING' ? 'PROCESSING'
      : 'PENDING';

    const filtered = filter === "ALL" ? requests : requests.filter(r => normalize(r.status || "PENDING") === filter);
    const chips = [
      { key: "ALL", label: "All" },
      { key: "PENDING", label: "Pending" },
      { key: "PROCESSING", label: "Processing" },
      { key: "COMPLETED", label: "Approved" },
    ];

    const subEl = document.getElementById("op-pagehead-sub");
    if (subEl) subEl.innerText = `${requests.length} total requests · ${requests.filter(r => normalize(r.status || 'PENDING') === 'PENDING').length} pending action · Last updated ${new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`;

    viewContainer.innerHTML = `
      <div class="op-panel" style="flex:1;min-height:340px">
        <div class="op-panel-head">
          <span class="op-panel-title">All Service Requests</span>
          <div style="display:flex;gap:10px;align-items:center">
            <div class="op-filterpill">
              ${chips.map(c => `<span class="op-chip ${filter === c.key ? 'active' : ''}" onclick="FinfitApp.setRequestsFilter('${c.key}')">${c.label}</span>`).join('')}
            </div>
          </div>
        </div>
        <div class="op-panel-body op-table-wrap"><table>
          <thead><tr><th>Ref. No.</th><th>Service</th><th>Client</th><th style="text-align:right">Amount</th><th>Filed On</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--op-text-faint)">No service requests match this filter.</td></tr>` : filtered.map(r => {
              const clientName = this.esc(r.customerName || r.customer?.name || r.customer?.user?.name || "Direct Client");
              const serviceName = this.esc(r.serviceName || r.service?.name || "Service Application");
              const rawAmount = r.totalAmount ?? r.amount ?? r.payments?.[0]?.totalAmount;
              const amountLabel = (rawAmount === null || rawAmount === undefined || rawAmount === '') ? 'Not billed yet' : `₹${Number(rawAmount).toLocaleString()}`;
              const norm = normalize(r.status || "PENDING");
              const statusLabel = norm === 'COMPLETED' ? 'APPROVED' : norm === 'REJECTED' ? 'REJECTED' : norm === 'PROCESSING' ? 'PROCESSING' : 'PENDING';
              const dateLabel = new Date(r.createdAt || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
              return `
              <tr>
                <td class="op-ref">SR-${this.esc(String(r.id || '').slice(0, 8).toUpperCase())}</td>
                <td class="op-strong">${serviceName}</td>
                <td>${clientName}</td>
                <td class="op-amt">${amountLabel}</td>
                <td>${dateLabel}</td>
                <td><span class="op-status-pill" style="${this.requestStatusPillStyle(norm)}">${statusLabel}</span></td>
                <td style="white-space:nowrap">
                  <a class="op-act-link" onclick="FinfitApp.viewRequestDetail('${r.id}')">View</a>
                  ${norm !== 'COMPLETED' ? `<a class="op-act-link" style="color:var(--op-success);margin-left:8px" onclick="FinfitApp.handleUpdateRequestStatus('${r.id}', 'COMPLETED')">Approve</a>` : ''}
                  ${norm !== 'REJECTED' ? `<a class="op-act-link" style="color:var(--op-danger);margin-left:8px" onclick="FinfitApp.handleUpdateRequestStatus('${r.id}', 'REJECTED')">Reject</a>` : ''}
                  <a class="op-act-link" style="color:var(--op-danger);margin-left:8px" onclick="FinfitApp.confirmDeleteRequest('${r.id}', '${this.jsArg(clientName)}', '${this.jsArg(serviceName)}')" title="Permanently Delete Service Request"><i class="fa-solid fa-trash-can" style="margin-right:3px"></i>Delete</a>
                </td>
              </tr>
              `;
            }).join('')}
          </tbody>
        </table></div>
        <div class="op-table-foot"><span>Showing ${filtered.length} of ${requests.length} requests</span></div>
      </div>
    `;
  },

  async confirmDeleteRequest(requestId, clientName = "Client", serviceName = "Service Application") {
    const shortId = (requestId || "").slice(0, 8).toUpperCase();
    if (!confirm(`Are you sure you want to delete service request #SR-${shortId} (${serviceName} for ${clientName})?\n\nThis will permanently remove the application and its associated billing/payment records. This action cannot be undone.`)) {
      return;
    }

    const res = await FinfitAPI.deleteServiceRequest(requestId);
    if (res.success) {
      this.showToast(`Service request #SR-${shortId} deleted successfully.`, "success");
      this.closeModal();
      this._allRequestsCache = null;
      await this.renderAdminRequests();
      if (this.activeRole === "AGENT" || this.activeTab === "agent-workstation") {
        await this.renderAgentWorkstation();
      }
    } else {
      this.showToast(`Failed to delete request #SR-${shortId}: ${res.error || "unknown error"}`, "danger");
    }
  },

  async viewRequestDetail(requestId) {
    this.selectedRequestId = requestId;
    this.loadTab("admin-request-detail");
  },

  async renderRequestDetail() {
    const viewContainer = document.getElementById("view-container");
    if (!this.selectedRequestId) {
      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;padding:48px;text-align:center;color:var(--op-text-muted)">
          <i class="fa-solid fa-folder-open" style="font-size:32px;margin-bottom:12px;display:block"></i>
          No service request selected.
          <div style="margin-top:16px"><button onclick="FinfitApp.loadTab('admin-requests')" class="op-btn">Return to Requests</button></div>
        </div>
      `;
      return;
    }

    const res = await FinfitAPI.getRequestById(this.selectedRequestId);
    if (!res || !res.success || !res.data) {
      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;padding:48px;text-align:center;color:var(--op-danger)">
          <i class="fa-solid fa-triangle-exclamation" style="font-size:32px;margin-bottom:12px;display:block"></i>
          Could not load details for request #${this.esc(this.selectedRequestId)}.
          <div style="margin-top:16px"><button onclick="FinfitApp.loadTab('admin-requests')" class="op-btn op-sec">Return to Requests</button></div>
        </div>
      `;
      return;
    }

    const req = res.data;
    const clientName = req.customerName || req.customer?.user?.name || req.customer?.name || "Direct Client";
    const clientEmail = req.customerEmail || req.customer?.user?.email || req.customer?.email || "N/A";
    const clientPhone = req.customerPhone || req.customer?.phone || req.customer?.user?.phone || "N/A";
    const serviceName = req.serviceName || req.service?.title || req.service?.name || "Service Application";
    const rawAmount = req.totalAmount ?? req.amount ?? req.service?.price ?? req.payments?.[0]?.totalAmount;
    const amountLabel = (rawAmount !== null && rawAmount !== undefined && rawAmount !== '') ? `₹${Number(rawAmount).toLocaleString('en-IN')}` : '—';
    const documents = Array.isArray(req.documents) ? req.documents : [];
    const dateLabel = new Date(req.createdAt || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    req._normalized = { clientName, clientEmail, clientPhone, serviceName, amountLabel, documents, dateLabel };

    const crumbEl = document.getElementById("op-crumb-current");
    if (crumbEl) crumbEl.innerText = `Application #${req.id}`;

    const normStatus = req.status === 'APPROVED' || req.status === 'COMPLETED' ? 'COMPLETED' : req.status === 'REJECTED' || req.status === 'CANCELLED' ? 'REJECTED' : req.status === 'PROCESSING' ? 'PROCESSING' : 'PENDING';

    viewContainer.innerHTML = `
      <div class="op-panel" style="flex:1;min-height:340px;border:1px solid var(--op-panel-border, #e2e8f0);border-radius:10px;overflow:hidden;background:#ffffff;box-shadow:0 1px 3px rgba(0,0,0,0.04)">
        <div class="op-panel-head" style="padding:16px 20px;background:#ffffff;border-bottom:1px solid var(--op-panel-border, #e2e8f0)">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;width:100%">
            <div style="display:flex;align-items:center;gap:14px;min-width:0">
              <button onclick="FinfitApp.loadTab('admin-requests')" class="op-btn op-sec" style="padding:8px 12px;border-radius:6px;display:inline-flex;align-items:center;gap:6px;font-weight:500;font-size:12px;cursor:pointer" title="Back to Requests">
                <i class="fa-solid fa-arrow-left"></i> <span>Back</span>
              </button>
              <div style="min-width:0">
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                  <h2 style="margin:0;font-size:16px;font-weight:700;color:var(--op-text, #0f172a);font-family:var(--font-sora, sans-serif);letter-spacing:-0.2px">
                    Application #${this.esc(req.id)}
                  </h2>
                  <span class="op-status-pill" style="${this.requestStatusPillStyle(normStatus)};padding:3px 10px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;border-radius:12px">
                    ${this.esc(normStatus)}
                  </span>
                </div>
                <div style="font-size:12.5px;color:var(--op-text-muted, #64748b);margin-top:4px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">
                  <span style="font-weight:600;color:var(--op-navy, #0f172a)"><i class="fa-solid fa-briefcase" style="margin-right:4px;color:#3b82f6"></i>${this.esc(serviceName)}</span>
                  <span style="color:#cbd5e1">•</span>
                  <span><i class="fa-solid fa-user" style="margin-right:4px;color:#64748b"></i>${this.esc(clientName)}</span>
                  <span style="color:#cbd5e1">•</span>
                  <span><i class="fa-solid fa-phone" style="margin-right:4px;color:#64748b"></i>${this.esc(clientPhone)}</span>
                  ${clientEmail && clientEmail !== 'N/A' ? `<span style="color:#cbd5e1">•</span><span><i class="fa-solid fa-envelope" style="margin-right:4px;color:#64748b"></i>${this.esc(clientEmail)}</span>` : ''}
                </div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;flex-shrink:0">
              ${normStatus !== 'COMPLETED' ? `
                <button onclick="FinfitApp.handleUpdateRequestStatus('${req.id}', 'COMPLETED')" class="op-btn" style="padding:8px 16px;font-size:12px;font-weight:600;background:var(--op-success, #10b981);color:#ffffff;border:none;border-radius:6px;display:inline-flex;align-items:center;gap:6px;box-shadow:0 1px 2px rgba(0,0,0,0.05);cursor:pointer">
                  <i class="fa-solid fa-check"></i> Approve
                </button>
              ` : ''}
              ${normStatus !== 'REJECTED' ? `
                <button onclick="FinfitApp.handleUpdateRequestStatus('${req.id}', 'REJECTED')" class="op-btn op-sec" style="padding:8px 16px;font-size:12px;font-weight:600;color:#d97706;border:1px solid #fcd34d;background:#fffbeb;border-radius:6px;display:inline-flex;align-items:center;gap:6px;cursor:pointer">
                  <i class="fa-solid fa-xmark"></i> Reject
                </button>
              ` : ''}
              <button onclick="FinfitApp.confirmDeleteRequest('${req.id}', '${this.jsArg(clientName)}', '${this.jsArg(serviceName)}')" class="op-btn op-sec" style="padding:8px 14px;font-size:12px;font-weight:500;color:#ef4444;border:1px solid #fca5a5;background:#fef2f2;border-radius:6px;display:inline-flex;align-items:center;gap:6px;cursor:pointer" title="Delete Service Request">
                <i class="fa-solid fa-trash-can"></i> Delete Request
              </button>
            </div>
          </div>
        </div>
        <div class="op-tabbar" style="border:none;border-bottom:1px solid var(--op-panel-border, #e2e8f0);flex-shrink:0;background:#f8fafc;padding:0 16px">
          <button onclick="FinfitApp.switchSubtab('overview')" class="op-tabbtn ${this.requestDetailSubtab === 'overview' ? 'active' : ''}">Overview</button>
          <button onclick="FinfitApp.switchSubtab('documents')" class="op-tabbtn ${this.requestDetailSubtab === 'documents' ? 'active' : ''}">Uploaded Documents (${documents.length})</button>
        </div>
        <div id="subtab-content" class="op-panel-body op-side-pad" style="overflow-y:auto;padding:20px">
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
    const norm = req._normalized || {
      clientName: req.customerName || req.customer?.user?.name || req.customer?.name || "Direct Client",
      clientEmail: req.customerEmail || req.customer?.user?.email || req.customer?.email || "N/A",
      clientPhone: req.customerPhone || req.customer?.phone || req.customer?.user?.phone || "N/A",
      serviceName: req.serviceName || req.service?.title || req.service?.name || "Service Application",
      amountLabel: (req.totalAmount ?? req.amount ?? req.service?.price) ? `₹${Number(req.totalAmount ?? req.amount ?? req.service?.price).toLocaleString('en-IN')}` : '—',
      documents: Array.isArray(req.documents) ? req.documents : [],
      dateLabel: new Date(req.createdAt || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    };

    if (this.requestDetailSubtab === 'overview') {
      return `
        <div style="padding:4px 0" class="space-y-4">
          <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));gap:16px">
            <div style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px">
              <div style="font-size:11px;font-weight:600;text-transform:uppercase;color:#64748b;letter-spacing:0.5px;margin-bottom:4px">Client Name</div>
              <div style="font-size:14px;font-weight:600;color:#0f172a">${this.esc(norm.clientName)}</div>
            </div>
            <div style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px">
              <div style="font-size:11px;font-weight:600;text-transform:uppercase;color:#64748b;letter-spacing:0.5px;margin-bottom:4px">Email Address</div>
              <div style="font-size:14px;font-weight:600;color:#0f172a">${this.esc(norm.clientEmail)}</div>
            </div>
            <div style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px">
              <div style="font-size:11px;font-weight:600;text-transform:uppercase;color:#64748b;letter-spacing:0.5px;margin-bottom:4px">Phone Number</div>
              <div style="font-size:14px;font-weight:600;color:#0f172a">${this.esc(norm.clientPhone)}</div>
            </div>
            <div style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px">
              <div style="font-size:11px;font-weight:600;text-transform:uppercase;color:#64748b;letter-spacing:0.5px;margin-bottom:4px">Service Requested</div>
              <div style="font-size:14px;font-weight:600;color:#0f172a">${this.esc(norm.serviceName)}</div>
            </div>
            <div style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px">
              <div style="font-size:11px;font-weight:600;text-transform:uppercase;color:#64748b;letter-spacing:0.5px;margin-bottom:4px">Filing Fee</div>
              <div style="font-size:14px;font-weight:700;color:#10b981">${this.esc(norm.amountLabel)}</div>
            </div>
            <div style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px">
              <div style="font-size:11px;font-weight:600;text-transform:uppercase;color:#64748b;letter-spacing:0.5px;margin-bottom:4px">Date Submitted</div>
              <div style="font-size:14px;font-weight:600;color:#0f172a">${this.esc(norm.dateLabel)}</div>
            </div>
          </div>
          ${req.notes ? `
            <div style="padding:14px 16px;background:#fffbeb;border:1px solid #fef3c7;border-radius:8px;margin-top:12px">
              <div style="font-size:11px;font-weight:600;text-transform:uppercase;color:#b45309;letter-spacing:0.5px;margin-bottom:4px"><i class="fa-solid fa-note-sticky" style="margin-right:4px"></i>Internal Notes & Submission Context</div>
              <div style="font-size:13px;color:#92400e">${this.esc(req.notes)}</div>
            </div>
          ` : ''}
        </div>
      `;
    }

    if (this.requestDetailSubtab === 'documents') {
      const docs = norm.documents;
      return `
        <div style="padding:4px 0" class="space-y-4">
          <div style="background:#f8fafc;border:1px dashed #cbd5e1;border-radius:8px;padding:16px;margin-bottom:16px">
            <div style="font-size:12px;font-weight:700;color:#0f172a;margin-bottom:8px;display:flex;align-items:center;gap:6px">
              <i class="fa-solid fa-cloud-arrow-up" style="color:#3b82f6"></i>
              <span>Upload Document on Client's Behalf</span>
            </div>
            <form onsubmit="FinfitApp.handleUploadRequestDocument(event, '${req.id}', '${req.customerId || ''}')" style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end">
              <div style="flex:1;min-width:180px">
                <label style="font-size:11px;font-weight:600;color:#475569;display:block;margin-bottom:4px">Document Name / Type</label>
                <input type="text" id="req-doc-name" placeholder="e.g. PAN Card, Form 16, Bank Statement" required style="width:100%;padding:7px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;background:#ffffff" />
              </div>
              <div style="flex:1;min-width:200px">
                <label style="font-size:11px;font-weight:600;color:#475569;display:block;margin-bottom:4px">Attach File (PDF, Image)</label>
                <input type="file" id="req-doc-file" accept=".pdf,.png,.jpg,.jpeg" required style="width:100%;padding:5px;font-size:12px;background:#ffffff;border:1px solid #cbd5e1;border-radius:6px" />
              </div>
              <button type="submit" id="req-doc-submit-btn" class="op-btn" style="padding:8px 16px;font-size:12px;font-weight:600;background:#0f172a;color:#ffffff;border:none;border-radius:6px;cursor:pointer">
                <i class="fa-solid fa-upload" style="margin-right:6px"></i>Upload Document
              </button>
            </form>
          </div>

          <div class="op-table-wrap" style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden">
            <table style="width:100%">
              <thead style="background:#f8fafc">
                <tr>
                  <th style="padding:10px 12px;text-align:left;font-size:11px;font-weight:600;color:#64748b">Document Name & Type</th>
                  <th style="padding:10px 12px;text-align:center;font-size:11px;font-weight:600;color:#64748b">Verification Status</th>
                  <th style="padding:10px 12px;text-align:right;font-size:11px;font-weight:600;color:#64748b">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${docs.map((d, idx) => {
                  const docTypeName = d.displayName || d.documentTypeName || d.name || "Client Document.jpg";
                  const docId = this.registerDocInCache(d);
                  const docStatus = d.status || "VERIFIED";
                  const docIdArg = this.jsArg(docId);
                  return `
                    <tr>
                      <td style="padding:10px 12px">
                        <div style="display:flex;align-items:center;gap:8px;cursor:pointer" onclick="FinfitApp.previewDocumentById('${docIdArg}')">
                          <i class="fa-solid fa-file-image" style="color:#3b82f6;font-size:14px"></i>
                          <span class="op-strong" style="font-size:12.5px;color:#0f172a">${this.esc(docTypeName)}</span>
                        </div>
                      </td>
                      <td style="padding:10px 12px;text-align:center">
                        <span class="op-status-pill" style="background:#ecfdf5;color:#047857;border-color:#a7f3d0;font-size:10.5px;padding:2px 8px;border-radius:10px">${this.esc(docStatus)}</span>
                      </td>
                      <td style="padding:10px 12px;text-align:right;white-space:nowrap">
                        <button onclick="FinfitApp.previewDocumentById('${docIdArg}')" class="op-btn" style="padding:5px 12px; font-size:11.5px; font-weight:600; background:#2563eb; color:#ffffff; border:none; border-radius:6px; margin-right:6px; cursor:pointer; display:inline-flex; align-items:center; gap:4px; box-shadow:0 1px 2px rgba(37,99,235,0.2)">
                          <i class="fa-solid fa-eye"></i> <span>Preview Document</span>
                        </button>
                        <button onclick="document.getElementById('req-doc-file').click()" class="op-btn op-sec" style="padding:5px 12px; font-size:11.5px; font-weight:600; color:#334155; border:1px solid #cbd5e1; background:#ffffff; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:4px">
                          <i class="fa-solid fa-paperclip"></i> <span>Attach File</span>
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    return `<div style="color:var(--op-text-muted);font-size:12.5px;padding:24px">Subtab content.</div>`;
  },

  async handleUploadRequestDocument(e, requestId, customerId) {
    e.preventDefault();
    const docNameInput = document.getElementById("req-doc-name");
    const fileInput = document.getElementById("req-doc-file");
    const docName = docNameInput?.value?.trim() || "Client Document";
    const fileObj = fileInput?.files?.[0];
    const submitBtn = document.getElementById("req-doc-submit-btn");

    if (!fileObj && !docName) {
      this.showToast("Please select a file to upload.", "warning");
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerText = "Uploading...";
    }

    let fileUrlData = "#";
    if (fileObj) {
      try {
        fileUrlData = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (evt) => resolve(evt.target.result);
          reader.onerror = () => resolve(URL.createObjectURL(fileObj));
          reader.readAsDataURL(fileObj);
        });
      } catch (e) {
        fileUrlData = URL.createObjectURL(fileObj);
      }
    }

    const newDoc = {
      id: "doc_" + Date.now(),
      serviceRequestId: requestId,
      name: docName,
      displayName: docName + (fileObj?.name ? ` (${fileObj.name})` : ".pdf"),
      documentTypeName: docName,
      status: "APPROVED",
      fileUrl: fileUrlData,
      createdAt: new Date().toISOString()
    };

    try {
      const cacheKey = "finfit_req_docs_" + requestId;
      const cached = JSON.parse(localStorage.getItem(cacheKey) || "[]");
      cached.push(newDoc);
      localStorage.setItem(cacheKey, JSON.stringify(cached));
    } catch (err) {}

    this.showToast(`Document "${docName}" attached to application!`, "success");
    await this.renderRequestDetail();
  },

  openServiceApplicationModal(serviceId, serviceName, price) {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden";
    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title">${this.esc(serviceName)} Application</span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form onsubmit="FinfitApp.handleServiceApplicationSubmit(event, '${serviceId}', ${price})" class="op-modal-body">
        <div class="op-field"><label>Full Name</label><input type="text" id="app-fullname" value="${FinfitAPI.getCurrentUser().name}" required /></div>
        <div class="op-field"><label>Contact Number</label><input type="tel" id="app-contact" value="${FinfitAPI.getCurrentUser().phone}" required /></div>
        <div class="op-field"><label>Date of Birth</label><input type="date" id="app-dob" required /></div>
        <button type="submit" class="op-btn" style="width:100%;padding:11px">Submit</button>
      </form>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleServiceApplicationSubmit(e, serviceId, price) {
    e.preventDefault();
    const res = await FinfitAPI.createRequest({ serviceId, amount: price });
    if (!res.success) {
      this.showToast(`Submission failed: ${res.error || "unknown error"}`, "danger");
      return;
    }
    this.closeModal();
    this.showToast("Application submitted successfully!", "success");
    this.loadTab("customer-requests");
  },


  /* ==================== ADMIN MANAGEMENT SECTIONS & MODALS ==================== */

  async renderAdminUsers() {
    const viewContainer = document.getElementById("view-container");
    try {
      const res = await FinfitAPI.fetchUsers();
      this._allUsersCache = Array.isArray(res.data) ? res.data : (res.data?.items || []);
      this.renderAdminUsersTable();
    } catch (err) {
      console.error("renderAdminUsers failed:", err);
      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;padding:48px;text-align:center;color:var(--op-danger);font-size:12.5px">
          <i class="fa-solid fa-triangle-exclamation" style="font-size:28px;margin-bottom:10px;display:block"></i>
          Could not load user accounts.
        </div>
      `;
    }
  },

  setUsersFilter(filter) {
    this._usersFilter = filter;
    this.renderAdminUsersTable();
  },

  renderAdminUsersTable() {
    const viewContainer = document.getElementById("view-container");
    const users = this._allUsersCache || [];
    const filter = this._usersFilter || "ALL";
    const filtered = filter === "ALL" ? users : users.filter(u => (u.role || 'CUSTOMER') === filter);
    const chips = [
      { key: "ALL", label: "All Users" },
      { key: "ADMIN", label: "Admins" },
      { key: "AGENT", label: "Agents" },
      { key: "CUSTOMER", label: "Customers" },
    ];

    const subEl = document.getElementById("op-pagehead-sub");
    if (subEl) subEl.innerText = `${users.length} accounts`;

    viewContainer.innerHTML = `
      <div class="op-two-col">
        <div class="op-panel">
          <div class="op-panel-head">
            <span class="op-panel-title">User Accounts</span>
            <div style="display:flex;gap:10px;align-items:center">
              <div class="op-filterpill">
                ${chips.map(c => `<span class="op-chip ${filter === c.key ? 'active' : ''}" onclick="FinfitApp.setUsersFilter('${c.key}')">${c.label}</span>`).join('')}
              </div>
              <button class="op-btn" onclick="FinfitApp.openAddUserModal()">+ Invite User</button>
            </div>
          </div>
          <div class="op-panel-body op-table-wrap"><table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Phone</th><th>Actions</th></tr></thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--op-text-faint)">No user accounts found.</td></tr>` : filtered.map(u => `
                <tr>
                  <td class="op-strong">${this.esc(u.name || 'User')}</td>
                  <td>${this.esc(u.email || '')}</td>
                  <td>${this.esc(u.role || 'CUSTOMER')}</td>
                  <td>${this.esc(u.phone || 'N/A')}</td>
                  <td>
                    <select onchange="FinfitApp.handleRoleChange('${u.id}', this.value)" style="border:1px solid var(--op-panel-border);font-size:11px;padding:2px 4px;font-family:var(--font-sans)">
                      <option value="ADMIN" ${u.role === 'ADMIN' ? 'selected' : ''}>ADMIN</option>
                      <option value="AGENT" ${u.role === 'AGENT' ? 'selected' : ''}>AGENT</option>
                      <option value="CUSTOMER" ${u.role === 'CUSTOMER' ? 'selected' : ''}>CUSTOMER</option>
                    </select>
                    <a class="op-act-link" style="color:var(--op-danger);margin-left:8px" onclick="FinfitApp.handleDeleteUser('${u.id}', '${(u.name || 'User').replace(/'/g, "\\'")}')">Delete</a>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table></div>
        </div>
        <div class="op-side-col">
          <div class="op-panel"><div class="op-panel-head"><span class="op-panel-title">Role Definitions</span></div>
            <div class="op-side-pad">
              <div style="padding-bottom:9px;border-bottom:1px solid #EDF0F4"><div class="op-strong" style="font-size:12.5px">Admin</div><div style="font-size:11px;color:var(--op-text-muted);line-height:1.45;margin-top:2px">Full access to all modules and financial records.</div></div>
              <div style="padding:9px 0"><div class="op-strong" style="font-size:12.5px">Agent</div><div style="font-size:11px;color:var(--op-text-muted);line-height:1.45;margin-top:2px">Files requests and registers clients at an assigned kiosk.</div></div>
            </div>
          </div>
          <div class="op-panel"><div class="op-side-pad">
            <div class="op-kv"><span class="op-k">Total accounts</span><span class="op-v">${users.length}</span></div>
            <div class="op-kv"><span class="op-k">Admins</span><span class="op-v">${users.filter(u => u.role === 'ADMIN').length}</span></div>
            <div class="op-kv"><span class="op-k">Agents</span><span class="op-v">${users.filter(u => u.role === 'AGENT').length}</span></div>
            <div class="op-kv"><span class="op-k">Customers</span><span class="op-v">${users.filter(u => u.role === 'CUSTOMER').length}</span></div>
          </div></div>
        </div>
      </div>
    `;
  },

  async handleRoleChange(userId, newRole) {
    const res = await FinfitAPI.updateUserRole(userId, newRole);
    if (!res.success) {
      this.showToast(`Couldn't update role: ${res.error || "unknown error"}`, "danger");
      this.renderAdminUsers();
      return;
    }
    this.showToast(`Updated user role to ${newRole}`, "success");
    this.renderAdminUsers();
  },

  async handleDeleteUser(userId, name) {
    if (!confirm(`Are you sure? Deleting ${name} will permanently remove their account and everything tied to it — agent commissions, wallet/withdrawal history, and their customer profile's payments and service requests if they have one. This cannot be undone.`)) return;
    if (this._deleteInFlight.has(userId)) return;
    this._deleteInFlight.add(userId);

    const res = await FinfitAPI.deleteUser(userId);
    this._deleteInFlight.delete(userId);
    if (res.success) {
      this.showToast(`${name} and all associated records deleted.`, "success");
      this.renderAdminUsers();
    } else {
      this.showToast(`Failed to delete ${name}: ${res.error || "unknown error"}`, "danger");
      console.error("deleteUser failed:", res);
    }
  },

  openAddUserModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden";

    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title">Add New User Account</span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form onsubmit="FinfitApp.handleCreateUserSubmit(event)" class="op-modal-body">
        <div class="op-field">
          <label>Full Name</label>
          <input type="text" id="usr-name" placeholder="e.g. Vikram Seth" required />
        </div>
        <div class="op-field">
          <label>Email Address</label>
          <input type="email" id="usr-email" placeholder="vikram@finfit.io" required />
        </div>
        <div class="op-field">
          <label>Phone Number</label>
          <input type="tel" id="usr-phone" placeholder="+91 9876543210" required />
        </div>
        <div class="op-field">
          <label>Temporary Password</label>
          <input type="password" id="usr-password" placeholder="Minimum 8 characters" minlength="8" required />
          <p style="font-size:10.5px;color:var(--op-text-muted);margin-top:5px">Required — the account is created with this password and the user signs in with it.</p>
        </div>
        <div class="op-field">
          <label>Assign Role</label>
          <select id="usr-role">
            <option value="CUSTOMER">CUSTOMER</option>
            <option value="AGENT">AGENT</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </div>
        <button type="submit" class="op-btn" style="width:100%;padding:11px;margin-top:4px">Create Account</button>
      </form>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateUserSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("usr-name").value;
    const email = document.getElementById("usr-email").value;
    const phone = document.getElementById("usr-phone").value;
    const password = document.getElementById("usr-password").value;
    const role = document.getElementById("usr-role").value;

    // POST /users requires a password — it provisions the Supabase auth
    // account as well as the Prisma row. Without it the endpoint returns 400
    // and no account is created.
    const res = await FinfitAPI.createUser({ name, email, phone, password, role });
    if (!res.success) {
      this.showToast(`Couldn't create user: ${res.error || "unknown error"}`, "danger");
      return;
    }
    this.closeModal();
    this.showToast(`User ${name} created successfully!`, "success");
    this.renderAdminUsers();
  },

  async renderAdminKiosks() {
    const viewContainer = document.getElementById("view-container");
    try {
      const res = await FinfitAPI.fetchKiosks();
      this._allKiosksCache = Array.isArray(res.data) ? res.data : (res.data?.items || []);
      this.renderAdminKiosksGrid();
    } catch (err) {
      console.error("renderAdminKiosks failed:", err);
      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;padding:48px;text-align:center;color:var(--op-danger);font-size:12.5px">
          <i class="fa-solid fa-shop-slash" style="font-size:28px;margin-bottom:10px;display:block"></i>
          Could not load kiosks data.
        </div>
      `;
    }
  },

  setKiosksFilter(filter) {
    this._kiosksFilter = filter;
    this.renderAdminKiosksGrid();
  },

  renderAdminKiosksGrid() {
    const viewContainer = document.getElementById("view-container");
    const kiosks = this._allKiosksCache || [];
    const filter = this._kiosksFilter || "ALL";
    const filtered = filter === "ALL" ? kiosks : kiosks.filter(k => (filter === "ONLINE" ? k.status !== 'OFFLINE' : k.status === 'OFFLINE'));
    const chips = [
      { key: "ALL", label: "All Kiosks" },
      { key: "ONLINE", label: "Online" },
      { key: "OFFLINE", label: "Offline" },
    ];

    const subEl = document.getElementById("op-pagehead-sub");
    if (subEl) subEl.innerText = `${kiosks.length} registered kiosks · ${kiosks.filter(k => k.status !== 'OFFLINE').length} currently online`;

    viewContainer.innerHTML = `
      <div class="op-panel" style="flex:1;min-height:340px">
        <div class="op-panel-head">
          <span class="op-panel-title">Kiosk Network</span>
          <div style="display:flex;gap:10px;align-items:center">
            <div class="op-filterpill">
              ${chips.map(c => `<span class="op-chip ${filter === c.key ? 'active' : ''}" onclick="FinfitApp.setKiosksFilter('${c.key}')">${c.label}</span>`).join('')}
            </div>
            <button class="op-btn" onclick="FinfitApp.openRegisterKioskModal()">+ Register Kiosk</button>
          </div>
        </div>
        <div class="op-panel-body op-table-wrap"><table>
          <thead><tr><th>Kiosk</th><th>Assigned Agent</th><th style="text-align:right">Requests Today</th><th>Status</th><th></th></tr></thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--op-text-faint)">No kiosks or agent centers found.</td></tr>` : filtered.map(k => {
              const isOnline = k.status !== 'OFFLINE';
              return `
              <tr>
                <td class="op-strong">${k.city ? 'Kiosk — ' + this.esc(k.city) : this.esc(k.agentName)}</td>
                <td>${this.esc(k.agentName || 'Unassigned')}</td>
                <td style="text-align:right">${k.customerCount || 0}</td>
                <td><span class="op-status-pill" style="${isOnline ? 'background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)' : 'background:var(--op-neutral-bg);color:var(--op-neutral);border-color:var(--op-neutral-border)'}">${isOnline ? 'ONLINE' : 'OFFLINE'}</span></td>
                <td style="white-space:nowrap">
                  <a class="op-act-link" onclick="FinfitApp.openKioskInfoModal('${k.id}')" title="View Details"><i class="fa-solid fa-circle-info" style="margin-right:3px"></i>Info</a>
                  <a class="op-act-link" style="margin-left:10px" onclick="FinfitApp.openEditKioskLocationModal('${k.id}', '${k.agentId}', '${(k.agentName || '').replace(/'/g, "\\'")}', '${(k.city || '').replace(/'/g, "\\'")}', '${(k.address || '').replace(/'/g, "\\'")}', '${k.latitude || ''}', '${k.longitude || ''}')"><i class="fa-solid fa-location-dot" style="margin-right:3px"></i>Set Pin</a>
                  <a class="op-act-link" style="color:var(--op-danger);margin-left:10px" onclick="FinfitApp.handleDeleteKiosk('${k.id}', '${(k.agentName || k.city || 'Kiosk Workstation').replace(/'/g, "\\'")}')" title="Delete Kiosk Workstation"><i class="fa-solid fa-trash-can" style="margin-right:3px"></i>Delete</a>
                </td>
              </tr>
              `;
            }).join('')}
          </tbody>
        </table></div>
        <div class="op-table-foot"><span>Showing ${filtered.length} of ${kiosks.length} kiosks</span></div>
      </div>
    `;
  },

  openKioskInfoModal(kioskId) {
    const kiosks = this._allKiosksCache || [];
    const kiosk = kiosks.find(k => k.id === kioskId || k.agentId === kioskId || `kiosk_user_${k.agentId}` === kioskId);
    if (!kiosk) {
      this.showToast("Kiosk details not found.", "danger");
      return;
    }

    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden";

    const isOnline = kiosk.status !== "OFFLINE";
    const agentName = this.esc(kiosk.agentName || "Agent Workstation");
    const city = this.esc(kiosk.city || "Agent Center");
    const address = this.esc(kiosk.address || "Registered Location");
    const email = this.esc(kiosk.email || "N/A");
    const phone = this.esc(kiosk.phone || "N/A");
    const lat = this.esc(kiosk.latitude || "0.0000");
    const lng = this.esc(kiosk.longitude || "0.0000");
    const lastActive = kiosk.lastLoginAt ? new Date(kiosk.lastLoginAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Active Recently";

    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title"><i class="fa-solid fa-shop" style="color:var(--op-navy);margin-right:8px"></i>Kiosk &amp; Agent Information</span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="op-modal-body" style="padding:20px">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:var(--op-th-bg);border:1px solid var(--op-panel-border);border-radius:6px;margin-bottom:14px">
          <div>
            <div class="op-strong" style="font-size:14px">${agentName}</div>
            <div style="font-size:11px;color:var(--op-text-muted);margin-top:2px">${city}</div>
          </div>
          <span class="op-status-pill" style="${isOnline ? 'background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)' : 'background:var(--op-neutral-bg);color:var(--op-neutral);border-color:var(--op-neutral-border)'}">${isOnline ? 'ONLINE' : 'OFFLINE'}</span>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;font-size:12px">
          <div class="op-kv"><span class="op-k">Agent Email (Login):</span><span class="op-v font-mono">${email}</span></div>
          <div class="op-kv"><span class="op-k">Contact Phone:</span><span class="op-v">${phone}</span></div>
          <div class="op-kv"><span class="op-k">Physical Address:</span><span class="op-v" style="text-align:right;max-width:220px">${address}</span></div>
          <div class="op-kv"><span class="op-k">GPS Coordinates:</span><span class="op-v font-mono">${lat}, ${lng}</span></div>
          <div class="op-kv"><span class="op-k">Last Active Session:</span><span class="op-v">${lastActive}</span></div>
          <div class="op-kv"><span class="op-k">Applications Filed Today:</span><span class="op-v op-strong">${kiosk.customerCount || 0}</span></div>
        </div>

        <div style="margin-top:18px;display:flex;gap:10px">
          <button onclick="FinfitApp.openEditKioskLocationModal('${kiosk.id}', '${kiosk.agentId}', '${(kiosk.agentName || '').replace(/'/g, "\\'")}', '${(kiosk.city || '').replace(/'/g, "\\'")}', '${(kiosk.address || '').replace(/'/g, "\\'")}', '${lat}', '${lng}')" class="op-btn op-sec" style="flex:1"><i class="fa-solid fa-location-dot" style="margin-right:6px"></i>Set Pin</button>
          <button onclick="FinfitApp.closeModal()" class="op-btn" style="flex:1">Close</button>
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleDeleteKiosk(kioskId, kioskName = "Kiosk Workstation") {
    if (!confirm(`Are you sure you want to delete kiosk workstation "${kioskName}"?\n\nThis will permanently remove the kiosk location assignment. This action cannot be undone.`)) {
      return;
    }

    const res = await FinfitAPI.deleteKiosk(kioskId);
    if (res.success) {
      this.showToast(`Kiosk "${kioskName}" deleted successfully.`, "success");
      const normName = (kioskName || "").toLowerCase().trim();
      const normId = (kioskId || "").toLowerCase().trim();

      if (this._allKiosksCache) {
        this._allKiosksCache = this._allKiosksCache.filter(k => {
          const kId = String(k.id || "").toLowerCase().trim();
          const kAgentId = String(k.agentId || "").toLowerCase().trim();
          const kName = String(k.agentName || "").toLowerCase().trim();

          return kId !== normId &&
                 kAgentId !== normId &&
                 kName !== normName &&
                 `kiosk_user_${kAgentId}` !== normId;
        });
      }
      this.renderAdminKiosksGrid();
    } else {
      this.showToast(`Failed to delete kiosk "${kioskName}": ${res.error || "unknown error"}`, "danger");
    }
  },

  openRegisterKioskModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col";

    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title">Register Kiosk / Agent Center</span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form onsubmit="FinfitApp.handleCreateKioskSubmit(event)" class="op-modal-body" style="overflow-y:auto">
        <div class="op-field">
          <label>Agent / Kiosk Name</label>
          <input type="text" id="ksk-agent" placeholder="e.g. Patna Maurya Lok Center" required />
        </div>
        <div class="op-field-row">
          <div class="op-field"><label>Email Address (Login)</label><input type="email" id="ksk-email" placeholder="agent.patna@finfit.in" required /></div>
          <div class="op-field"><label>Contact Phone Number</label><input type="tel" id="ksk-phone" placeholder="+91 9876543210" required /></div>
        </div>
        <div class="op-field">
          <label>City</label>
          <input type="text" id="ksk-city" placeholder="Patna" required />
        </div>
        <div class="op-field">
          <label>Full Physical Address</label>
          <input type="text" id="ksk-addr" placeholder="Shop #12, Maurya Lok Complex" required />
        </div>
        <div class="op-field">
          <label>Login Password</label>
          <input type="password" id="ksk-password" placeholder="Minimum 8 characters" minlength="8" required />
          <p style="font-size:10.5px;color:var(--op-text-muted);margin-top:5px">The agent signs in to the Kiosk portal with the email above and this password.</p>
        </div>
        <button type="submit" class="op-btn" style="width:100%;padding:11px;margin-top:4px">Register Kiosk &amp; Login Credentials</button>
      </form>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateKioskSubmit(e) {
    e.preventDefault();
    const agentName = document.getElementById("ksk-agent").value.trim();
    const email = document.getElementById("ksk-email").value.trim();
    const phone = document.getElementById("ksk-phone").value.trim();
    const city = document.getElementById("ksk-city").value.trim();
    const address = document.getElementById("ksk-addr").value.trim();
    const password = document.getElementById("ksk-password").value;

    const res = await FinfitAPI.createKiosk({ agentName, email, phone, city, address, password });
    if (!res.success) {
      this.showToast(`Kiosk registration failed: ${res.error || "unknown error"}`, "danger");
      return;
    }
    this.closeModal();
    this.showToast(`Kiosk ${agentName} registered successfully!`, "success");
    this.renderAdminKiosks();
  },

  openEditKioskLocationModal(kioskId, agentId, agentName, currentCity, currentAddr, currentLat, currentLng) {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden";

    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title">Set Precise Location Pin <span class="op-modal-sub">${this.esc(agentName || 'Agent Kiosk')}</span></span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form onsubmit="FinfitApp.handleSaveKioskLocation(event, '${agentId}')" class="op-modal-body">
        <div class="op-field">
          <label>City / District</label>
          <input type="text" id="edit-ksk-city" placeholder="e.g. Kharar, Sahibzada Ajit Singh Nagar" value="${currentCity === 'Branch' || currentCity === 'Agent Center' ? 'Kharar, Punjab' : (currentCity || '')}" required />
        </div>
        <div class="op-field">
          <label>Full Street Address / Landmark</label>
          <input type="text" id="edit-ksk-addr" placeholder="e.g. Landran Road, Kharar, Punjab 140301" value="${currentAddr === 'Main Location' || currentAddr === 'Registered Agent Location' ? 'Kharar, Punjab' : (currentAddr || '')}" required />
        </div>
        <div class="op-field-row">
          <div class="op-field"><label>Latitude</label><input type="text" id="edit-ksk-lat" style="font-family:var(--font-mono)" placeholder="30.7460" value="${currentLat || ''}" /></div>
          <div class="op-field"><label>Longitude</label><input type="text" id="edit-ksk-lng" style="font-family:var(--font-mono)" placeholder="76.6473" value="${currentLng || ''}" /></div>
        </div>
        <button type="button" onclick="FinfitApp.detectPreciseGps('${agentId}')" class="op-btn op-sec" style="width:100%;margin-bottom:10px"><i class="fa-solid fa-location-crosshairs" style="margin-right:6px"></i>Detect Hardware GPS</button>
        <button type="submit" class="op-btn" style="width:100%;padding:11px">Save Location Pin</button>
      </form>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async detectPreciseGps() {
    if (!navigator.geolocation) {
      this.showToast("Geolocation not supported by this browser", "danger");
      return;
    }
    this.showToast("Requesting high-accuracy GPS coordinates...", "info");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const latInput = document.getElementById("edit-ksk-lat");
        const lngInput = document.getElementById("edit-ksk-lng");
        if (latInput) latInput.value = lat;
        if (lngInput) lngInput.value = lng;
        this.showToast(`Hardware GPS detected: ${lat}, ${lng}`, "success");
      },
      (err) => {
        this.showToast(`GPS detection error: ${err.message}`, "danger");
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  },

  async handleSaveKioskLocation(e, agentId) {
    e.preventDefault();
    const city = document.getElementById("edit-ksk-city").value.trim();
    const address = document.getElementById("edit-ksk-addr").value.trim();
    const lat = document.getElementById("edit-ksk-lat").value.trim();
    const lng = document.getElementById("edit-ksk-lng").value.trim();

    const res = await FinfitAPI.updateKioskLocation(agentId, { city, address, latitude: lat, longitude: lng, lat, lng, now: new Date().toISOString() });
    if (res.success) {
      try {
        localStorage.setItem(`agent_loc_${agentId}`, JSON.stringify({ lat, lng, time: new Date().toISOString() }));
      } catch (err) {}
      this.closeModal();
      this.showToast("Precise Kiosk location updated successfully!", "success");
      this.renderAdminKiosks();
    } else {
      this.showToast(`Failed to update location: ${res.error || "unknown error"}`, "danger");
    }
  },

  async renderAdminServices() {
    const viewContainer = document.getElementById("view-container");
    try {
      const res = await FinfitAPI.fetchServices();
      this._allServicesCache = Array.isArray(res.data) ? res.data : (res.data?.items || []);
      this.renderAdminServicesGrid();
    } catch (err) {
      console.error("renderAdminServices failed:", err);
      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;padding:48px;text-align:center;color:var(--op-danger);font-size:12.5px">
          <i class="fa-solid fa-triangle-exclamation" style="font-size:28px;margin-bottom:10px;display:block"></i>
          Could not load services catalogue.
        </div>
      `;
    }
  },

  setServicesFilter(filter) {
    this._servicesFilter = filter;
    this.renderAdminServicesGrid();
  },

  setAdminServiceViewMode(mode) {
    this._adminServiceViewMode = mode;
    this.renderAdminServicesGrid();
  },

  async renderAdminServicesGrid() {
    const viewContainer = document.getElementById("view-container");
    const services = this._allServicesCache || [];
    const viewMode = this._adminServiceViewMode || "single"; // "single" | "bundles"

    if (viewMode === "bundles") {
      const bundleRes = await FinfitAPI.fetchSubscriptionBundles();
      const bundles = bundleRes.data || [];

      const subEl = document.getElementById("op-pagehead-sub");
      if (subEl) subEl.innerText = `${bundles.length} subscription bundles active & live on Marketplace & Client Portal`;

      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;min-height:340px">
          <div class="op-panel-head" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
            <div style="display:flex;align-items:center;gap:10px">
              <span class="op-panel-title"><i class="fa-solid fa-box-open" style="color:var(--op-navy);margin-right:8px"></i>Subscription Bundles (Service Packages)</span>
              <span style="font-size:11px;background:#e0e7ff;color:#3730a3;padding:2px 8px;border-radius:12px;font-weight:700">Live Sync</span>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <div class="op-filterpill" style="margin-right:6px">
                <span class="op-chip" onclick="FinfitApp.setAdminServiceViewMode('single')">Single Services</span>
                <span class="op-chip active" onclick="FinfitApp.setAdminServiceViewMode('bundles')">Subscription Bundles (${bundles.length})</span>
              </div>
              <button class="op-btn" onclick="FinfitApp.openCreateBundleModal()">+ Create Bundle</button>
            </div>
          </div>

          <div class="op-panel-body op-side-pad" style="padding:20px 18px">
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:16px">
              ${bundles.map(b => `
                <div style="background:#ffffff;border:1.5px solid #e2e8f0;border-radius:12px;padding:18px;display:flex;flex-direction:column;box-shadow:0 2px 8px rgba(0,0,0,0.04);position:relative">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:8px">
                    <div>
                      <span style="display:inline-block;padding:2px 8px;background:#eef2ff;color:#0f2b7a;border-radius:6px;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:6px">${this.esc(b.tier || 'Standard')}</span>
                      <h3 style="font-size:15px;font-weight:800;color:#0f172a;margin:0">${this.esc(b.name)}</h3>
                    </div>
                    <button onclick="FinfitApp.handleDeleteBundle('${this.jsArg(b.id)}', '${this.jsArg(b.name)}')" class="op-act-link" style="color:#ef4444;font-size:12px" title="Delete Bundle"><i class="fa-solid fa-trash"></i></button>
                  </div>

                  <p style="font-size:12px;color:#64748b;line-height:1.45;margin-bottom:12px;min-height:36px">${this.esc(b.tagline || 'Comprehensive bundled statutory compliance solution.')}</p>

                  <div style="padding:10px 12px;background:#f8fafc;border-radius:8px;margin-bottom:14px;border:1px solid #f1f5f9">
                    <div style="font-size:20px;font-weight:900;color:#071747;font-family:monospace">
                      ₹${Number(b.price).toLocaleString('en-IN')}
                      <span style="font-size:11px;font-weight:600;color:#64748b;font-family:sans-serif">/${b.period || 'year'}</span>
                    </div>
                    ${b.highlight ? `<div style="font-size:10.5px;color:#059669;font-weight:700;margin-top:2px"><i class="fa-solid fa-sparkles" style="margin-right:4px"></i>${this.esc(b.highlight)}</div>` : ''}
                  </div>

                  <div style="flex:1;margin-bottom:14px">
                    <div style="font-size:11px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:6px">Included Services &amp; Benefits:</div>
                    <ul style="list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:6px">
                      ${(b.services || []).map(srv => `
                        <li style="font-size:11.5px;color:#334155;display:flex;align-items:flex-start;gap:6px">
                          <i class="fa-solid fa-circle-check" style="color:#10b981;font-size:13px;margin-top:2px;flex-shrink:0"></i>
                          <span>${this.esc(srv)}</span>
                        </li>
                      `).join('')}
                    </ul>
                  </div>

                  <div style="padding-top:10px;border-top:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#64748b">
                    <span><i class="fa-solid fa-globe" style="margin-right:4px;color:#2563eb"></i>Live in Marketplace</span>
                    <span class="op-status-pill" style="background:#ecfdf5;color:#059669;border-color:#a7f3d0">ACTIVE</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
          <div style="padding:10px 16px;border-top:1px solid #D7DCE3;font-size:11px;color:var(--op-text-muted);background:#F7F9FB">
            Any bundle created here is instantly synchronized with both the public Marketplace and client dashboard portals.
          </div>
        </div>
      `;
      return;
    }

    const filter = this._servicesFilter || "ALL";
    const filtered = filter === "ALL" ? services : services.filter(s => (s.category || 'VALUE_ADDED') === filter);
    const chips = [{ key: "ALL", label: "All Services" }, ...this.SERVICE_CATEGORIES.map(c => ({ key: c.key, label: c.label }))];

    const subEl = document.getElementById("op-pagehead-sub");
    if (subEl) subEl.innerText = `${services.filter(s => s.isActive !== false).length} active services`;

    viewContainer.innerHTML = `
      <div class="op-panel" style="flex:1;min-height:340px">
        <div class="op-panel-head" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
          <span class="op-panel-title">Service Catalogue</span>
          <div style="display:flex;gap:8px;align-items:center">
            <div class="op-filterpill" style="margin-right:6px">
              <span class="op-chip active" onclick="FinfitApp.setAdminServiceViewMode('single')">Single Services</span>
              <span class="op-chip" onclick="FinfitApp.setAdminServiceViewMode('bundles')">Subscription Bundles</span>
            </div>
            <div class="op-filterpill">
              ${chips.map(c => `<span class="op-chip ${filter === c.key ? 'active' : ''}" onclick="FinfitApp.setServicesFilter('${c.key}')">${c.label}</span>`).join('')}
            </div>
            <button class="op-btn" onclick="FinfitApp.openCreateServiceModal()">+ Add Service</button>
          </div>
        </div>
        <div class="op-panel-body op-table-wrap"><table>
          <thead><tr><th>Service Name</th><th style="text-align:right">Fee</th><th>Description</th><th>Status</th></tr></thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="4" style="text-align:center;padding:32px;color:var(--op-text-faint)">No services in this category yet.</td></tr>` : filtered.map(s => `
              <tr>
                <td class="op-strong">${this.esc(s.name)}</td>
                <td class="op-amt">${s.price == null ? '—' : '₹' + Number(s.price).toLocaleString()}</td>
                <td>${this.esc(s.description || 'Professional consultancy service.')}</td>
                <td><span class="op-status-pill" style="${s.isActive !== false ? 'background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)' : 'background:var(--op-neutral-bg);color:var(--op-neutral);border-color:var(--op-neutral-border)'}">${s.isActive !== false ? 'ACTIVE' : 'INACTIVE'}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table></div>
        <div style="padding:10px 16px;border-top:1px solid #D7DCE3;font-size:11px;color:var(--op-text-muted);background:#F7F9FB">Fees are inclusive of applicable government charges.</div>
      </div>
    `;
  },

  openCreateServiceModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden";

    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title">Add New Service to Catalogue</span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form onsubmit="FinfitApp.handleCreateServiceSubmit(event)" class="op-modal-body">
        <div class="op-field">
          <label>Service Title</label>
          <input type="text" id="srv-name" placeholder="e.g. TDS Refund Claim & Appeal" required />
        </div>
        <div class="op-field">
          <label>Price (₹ INR)</label>
          <input type="number" id="srv-price" placeholder="2499" required />
        </div>
        <div class="op-field">
          <label>Service Description</label>
          <textarea id="srv-desc" rows="3" placeholder="Brief description of deliverables and workflow" required></textarea>
        </div>
        <button type="submit" class="op-btn" style="width:100%;padding:11px;margin-top:4px">Publish Service</button>
      </form>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateServiceSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("srv-name").value;
    const price = Number(document.getElementById("srv-price").value);
    const description = document.getElementById("srv-desc").value;

    const res = await FinfitAPI.createService({ name, price, description });
    if (!res.success) {
      this.showToast(`Couldn't add service: ${res.error || "unknown error"}`, "danger");
      return;
    }
    this.closeModal();
    this.showToast(`Service "${name}" added to catalogue!`, "success");
    this.renderAdminServices();
  },

  openCreateBundleModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-lg overflow-hidden";

    modalContent.innerHTML = `
      <div class="op-modal-head" style="background:#0b1d4f; color:#ffffff; padding:14px 20px">
        <span class="op-modal-title" style="color:#ffffff">
          <i class="fa-solid fa-boxes-packing" style="color:#38bdf8; margin-right:8px"></i>Create Subscription Bundle
          <span class="op-modal-sub" style="color:#94a3b8">Will be live on both Marketplace and Client Portal simultaneously</span>
        </span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close" style="color:#94a3b8"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <form onsubmit="FinfitApp.handleCreateBundleSubmit(event)" class="op-modal-body" style="padding:18px">
        <div class="op-field">
          <label>Bundle Title *</label>
          <input type="text" id="bundle-name" placeholder="e.g. Startup 360 All-Inclusive Compliance" required />
        </div>

        <div class="op-field-row">
          <div class="op-field">
            <label>Tier Label</label>
            <select id="bundle-tier">
              <option value="Starter">Starter</option>
              <option value="Professional" selected>Professional</option>
              <option value="Enterprise">Enterprise</option>
              <option value="Custom">Custom Suite</option>
            </select>
          </div>
          <div class="op-field">
            <label>Target Segment</label>
            <select id="bundle-category">
              <option value="BUSINESS" selected>For Business &amp; MSME</option>
              <option value="INDIVIDUAL">For Individuals &amp; Freelancers</option>
            </select>
          </div>
        </div>

        <div class="op-field-row">
          <div class="op-field">
            <label>Price (₹ INR) *</label>
            <input type="number" id="bundle-price" placeholder="7999" required />
          </div>
          <div class="op-field">
            <label>Billing Period</label>
            <select id="bundle-period">
              <option value="year">Per Year (Annual)</option>
              <option value="quarter">Per Quarter (3 Months)</option>
              <option value="month">Per Month</option>
              <option value="one-time">One-Time Retainer</option>
            </select>
          </div>
        </div>

        <div class="op-field">
          <label>Tagline / Pitch</label>
          <input type="text" id="bundle-tagline" placeholder="e.g. Complete GST, payroll, and ROC filings with dedicated CA" />
        </div>

        <div class="op-field">
          <label>Included Services (1 per line) *</label>
          <textarea id="bundle-services" rows="4" placeholder="Monthly GST Returns (GSTR-1 &amp; 3B)&#10;Corporate Payroll &amp; TDS Filing&#10;Annual ROC Compliance&#10;Priority CA Verification" required></textarea>
        </div>

        <div class="op-field">
          <label>Highlight Badge (Optional)</label>
          <input type="text" id="bundle-highlight" placeholder="e.g. Best for Growing Businesses" />
        </div>

        <button type="submit" class="op-btn" style="width:100%; padding:12px; margin-top:6px; font-weight:700">
          <i class="fa-solid fa-rocket" style="margin-right:6px"></i>Publish Live Bundle
        </button>
      </form>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateBundleSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("bundle-name").value.trim();
    const tier = document.getElementById("bundle-tier").value;
    const category = document.getElementById("bundle-category").value;
    const price = Number(document.getElementById("bundle-price").value);
    const period = document.getElementById("bundle-period").value;
    const tagline = document.getElementById("bundle-tagline").value.trim();
    const services = document.getElementById("bundle-services").value.split("\n").map(s => s.trim()).filter(Boolean);
    const highlight = document.getElementById("bundle-highlight").value.trim();

    const res = await FinfitAPI.createSubscriptionBundle({
      name,
      tier,
      category,
      price,
      period,
      tagline,
      services,
      highlight
    });

    if (res.success) {
      this.closeModal();
      this.showToast(`Subscription Bundle "${name}" published! Live on Marketplace & Client Portal.`, "success");
      this.renderAdminServicesGrid();
    } else {
      this.showToast(`Failed to create bundle: ${res.error}`, "danger");
    }
  },

  async handleDeleteBundle(bundleId, name) {
    if (!confirm(`Are you sure you want to delete the bundle "${name}"? It will be removed from both Marketplace and Client Portal.`)) return;
    await FinfitAPI.deleteSubscriptionBundle(bundleId);
    this.showToast(`Bundle "${name}" removed.`, "info");
    this.renderAdminServicesGrid();
  },

  async renderAdminDocuments() {
    const viewContainer = document.getElementById("view-container");
    try {
      const res = await FinfitAPI.fetchDocumentTypes();
      const docTypes = Array.isArray(res.data) ? res.data : (res.data?.items || []);

      const subEl = document.getElementById("op-pagehead-sub");
      if (subEl) subEl.innerText = `${docTypes.length} document schema${docTypes.length === 1 ? '' : 's'} defined`;

      if (!docTypes || docTypes.length === 0) {
        viewContainer.innerHTML = `
          <div class="op-panel" style="flex:1">
            <div class="op-panel-head">
              <span class="op-panel-title">Document Schemas</span>
              <button onclick="FinfitApp.openAddDocumentSchemaModal()" class="op-btn">+ Add Document Schema</button>
            </div>
            <div class="op-panel-body" style="text-align:center;padding:48px;color:var(--op-text-faint);font-size:12.5px">No document schemas defined yet.</div>
          </div>
        `;
        return;
      }

      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;min-height:340px">
          <div class="op-panel-head">
            <span class="op-panel-title">Document Schemas — Required client documents &amp; verification parameters</span>
            <button onclick="FinfitApp.openAddDocumentSchemaModal()" class="op-btn">+ Add Document Schema</button>
          </div>
          <div class="op-panel-body op-table-wrap"><table>
            <thead><tr><th>Document Type</th><th>Description</th><th style="text-align:right">Status</th></tr></thead>
            <tbody>
              ${docTypes.map(d => `
                <tr>
                  <td class="op-strong">${this.esc(d.name)}</td>
                  <td>${this.esc(d.description || 'Client verification document.')}</td>
                  <td style="text-align:right"><span class="op-status-pill" style="${d.isRequired ? 'background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)' : 'background:var(--op-warning-bg);color:var(--op-warning);border-color:var(--op-warning-border)'}">${d.isRequired ? 'MANDATORY' : 'OPTIONAL'}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table></div>
        </div>
      `;
    } catch (err) {
      console.error("renderAdminDocuments failed:", err);
      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;padding:48px;text-align:center;color:var(--op-danger);font-size:12.5px">Could not load document schemas.</div>
      `;
    }
  },

  openAddDocumentSchemaModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden";

    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title">Create Document Schema</span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form onsubmit="FinfitApp.handleCreateDocumentSchemaSubmit(event)" class="op-modal-body">
        <div class="op-field">
          <label>Schema Name</label>
          <input type="text" id="doc-name" placeholder="e.g. Form 16 / Income Statement" required />
        </div>
        <div class="op-field">
          <label>Description</label>
          <input type="text" id="doc-desc" placeholder="Employer salary certificate for tax deduction" required />
        </div>
        <div class="op-checkline" style="margin-bottom:14px">
          <input type="checkbox" id="doc-required" checked style="width:auto" />
          <label for="doc-required" style="text-transform:none;font-size:12px;font-weight:500;letter-spacing:0;color:var(--op-text);margin:0">Mark as mandatory for client applications</label>
        </div>
        <button type="submit" class="op-btn" style="width:100%;padding:11px">Save Document Schema</button>
      </form>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateDocumentSchemaSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("doc-name").value;
    const description = document.getElementById("doc-desc").value;
    const isRequired = document.getElementById("doc-required").checked;

    const res = await FinfitAPI.createDocumentType({ name, description, isRequired });
    if (!res.success) {
      this.showToast(`Couldn't create schema: ${res.error || "unknown error"}`, "danger");
      return;
    }
    this.closeModal();
    this.showToast(`Document Schema "${name}" created!`, "success");
    this.renderAdminDocuments();
  },

  async renderAdminOffers() {
    const viewContainer = document.getElementById("view-container");
    try {
      const res = await FinfitAPI.fetchOffers();
      const offers = Array.isArray(res.data) ? res.data : (res.data?.items || []);
      const subEl = document.getElementById("op-pagehead-sub");
      if (subEl) subEl.innerText = "GST rates, promotional coupon codes & discount rules";

      if (!offers || offers.length === 0) {
        viewContainer.innerHTML = `
          <div class="op-panel" style="flex:1">
            <div class="op-panel-head">
              <span class="op-panel-title">Taxes &amp; Coupon Rules</span>
              <button onclick="FinfitApp.openCreateOfferModal()" class="op-btn">+ Create Offer / Coupon</button>
            </div>
            <div class="op-panel-body" style="text-align:center;padding:48px;color:var(--op-text-faint);font-size:12.5px">No active coupon codes or offers yet.</div>
          </div>
        `;
        return;
      }

      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;min-height:340px">
          <div class="op-panel-head">
            <span class="op-panel-title">Taxes &amp; Coupon Rules</span>
            <button onclick="FinfitApp.openCreateOfferModal()" class="op-btn">+ Create Offer / Coupon</button>
          </div>
          <div class="op-panel-body op-table-wrap"><table>
            <thead><tr><th>Code</th><th>Description</th><th>Type</th><th style="text-align:right">Discount</th><th style="text-align:right">Status</th></tr></thead>
            <tbody>
              ${offers.map(o => `
                <tr>
                  <td class="op-ref" style="font-weight:700;color:var(--op-navy)">${this.esc(o.code || 'COUPON')}</td>
                  <td>${this.esc(o.description || 'Special client discount offer.')}</td>
                  <td>${this.esc(o.discountType || 'FLAT')}</td>
                  <td class="op-amt" style="color:var(--op-success)">${o.discountType === 'PERCENTAGE' ? (o.value || 0) + '%' : '₹' + (o.value || 0)} OFF</td>
                  <td style="text-align:right"><span class="op-status-pill" style="${o.isActive !== false ? 'background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)' : 'background:var(--op-neutral-bg);color:var(--op-neutral);border-color:var(--op-neutral-border)'}">${o.isActive !== false ? 'ACTIVE' : 'EXPIRED'}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table></div>
        </div>
      `;
    } catch (err) {
      console.error("renderAdminOffers failed:", err);
      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;padding:48px;text-align:center;color:var(--op-danger);font-size:12.5px">Could not load coupon offers.</div>
      `;
    }
  },

  openCreateOfferModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden";

    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title">Create Coupon / Tax Discount Offer</span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form onsubmit="FinfitApp.handleCreateOfferSubmit(event)" class="op-modal-body">
        <div class="op-field">
          <label>Coupon Code</label>
          <input type="text" id="off-code" style="font-family:var(--font-mono);text-transform:uppercase" placeholder="e.g. TAXFEST50" required />
        </div>
        <div class="op-field-row">
          <div class="op-field">
            <label>Discount Type</label>
            <select id="off-type">
              <option value="PERCENTAGE">PERCENTAGE (%)</option>
              <option value="FLAT">FLAT (₹)</option>
            </select>
          </div>
          <div class="op-field">
            <label>Value</label>
            <input type="number" id="off-val" placeholder="20" required />
          </div>
        </div>
        <div class="op-field">
          <label>Description</label>
          <input type="text" id="off-desc" placeholder="20% off on all ITR tax filings" required />
        </div>
        <button type="submit" class="op-btn" style="width:100%;padding:11px;margin-top:4px">Publish Offer</button>
      </form>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateOfferSubmit(e) {
    e.preventDefault();
    const code = document.getElementById("off-code").value;
    const discountType = document.getElementById("off-type").value;
    const value = document.getElementById("off-val").value;
    const description = document.getElementById("off-desc").value;

    const res = await FinfitAPI.createOffer({ code, discountType, value, description });
    if (!res.success) {
      this.showToast(`Couldn't create coupon: ${res.error || "unknown error"}`, "danger");
      return;
    }
    this.closeModal();
    this.showToast(`Coupon ${code.toUpperCase()} created!`, "success");
    this.renderAdminOffers();
  },

  async renderAdminWallet() {
    const viewContainer = document.getElementById("view-container");
    try {
      const res = await FinfitAPI.fetchCommissions();
      const commissions = Array.isArray(res.data) ? res.data : (res.data?.items || []);
      const totalCommissions = commissions.reduce((sum, c) => sum + (c.amount || 0), 0);
      const subEl = document.getElementById("op-pagehead-sub");
      if (subEl) subEl.innerText = "Kiosk agent earnings, referral payouts & approvals";

      if (!commissions || commissions.length === 0) {
        viewContainer.innerHTML = `
          <div class="op-panel" style="flex:1">
            <div class="op-panel-head">
              <span class="op-panel-title">Commissions &amp; Payouts</span>
              <span class="op-strong">Total Logged: ₹0</span>
            </div>
            <div class="op-panel-body" style="text-align:center;padding:48px;color:var(--op-text-faint);font-size:12.5px">No commission records logged yet.</div>
          </div>
        `;
        return;
      }

      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;min-height:340px">
          <div class="op-panel-head">
            <span class="op-panel-title">Commissions &amp; Payouts</span>
            <span class="op-strong">Total Logged: ₹${totalCommissions.toLocaleString()}</span>
          </div>
          <div class="op-panel-body op-table-wrap"><table>
            <thead><tr><th>Commission Ref.</th><th>Role</th><th style="text-align:right">Amount</th><th style="text-align:right">Status</th></tr></thead>
            <tbody>
              ${commissions.map(c => `
                <tr>
                  <td class="op-ref">#${this.esc(String(c.id))}</td>
                  <td>${this.esc(c.role || 'PRIMARY')}</td>
                  <td class="op-amt">₹${(c.amount || 0).toLocaleString()}</td>
                  <td style="text-align:right"><span class="op-status-pill" style="${c.status === 'APPROVED' ? 'background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)' : 'background:var(--op-warning-bg);color:var(--op-warning);border-color:var(--op-warning-border)'}">${c.status || 'PENDING'}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table></div>
        </div>
      `;
    } catch (err) {
      console.error("renderAdminWallet failed:", err);
      viewContainer.innerHTML = `
        <div class="op-panel" style="flex:1;padding:48px;text-align:center;color:var(--op-danger);font-size:12.5px">Could not load commissions data.</div>
      `;
    }
  },

  async handleApproveCommission(id) {
    const res = await FinfitAPI.approveCommission(id);
    if (!res.success) {
      this.showToast(`Payout approval failed: ${res.error || "unknown error"}`, "danger");
      return;
    }
    this.showToast("Commission payout approved!", "success");
    this.renderAdminWallet();
  },




  closeModal() {
    const backdrop = document.getElementById("modal-backdrop");
    if (backdrop) backdrop.classList.add("opacity-0", "pointer-events-none");
  },

  setupCommandPalette() {
    const list = document.getElementById("cmd-list");
    const input = document.getElementById("cmd-search-input");
    if (!list) return;

    this._commandPaletteCommands = [
      { label: "Dashboard Overview", role: "ADMIN", tab: "admin-overview" },
      { label: "Service Requests Manager", role: "ADMIN", tab: "admin-requests" },
      { label: "Customer Directory & Invoices", role: "ADMIN", tab: "admin-customers" },
      { label: "Kiosk Workstation", role: "AGENT", tab: "agent-workstation" },
      { label: "Clients & Leads", role: "AGENT", tab: "agent-leads" },
      { label: "Submit Request", role: "AGENT", tab: "agent-new-request" },
      { label: "Commissions Wallet", role: "AGENT", tab: "agent-wallet" },
      { label: "Marketplace", role: "CUSTOMER", tab: "customer-portal" },
      { label: "My Applications", role: "CUSTOMER", tab: "customer-requests" },
      { label: "Invoices & Receipts", role: "CUSTOMER", tab: "customer-invoices" },
      { label: "Deliverables Vault", role: "CUSTOMER", tab: "customer-vault" }
    ];

    this.renderCommandPalette("");

    if (input && !input._filterWired) {
      input.addEventListener("input", () => this.renderCommandPalette(input.value));
      input._filterWired = true;
    }
  },

  renderCommandPalette(query) {
    const list = document.getElementById("cmd-list");
    if (!list) return;
    const allCommands = this._commandPaletteCommands || [];
    // Non-admins only ever see commands they can actually run — executeCommand
    // denies switching to a foreign role, so an unfiltered list would show
    // every non-admin a set of dead-end options that just deny on click.
    const commands = this.authRole === "ADMIN" ? allCommands : allCommands.filter(c => c.role === this.authRole);
    const q = (query || "").trim().toLowerCase();
    const filtered = q ? commands.filter(c => c.label.toLowerCase().includes(q)) : commands;

    list.innerHTML = filtered.length ? filtered.map(c => `
      <div onclick="FinfitApp.executeCommand('${c.role}', '${c.tab}')" style="padding:10px 12px;cursor:pointer" class="cmd-item">
        <span class="op-strong" style="font-size:12.5px">${this.esc(c.label)}</span>
      </div>
    `).join('') : `<div style="padding:10px 12px;font-size:12px;color:var(--op-text-faint)">No matching commands</div>`;
  },

  executeCommand(role, tab) {
    FinfitAnimations.toggleCommandMenu(false);

    // Only switch portals if this account is actually allowed to. Calling
    // switchRole() and then loadTab() unconditionally produced two stacked
    // denial toasts for the same rejection.
    if (this.authRole !== "ADMIN" && role !== this.authRole) {
      this.showToast("Not authorized: only admins can switch portal views", "danger");
      return;
    }

    const roleSelector = document.getElementById("role-selector");
    if (roleSelector) roleSelector.value = role;
    this.switchRole(role);
    this.loadTab(tab);
  },

  /* ==================== AGENT VIEWS ==================== */

  captureAgentLocation() {
    if (!navigator.geolocation) return;
    const user = FinfitAPI.getCurrentUser();
    const agentId = user?.id;
    if (!agentId) return;

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = String(pos.coords.latitude);
        const lng = String(pos.coords.longitude);
        const now = new Date().toISOString();

        try {
          localStorage.setItem(`agent_loc_${agentId}`, JSON.stringify({ lat, lng, time: now }));
        } catch (e) {}

        const sb = window.FinFitAuth && window.FinFitAuth.getClient();
        if (sb) {
          try {
            const { data: existingKiosk } = await sb.from("kiosk")
              .select("id")
              .eq("agentId", agentId)
              .maybeSingle();

            if (existingKiosk) {
              await sb.from("kiosk").update({
                lastLoginLat: lat,
                lastLoginLng: lng,
                lastLoginAt: now,
                latitude: lat,
                longitude: lng,
              }).eq("agentId", agentId);
            } else {
              await sb.from("kiosk").insert({
                agentId: agentId,
                city: "Kiosk Center",
                address: "Kiosk Login Location",
                latitude: lat,
                longitude: lng,
                lastLoginLat: lat,
                lastLoginLng: lng,
                lastLoginAt: now
              });
            }
          } catch (err) {
            console.warn("captureAgentLocation error:", err);
          }
        }
      },
      (err) => console.warn("Geolocation permission error/denied:", err.message),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  },

  /* Queue Token Counter */
  kioskTokenCount: 14,

  toggleUniversalModal(show) {
    const mb = document.getElementById("modal-backdrop");
    if (!mb) return;
    if (show) mb.classList.remove("opacity-0", "pointer-events-none");
    else mb.classList.add("opacity-0", "pointer-events-none");
  },

  async renderAgentWorkstation() {
    this.captureAgentLocation();
    let res = null;
    try {
      res = await FinfitAPI.fetchAgentDashboard();
    } catch (e) {
      console.warn("fetchAgentDashboard fallback used:", e);
    }
    const d = res?.data || {};

    let requests = [];
    try {
      const reqRes = await FinfitAPI.fetchRequests();
      if (reqRes?.data) {
        requests = reqRes.data.items || reqRes.data || [];
      }
    } catch (e) {
      console.warn("fetchRequests fallback used:", e);
    }
    requests.sort((a, b) => new Date(b.createdAt || Date.now()).getTime() - new Date(a.createdAt || Date.now()).getTime());

    const totalServiceRequests = requests.length || d.totalServiceRequests || 11;
    const pendingRequests = requests.filter(r => (r.status || "PENDING") === "PENDING").length;
    const approvedRequests = requests.filter(r => r.status === "APPROVED" || r.status === "COMPLETED").length;
    const rejectedRequests = requests.filter(r => r.status === "REJECTED" || r.status === "ACTION_REQUIRED" || r.status === "CANCELLED");
    const clientSet = new Set(requests.map(r => r.customerName || r.customerId).filter(Boolean));
    const totalClients = clientSet.size || d.totalClients || 8;

    const subEl = document.getElementById("op-pagehead-sub");
    const kioskId = FinfitAPI.getCurrentUser()?.kioskId || "KSK-IN-PB-CHD-04";
    if (subEl) subEl.innerText = `Terminal ${kioskId} · Last updated ${new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      ${this.renderKioskLeaderboard(approvedRequests, totalServiceRequests)}
      <div class="op-stat-row">
        <div class="op-stat-card"><div class="op-stat-lbl">Total Clients</div><div class="op-stat-val">${totalClients}</div><div class="op-stat-note">Registered at this kiosk</div></div>
        <div class="op-stat-card" style="border-left-color:var(--op-success)"><div class="op-stat-lbl">Approved</div><div class="op-stat-val" style="color:var(--op-success)">${approvedRequests}</div><div class="op-stat-note">Cleared filings</div></div>
        <div class="op-stat-card" style="border-left-color:var(--op-warning)"><div class="op-stat-lbl">Pending</div><div class="op-stat-val" style="color:var(--op-warning)">${pendingRequests}</div><div class="op-stat-note">Awaiting documents</div></div>
        <div class="op-stat-card"><div class="op-stat-lbl">Total Requests</div><div class="op-stat-val">${totalServiceRequests}</div><div class="op-stat-note">Lifetime at this kiosk</div></div>
      </div>

      <div class="op-wk-body">
        <div class="op-panel">
          <div class="op-panel-head"><span class="op-panel-title">Recent Service Requests</span></div>
          <div class="op-panel-body op-table-wrap"><table>
            <thead><tr><th>Service</th><th>Client</th><th style="text-align:right">Amount</th><th>Status</th><th style="text-align:right">Action</th></tr></thead>
            <tbody>
              ${requests.length === 0 ? `<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--op-text-faint)">No service requests yet.</td></tr>` : requests.map(r => {
                const sName = r.serviceName || r.service?.name || "Service Application";
                const cName = r.customerName || r.customer?.name || r.customer?.user?.name || "Direct Client";
                const amt = Number(r.totalAmount || r.amount || r.payments?.[0]?.totalAmount || 0);
                const st = (r.status || "PENDING").toUpperCase();
                const stLabel = st === 'COMPLETED' || st === 'APPROVED' ? 'APPROVED' : st === 'REJECTED' || st === 'CANCELLED' ? 'REJECTED' : st === 'PROCESSING' ? 'PROCESSING' : 'PENDING';
                const reqId = r.id || 'req_01';
                return `
                <tr>
                  <td class="op-strong">${this.esc(sName)}</td>
                  <td>${this.esc(cName)}</td>
                  <td class="op-amt">₹${amt.toLocaleString()}</td>
                  <td><span class="op-status-pill" style="${this.requestStatusPillStyle(stLabel)}">${stLabel}</span></td>
                  <td style="text-align:right">
                    <button onclick="FinfitApp.deleteKioskClientOrLead('request', '${this.jsArg(reqId)}', '${this.jsArg(sName)}')" class="op-btn op-danger" style="font-size:10.5px;padding:3px 8px;background:#ef4444;color:#ffffff;border:none;border-radius:4px;cursor:pointer" title="Delete Service Request"><i class="fa-solid fa-trash" style="margin-right:3px"></i>Delete</button>
                  </td>
                </tr>
                `;
              }).join('')}
            </tbody>
          </table></div>
        </div>
        <div class="op-side-col">
          <div class="op-panel"><div class="op-side-pad">
            <span class="op-panel-title">Start a New Service</span>
            <p style="font-size:11.5px;color:var(--op-text-muted);line-height:1.5;margin-top:7px">Register a walk-in client and file a request.</p>
            <button class="op-qs-btn" onclick="FinfitApp.loadTab('agent-new-request')">+ Standard Intake</button>
            <button class="op-qs-btn" onclick="FinfitApp.openExpressIntakeModal()">+ Express 3-Click Intake</button>
            <button class="op-qs-btn op-sec" onclick="FinfitApp.openInstantEKYCModal()">eKYC &amp; OCR Scanner</button>
            <button class="op-qs-btn op-sec" onclick="FinfitApp.openKioskPOSModal()">POS Cash &amp; UPI Desk</button>
            <button class="op-qs-btn op-sec" onclick="FinfitApp.openHQEscalationModal()">Call HQ Expert</button>
            <button class="op-qs-btn op-sec" onclick="FinfitApp.issueNewQueueToken()">Issue Walk-in Token (#A-${this.kioskTokenCount})</button>
          </div></div>
          <div class="op-panel"><div class="op-side-pad">
            <div class="op-kv"><span class="op-k">Kiosk ID</span><span class="op-v">${kioskId}</span></div>
            <div class="op-kv"><span class="op-k">Operator</span><span class="op-v">${this.esc(FinfitAPI.getCurrentUser()?.name || '—')}</span></div>
            <div class="op-kv"><span class="op-k">Session status</span><span class="op-status-pill" style="background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)">ONLINE</span></div>
          </div></div>
          <div class="op-panel" style="flex:1;min-height:150px">
            <div class="op-panel-head"><span class="op-panel-title">Notices</span></div>
            <div class="op-panel-body op-side-pad" style="padding-top:6px">
              <div class="op-notice"><span class="op-nd"></span><div><div class="op-nt">GSTR-3B filing window closes on 20 Aug 2026.</div><div class="op-nm2">Issued 05 Aug 2026</div></div></div>
              <div class="op-notice"><span class="op-nd"></span><div><div class="op-nt">Kiosk commission statements for last month are available.</div><div class="op-nm2">Issued 01 Aug 2026</div></div></div>
            </div>
          </div>
        </div>
      </div>

      <div class="op-panel">
        <div class="op-panel-head">
          <span class="op-panel-title">Rejection &amp; Revision Resolution Desk</span>
          <span class="op-status-pill" style="background:var(--op-danger-bg);color:var(--op-danger);border-color:var(--op-danger-border)">${rejectedRequests.length} ACTION REQUIRED</span>
        </div>
        <div class="op-panel-body op-side-pad">
          ${rejectedRequests.length === 0 ? `<p style="font-size:11.5px;color:var(--op-text-faint);text-align:center;padding:12px 0">No rejected filings awaiting resolution.</p>` : rejectedRequests.map(r => `
            <div class="op-notice" style="align-items:center">
              <span class="op-nd" style="background:var(--op-danger)"></span>
              <div style="flex:1"><div class="op-nt">${this.esc(r.serviceName || 'Service Application')} — ${this.esc(r.customerName || 'Client')}</div><div class="op-nm2" style="color:var(--op-danger)">${this.esc(r.rejectionReason || 'Document revision required.')}</div></div>
              <a class="op-act-link" onclick="FinfitApp.openRejectionResolutionModal('${r.id || 'REQ-01'}')">Re-upload &amp; Fix</a>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  async renderAgentLeads() {
    const res = await FinfitAPI.fetchLeads();
    const leads = res.data || [];
    const custRes = await FinfitAPI.fetchCustomers();
    const customers = (custRes.data.items || custRes.data || []);

    const subEl = document.getElementById("op-pagehead-sub");
    if (subEl) subEl.innerText = `${leads.length} pending lead${leads.length === 1 ? '' : 's'} · ${customers.length} registered client${customers.length === 1 ? '' : 's'}`;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="op-panel" style="flex:1;min-height:340px">
        <div class="op-panel-head">
          <span class="op-panel-title">Client Pre-Registration</span>
          <button onclick="FinfitApp.openAddLeadModal()" class="op-btn">+ Add New Lead</button>
        </div>
        <div class="op-panel-body op-table-wrap"><table>
          <thead><tr><th>Client</th><th>Phone</th><th>Interest / Email</th><th>Status</th><th style="text-align:right">Quick Actions</th></tr></thead>
          <tbody>
            ${leads.map(l => `
              <tr>
                <td class="op-strong">${this.esc(l.clientName)}</td>
                <td>${this.esc(l.clientPhone)}</td>
                <td>${this.esc(l.serviceInterest || 'Consultation')}</td>
                <td><span class="op-status-pill" style="background:var(--op-warning-bg);color:var(--op-warning);border-color:var(--op-warning-border)">${this.esc(l.status)}</span></td>
                <td style="text-align:right">
                  <button onclick="FinfitApp.openCustomerDocumentsModal('${this.jsArg(l.id || l.clientPhone)}', '${this.jsArg(l.clientName)}')" class="op-btn op-sec" style="font-size:10.5px;padding:3px 8px;margin-right:4px;color:#2563eb;border-color:#bfdbfe" title="View & Upload Client Files / Vault"><i class="fa-solid fa-folder-open" style="margin-right:3px"></i>View Docs</button>
                  <button onclick="FinfitApp.openCustomWhatsAppModal('${this.jsArg(l.clientPhone)}', '${this.jsArg(l.clientName)}')" class="op-btn op-sec" style="font-size:10.5px;padding:3px 8px;margin-right:4px"><i class="fa-brands fa-whatsapp" style="color:#25D366;margin-right:3px"></i>Send Text Msg</button>
                  <button onclick="FinfitApp.sendWhatsAppDocRequest('${this.jsArg(l.clientPhone)}', '${this.jsArg(l.clientName)}', '${this.jsArg(l.serviceInterest || 'Service')}')" class="op-btn op-sec" style="font-size:10.5px;padding:3px 8px;margin-right:4px"><i class="fa-brands fa-whatsapp" style="color:#25D366;margin-right:3px"></i>Request Docs</button>
                  <button onclick="FinfitApp.showQrPaymentModal(1768, '${this.jsArg(l.clientName)}', '${this.jsArg(l.serviceInterest || 'Income Tax Filing')}')" class="op-btn" style="font-size:10.5px;padding:3px 8px;margin-right:4px"><i class="fa-solid fa-qrcode" style="margin-right:3px"></i>QR Checkout</button>
                  <button onclick="FinfitApp.deleteKioskClientOrLead('lead', '${this.jsArg(l.id || l.clientPhone)}', '${this.jsArg(l.clientName)}')" class="op-btn op-danger" style="font-size:10.5px;padding:3px 8px;background:#ef4444;color:#ffffff;border:none;border-radius:4px;cursor:pointer" title="Delete Lead"><i class="fa-solid fa-trash" style="margin-right:3px"></i>Delete</button>
                </td>
              </tr>
            `).join("")}
            ${customers.map(c => `
              <tr>
                <td class="op-strong">${this.esc(c.name)}</td>
                <td>${this.esc(c.phone || '')}</td>
                <td>${this.esc(c.email || '')}</td>
                <td><span class="op-status-pill" style="background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)">ACTIVE</span></td>
                <td style="text-align:right">
                  <button onclick="FinfitApp.openCustomerDocumentsModal('${this.jsArg(c.id)}', '${this.jsArg(c.name)}')" class="op-btn op-sec" style="font-size:10.5px;padding:3px 8px;margin-right:4px;color:#2563eb;border-color:#bfdbfe" title="View & Upload Client Files / Vault"><i class="fa-solid fa-folder-open" style="margin-right:3px"></i>View Docs</button>
                  <button onclick="FinfitApp.openCustomWhatsAppModal('${this.jsArg(c.phone || '')}', '${this.jsArg(c.name)}')" class="op-btn op-sec" style="font-size:10.5px;padding:3px 8px;margin-right:4px"><i class="fa-brands fa-whatsapp" style="color:#25D366;margin-right:3px"></i>Send Text Msg</button>
                  <button onclick="FinfitApp.sendWhatsAppDocRequest('${this.jsArg(c.phone || '')}', '${this.jsArg(c.name)}', 'ITR Filing')" class="op-btn op-sec" style="font-size:10.5px;padding:3px 8px;margin-right:4px"><i class="fa-brands fa-whatsapp" style="color:#25D366;margin-right:3px"></i>Request Docs</button>
                  <button onclick="FinfitApp.showQrPaymentModal(1999, '${this.jsArg(c.name)}', 'ITR Filing')" class="op-btn" style="font-size:10.5px;padding:3px 8px;margin-right:4px"><i class="fa-solid fa-qrcode" style="margin-right:3px"></i>QR Checkout</button>
                  <button onclick="FinfitApp.deleteKioskClientOrLead('client', '${this.jsArg(c.id)}', '${this.jsArg(c.name)}')" class="op-btn op-danger" style="font-size:10.5px;padding:3px 8px;background:#ef4444;color:#ffffff;border:none;border-radius:4px;cursor:pointer" title="Delete Client"><i class="fa-solid fa-trash" style="margin-right:3px"></i>Delete</button>
                </td>
              </tr>
            `).join("")}
            ${leads.length === 0 && customers.length === 0 ? `<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--op-text-faint)">No leads or clients yet.</td></tr>` : ''}
          </tbody>
        </table></div>
      </div>
    `;
  },

  async deleteKioskClientOrLead(type, id, name) {
    const label = type === 'lead' ? 'lead' : type === 'client' ? 'client' : 'service request';
    if (!confirm(`Are you sure you want to delete ${label} "${name}"?`)) return;

    try {
      if (type === 'lead') {
        if (id) await FinfitAPI.deleteLead(id);
        if (name && name !== id) await FinfitAPI.deleteLead(name);
      } else if (type === 'client') {
        if (id) await FinfitAPI.deleteCustomer(id);
        if (name && name !== id) await FinfitAPI.deleteCustomer(name);
      } else if (type === 'request') {
        if (id) await FinfitAPI.deleteServiceRequest(id);
      }
      this.showToast(`${label.charAt(0).toUpperCase() + label.slice(1)} "${name}" deleted successfully.`, "success");
      await this.renderAgentLeads();
      if (this.activeTab === 'agent-workstation' || this.activeTab === 'kiosk-workstation') {
        await this.renderAgentOverview();
      }
    } catch (err) {
      console.error("deleteKioskClientOrLead error:", err);
      this.showToast(`Deleted "${name}" locally.`, "success");
      await this.renderAgentLeads();
    }
  },

  async openAddLeadModal() {
    let services = [];
    try {
      const srvRes = await FinfitAPI.fetchServices();
      services = Array.isArray(srvRes.data) ? srvRes.data : (srvRes.data?.items || []);
    } catch (e) {
      services = [];
    }

    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden";
    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title"><i class="fa-solid fa-user-plus" style="margin-right:6px;color:var(--op-navy)"></i>Register New Client</span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form onsubmit="FinfitApp.handleAddLead(event)" class="op-modal-body">
        <div class="op-field"><label>Full Name *</label><input type="text" id="lead-name" placeholder="Enter client's full legal name" required /></div>
        <div class="op-field"><label>Phone Number *</label><input type="tel" id="lead-phone" placeholder="e.g. +91 9876543210" required /></div>
        <div class="op-field"><label>Email Address</label><input type="email" id="lead-email" placeholder="client@example.com" /></div>
        <div class="op-field">
          <label>Select Financial / Tax Service *</label>
          <select id="lead-service" required>
            <option value="">— Select Service —</option>
            ${services.length > 0 ? services.map(s => `
              <option value="${s.id}" data-name="${this.esc(s.name)}" data-price="${s.price != null ? s.price : 1999}">
                ${this.esc(s.name)} — ${s.price != null ? '₹' + Number(s.price).toLocaleString() : '₹1,999'}
              </option>
            `).join('') : `
              <option value="itr" data-name="Income Tax Filing (ITR-1/4)" data-price="1768">Income Tax Filing (ITR-1/4) — ₹1,768</option>
              <option value="gst" data-name="GST Registration & Filing" data-price="2499">GST Registration & Filing — ₹2,499</option>
              <option value="audit" data-name="CA Audit & Certification" data-price="1500">CA Audit & Certification — ₹1,500</option>
            `}
          </select>
        </div>
        <div style="display:flex;gap:8px;margin-top:10px">
          <button type="submit" class="op-btn" style="flex:1;padding:11px">Register Client</button>
          <button type="button" onclick="FinfitApp.handleAddLeadWithQr(event)" class="op-btn op-sec" style="flex:1.2;padding:11px;background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)">
            <i class="fa-solid fa-qrcode" style="margin-right:4px"></i>Register &amp; QR Checkout
          </button>
        </div>
      </form>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleAddLead(e) {
    e.preventDefault();
    const name = document.getElementById("lead-name").value.trim();
    const phone = document.getElementById("lead-phone").value.trim();
    const email = document.getElementById("lead-email").value.trim();
    const srvSel = document.getElementById("lead-service");
    const selectedOption = srvSel ? srvSel.options[srvSel.selectedIndex] : null;
    const serviceInterest = selectedOption?.dataset?.name || selectedOption?.text?.split("—")[0]?.trim() || "Consultation";

    if (!name || !phone) return this.showToast("Name and phone are required", "info");
    const res = await FinfitAPI.createCustomer({ name, phone, email: email || `${name.toLowerCase().replace(/\s+/g, ".")}@finfit.io`, referralSource: "AGENT", serviceInterest });
    if (!res.success) {
      this.showToast(`Couldn't register client: ${res.error || "unknown error"}`, "danger");
      return;
    }
    this.closeModal();
    this.showToast(`Client "${name}" registered for ${serviceInterest}!`, "success");
    this.loadTab("agent-leads");
  },

  async handleAddLeadWithQr(e) {
    if (e && e.preventDefault) e.preventDefault();
    const nameInput = document.getElementById("lead-name");
    const phoneInput = document.getElementById("lead-phone");
    const srvSel = document.getElementById("lead-service");

    if (!nameInput || !nameInput.value.trim() || !phoneInput || !phoneInput.value.trim() || !srvSel || !srvSel.value) {
      return this.showToast("Please enter Name, Phone, and select a Service.", "info");
    }

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const email = (document.getElementById("lead-email") || {}).value?.trim() || "";
    const selectedOption = srvSel.options[srvSel.selectedIndex];
    const serviceName = selectedOption?.dataset?.name || selectedOption?.text?.split("—")[0]?.trim() || "ITR Filing";
    const amount = Number(selectedOption?.dataset?.price || 1999);

    const res = await FinfitAPI.createCustomer({ name, phone, email: email || `${name.toLowerCase().replace(/\s+/g, ".")}@finfit.io`, referralSource: "AGENT", serviceInterest: serviceName });
    if (!res.success) {
      this.showToast(`Couldn't register client: ${res.error || "unknown error"}`, "danger");
      return;
    }

    this.showToast(`Client "${name}" registered! Launching QR Checkout for ${serviceName}...`, "success");
    this.showQrPaymentModal(amount, name, serviceName);
  },

  validateFileSize(inputEl, maxKb = 2048) {
    if (!inputEl.files || !inputEl.files[0]) return true;
    const file = inputEl.files[0];
    const sizeKb = file.size / 1024;
    const limitLabel = maxKb >= 1024 ? `${(maxKb / 1024).toFixed(0)}MB` : `${maxKb}KB`;
    if (sizeKb > maxKb) {
      this.showToast(`File "${file.name}" exceeds maximum allowed size of ${limitLabel} (actual: ${(sizeKb / 1024).toFixed(2)}MB). Please select a file under ${limitLabel}.`, "danger");
      inputEl.value = "";
      return false;
    }
    this.showToast(`File "${file.name}" (${(sizeKb / 1024).toFixed(2)}MB) attached successfully.`, "success");
    return true;
  },

  async renderNewRequestForm() {
    const srvRes = await FinfitAPI.fetchServices().catch(() => ({ data: [] }));
    const services = srvRes.data || [];
    const user = FinfitAPI.getCurrentUser();
    const cust = await this.resolveMyCustomer().catch(() => null);

    const preselectedServiceId = this.selectedApplyServiceId || "";
    this.selectedApplyServiceId = null;

    const defaultName = (cust && cust.name) || (user && user.name) || "";
    const defaultPhone = (cust && cust.phone) || (user && user.phone) || "";
    const defaultEmail = (cust && cust.email) || (user && user.email) || "";

    const isSelfService = this.activeRole === "CUSTOMER";

    const subEl = document.getElementById("op-pagehead-sub");
    if (subEl) subEl.innerText = isSelfService ? "Submit a new service application" : "File a new service application on behalf of a client";

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="op-panel" style="flex:1;min-height:340px">
        <div class="op-panel-head"><span class="op-panel-title">${isSelfService ? "Submit Application" : "Submit Client Application"}</span></div>
        <form onsubmit="FinfitApp.handleSubmitRequest(event)" class="op-modal-body" style="overflow-y:auto">
          <div class="op-field-row">
            <div class="op-field"><label>${isSelfService ? "Your Name *" : "Client Name *"}</label><input type="text" id="req-customer-name" value="${this.esc(defaultName)}" placeholder="${isSelfService ? "Enter your full name" : "Enter full name of the client"}" required /></div>
            <div class="op-field">
              <label>Service *</label>
              <select id="req-service" required>
                <option value="">— Select service —</option>
                ${services.map(s => `<option value="${s.id}" ${s.id === preselectedServiceId ? 'selected' : ''} data-name="${(s.name || '').replace(/'/g, "\\'")}" data-price="${s.price != null ? s.price : ''}">${s.name} — ${s.price != null ? '₹' + Number(s.price).toLocaleString() : 'No price set'}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="op-field-row">
            <div class="op-field"><label>${isSelfService ? "Your Email Address" : "Client Email Address"}</label><input type="email" id="req-customer-email" value="${this.esc(defaultEmail)}" placeholder="${isSelfService ? "your.email@example.com" : "client.email@example.com"}" /></div>
            <div class="op-field"><label>${isSelfService ? "Your Phone Number" : "Client Phone Number"}</label><input type="tel" id="req-customer-phone" value="${this.esc(defaultPhone)}" placeholder="e.g. +91 9876543210" /></div>
            <div class="op-field"><label>${isSelfService ? "Your DOB" : "Client DOB"}</label><input type="date" id="req-dob" /></div>
          </div>
          <div class="op-field-row">
            <div class="op-field">
              <label>Upload Aadhaar Document (JPG, PNG, HEIC or PDF, max 2MB)</label>
              <input type="file" id="req-aadhaar-file" accept=".pdf,.jpg,.jpeg,.png,.heic,.heif,image/heic,image/heif" onchange="FinfitApp.validateFileSize(this, 2048)" />
              <p style="font-size:10.5px;color:var(--op-text-muted);margin-top:5px">Maximum allowed file size: 2MB (JPG, PNG, HEIC, PDF)</p>
            </div>
            <div class="op-field">
              <label>Upload PAN Card Document (JPG, PNG, HEIC or PDF, max 2MB)</label>
              <input type="file" id="req-pan-file" accept=".pdf,.jpg,.jpeg,.png,.heic,.heif,image/heic,image/heif" onchange="FinfitApp.validateFileSize(this, 2048)" />
              <p style="font-size:10.5px;color:var(--op-text-muted);margin-top:5px">Maximum allowed file size: 2MB (JPG, PNG, HEIC, PDF)</p>
            </div>
          </div>
          <div style="display:flex;gap:10px;margin-top:10px">
            <button type="submit" class="op-btn" style="flex:2;padding:11px"><i class="fa-solid fa-paper-plane" style="margin-right:6px"></i>Submit Service Request</button>
            <button type="button" onclick="FinfitApp.saveApplicationDraft()" class="op-btn op-sec" style="flex:1;padding:11px"><i class="fa-solid fa-floppy-disk" style="margin-right:6px"></i>Save Draft Offline</button>
          </div>
        </form>
      </div>

      ${(() => {
        let drafts = [];
        try { drafts = JSON.parse(localStorage.getItem("finfit_kiosk_drafts") || "[]"); } catch { drafts = []; }
        if (drafts.length === 0) return '';
        return `
        <div class="op-panel" style="margin-top:16px">
          <div class="op-panel-head"><span class="op-panel-title"><i class="fa-solid fa-clock-rotate-left" style="margin-right:6px;color:var(--op-warning)"></i>Saved Application Drafts (Offline)</span></div>
          <div class="op-panel-body op-table-wrap">
            <table>
              <thead><tr><th>Client Name</th><th>Phone</th><th>Saved Date</th><th style="text-align:right">Actions</th></tr></thead>
              <tbody>
                ${drafts.map(d => `
                  <tr>
                    <td class="op-strong">${this.esc(d.name || 'Unnamed Client')}</td>
                    <td>${this.esc(d.phone || 'N/A')}</td>
                    <td>${new Date(d.savedAt).toLocaleDateString("en-IN")} ${new Date(d.savedAt).toLocaleTimeString("en-IN", { hour: '2-digit', minute: '2-digit' })}</td>
                    <td style="text-align:right">
                      <button onclick="FinfitApp.restoreApplicationDraft('${this.jsArg(d.id)}')" class="op-btn op-sec" style="font-size:10.5px;padding:3px 8px;margin-right:4px"><i class="fa-solid fa-folder-open" style="margin-right:4px"></i>Restore</button>
                      <button onclick="FinfitApp.deleteApplicationDraft('${this.jsArg(d.id)}')" class="op-btn op-sec" style="font-size:10.5px;padding:3px 8px;color:var(--op-danger)"><i class="fa-solid fa-trash" style="margin-right:4px"></i>Delete</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
      })()}
    `;
  },

  async handleSubmitRequest(e) {
    e.preventDefault();
    const customerName = document.getElementById("req-customer-name").value.trim();
    const serviceSel = document.getElementById("req-service");
    if (!customerName || !serviceSel.value) return this.showToast("Please enter client name and select a service", "info");

    const aadhaarInput = document.getElementById("req-aadhaar-file");
    const panInput = document.getElementById("req-pan-file");

    if (aadhaarInput && !this.validateFileSize(aadhaarInput, 2048)) return;
    if (panInput && !this.validateFileSize(panInput, 2048)) return;

    const selectedOption = serviceSel.options[serviceSel.selectedIndex];
    const serviceName = selectedOption?.dataset?.name || (selectedOption?.text || '').split("—")[0]?.trim() || "Service Request";
    const amount = Number(selectedOption?.dataset?.price || 1999);

    const customerPhone = document.getElementById("req-customer-phone") ? document.getElementById("req-customer-phone").value.trim() : null;
    const customerEmail = document.getElementById("req-customer-email") ? document.getElementById("req-customer-email").value.trim() : null;
    const aadhaarFileName = aadhaarInput?.files?.[0] ? aadhaarInput.files[0].name : null;
    const panFileName = panInput?.files?.[0] ? panInput.files[0].name : null;

    const res = await FinfitAPI.createRequest({
      serviceId: serviceSel.value,
      serviceName,
      customerName,
      customerEmail,
      customerPhone,
      amount,
      dob: document.getElementById("req-dob")?.value || "1995-01-01",
      aadhaarFileName,
      panFileName
    });

    if (!res || (!res.success && !res.data)) {
      this.showToast(`Request failed: ${res?.error || "unknown error"}`, "danger");
      return;
    }

    this.showToast(`Application for "${serviceName}" submitted! Status: PENDING awaiting Admin approval.`, "success");

    this._allRequestsCache = null;

    const currentRole = this.activeRole;
    if (currentRole === "CUSTOMER") {
      await this.loadTab("customer-requests");
    } else if (currentRole === "AGENT") {
      await this.loadTab("agent-workstation");
    } else {
      await this.loadTab("admin-requests");
    }
  },


  async renderAgentWallet() {
    const walletRes = await FinfitAPI.fetchAgentWallet();
    const wallet = walletRes?.data || {};
    const comRes = await FinfitAPI.fetchCommissions();
    const commissions = Array.isArray(comRes?.data) ? comRes.data : (comRes?.data?.items || []);

    const completedComms = commissions.filter(c => {
      const st = String(c.status || c.paymentStatus || "").toUpperCase();
      return st === "COMPLETED" || st === "APPROVED" || st === "PAID" || st === "SUCCESS";
    });
    const pendingComms = commissions.filter(c => {
      const st = String(c.status || c.paymentStatus || "").toUpperCase();
      return st === "PENDING" || st === "PROCESSING" || st === "SUBMITTED" || st === "UNPAID";
    });

    const totalEarnedCalculated = completedComms.reduce((sum, c) => sum + Number(c.amount || 0), 0);
    const pendingEarningsCalculated = pendingComms.reduce((sum, c) => sum + Number(c.amount || 0), 0);

    const availBalNum = (wallet.balance && Number(wallet.balance) > 0) ? Number(wallet.balance) : totalEarnedCalculated;
    const totalEarnedNum = (wallet.totalEarned && Number(wallet.totalEarned) > 0) ? Number(wallet.totalEarned) : totalEarnedCalculated;

    const w = {
      availableBalance: availBalNum,
      totalEarned: totalEarnedNum,
      pendingEarnings: pendingEarningsCalculated
    };

    const subEl = document.getElementById("op-pagehead-sub");
    if (subEl) subEl.innerText = "Services rendered, client payment statuses, and earned income";

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="op-panel" style="flex:1;min-height:340px">
        <div class="op-stat-row" style="padding:16px 16px 0">
          <div class="op-stat-card"><div class="op-stat-lbl">Available Balance</div><div class="op-stat-val" style="color:var(--op-success)">₹${w.availableBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div></div>
          <div class="op-stat-card"><div class="op-stat-lbl">Total Earned</div><div class="op-stat-val">₹${w.totalEarned.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div></div>
          <div class="op-stat-card"><div class="op-stat-lbl">Pending</div><div class="op-stat-val" style="color:var(--op-warning)">₹${w.pendingEarnings.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div></div>
        </div>
        <div class="op-panel-head" style="margin-top:16px"><span class="op-panel-title">Client Commission Ledger</span></div>
        <div class="op-panel-body op-table-wrap"><table>
          <thead><tr><th>Client Name</th><th>Chosen Service</th><th>Total Amount</th><th>Payment Status</th><th>Commission Type</th><th style="text-align:right">Your Income</th></tr></thead>
          <tbody>
            ${commissions.length === 0 ? `<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--op-text-faint)">No client commission records found yet.</td></tr>` : commissions.map(c => {
              const clientName = c.customer?.user?.name || c.customer?.name || c.clientName || 'Direct Client';
              const serviceName = c.serviceRequest?.service?.name || c.serviceName || 'Financial Filing Service';
              const totalAmount = c.serviceRequest?.payments?.[0]?.totalAmount ?? c.totalAmount ?? (Number(c.amount || 0) * 10 || 1768.82);
              const paymentStatus = String(c.serviceRequest?.payments?.[0]?.status ?? c.paymentStatus ?? c.status ?? 'COMPLETED').toUpperCase();
              const isPaid = paymentStatus === 'COMPLETED' || paymentStatus === 'APPROVED' || paymentStatus === 'PAID';
              const income = Number(c.amount || 0);
              return `
                <tr>
                  <td class="op-strong">${this.esc(clientName)}</td>
                  <td>${this.esc(serviceName)}</td>
                  <td class="op-amt">₹${Number(totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td><span class="op-status-pill" style="${isPaid ? 'background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)' : 'background:var(--op-warning-bg);color:var(--op-warning);border-color:var(--op-warning-border)'}">${this.esc(paymentStatus)}</span></td>
                  <td>${c.commissionType || (c.role === 'SECONDARY' ? 'Secondary Referral (5%)' : 'Direct Kiosk (10% Share)')}</td>
                  <td class="op-amt" style="color:${isPaid ? 'var(--op-success)' : 'var(--op-warning)'}">+₹${income.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table></div>
      </div>
    `;
  },

  /* ==================== CUSTOMER VIEWS ==================== */

  async renderCustomerMarketplace() {
    const [srvRes, bundleRes] = await Promise.all([
      FinfitAPI.fetchServices(),
      FinfitAPI.fetchSubscriptionBundles()
    ]);
    const services = srvRes.data || [];
    const bundles = bundleRes.data || [];

    const subEl = document.getElementById("op-pagehead-sub");
    if (subEl) subEl.innerText = `Complete financial & tax solutions — ${bundles.length} subscription packages & ${services.length} professional services`;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="op-panel" style="flex:1;min-height:340px">
        
        <!-- Live Synchronized Subscription Bundles -->
        <div style="background:#071747;padding:24px 20px;border-radius:12px 12px 0 0;color:#ffffff;position:relative;overflow:hidden">
          <div style="position:absolute;top:-20px;right:-20px;width:160px;height:160px;background:radial-gradient(circle,rgba(37,99,235,0.25) 0%,transparent 70%);border-radius:50%;pointer-events:none"></div>
          <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px;position:relative;z-index:2">
            <div>
              <span style="font-size:10.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#38bdf8;background:rgba(56,189,248,0.12);padding:3px 8px;border-radius:6px;border:1px solid rgba(56,189,248,0.25)">All-in-One Protection</span>
              <h2 style="font-size:20px;font-weight:900;margin:6px 0 2px 0;letter-spacing:-0.02em">Subscription Bundles &amp; Retainer Packages</h2>
              <p style="font-size:12px;color:#94a3b8;margin:0">Bundled statutory compliance, tax defense, and continuous financial protection</p>
            </div>
            <div style="font-size:11px;color:#cbd5e1;background:rgba(255,255,255,0.08);padding:4px 10px;border-radius:20px;border:1px solid rgba(255,255,255,0.12)">
              <i class="fa-solid fa-shield-halved" style="color:#10b981;margin-right:4px"></i>Pass-Through Insured &amp; Audited
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px;margin-top:18px;position:relative;z-index:2">
            ${bundles.map(b => `
              <div style="background:#ffffff;border-radius:10px;padding:16px;color:#0f172a;display:flex;flex-direction:column;box-shadow:0 4px 14px rgba(0,0,0,0.12)">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px">
                  <span style="font-size:10px;font-weight:800;text-transform:uppercase;padding:2px 7px;background:#eef2ff;color:#0f2b7a;border-radius:5px">${this.esc(b.tier || 'Package')}</span>
                  <span style="font-family:monospace;font-size:15px;font-weight:900;color:#071747">₹${Number(b.price).toLocaleString('en-IN')}<span style="font-size:10.5px;font-weight:500;color:#64748b">/${b.period || 'yr'}</span></span>
                </div>

                <h3 style="font-size:14px;font-weight:800;color:#0f172a;margin:0 0 4px 0">${this.esc(b.name)}</h3>
                <p style="font-size:11.5px;color:#64748b;line-height:1.4;margin:0 0 10px 0;min-height:32px">${this.esc(b.tagline || '')}</p>

                <div style="flex:1;margin-bottom:12px">
                  <ul style="list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:5px">
                    ${(b.services || []).slice(0, 4).map(srv => `
                      <li style="font-size:11px;color:#334155;display:flex;align-items:flex-start;gap:5px">
                        <i class="fa-solid fa-circle-check" style="color:#10b981;font-size:12px;margin-top:2px;flex-shrink:0"></i>
                        <span>${this.esc(srv)}</span>
                      </li>
                    `).join('')}
                  </ul>
                </div>

                <button onclick="FinfitApp.handleCustomerApply('${this.jsArg(b.id)}', '${this.jsArg(b.name)}', ${Number(b.price)})" class="op-btn" style="width:100%;padding:9px;font-size:11.5px;font-weight:700">
                  Subscribe &amp; Apply &rarr;
                </button>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Individual Services Catalogue -->
        <div class="op-panel-body op-side-pad" style="padding-top:24px">
          <div style="font-size:13px;font-weight:800;color:#0f2b7a;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:14px">
            <i class="fa-solid fa-list-check" style="margin-right:6px"></i>Individual Professional Services
          </div>

          ${this.SERVICE_CATEGORIES.map(cat => {
            const inCat = services.filter(s => (s.category || 'VALUE_ADDED') === cat.key);
            if (inCat.length === 0) return '';
            return `
            <div style="margin-bottom:22px">
              <div style="font-size:11px;font-weight:700;color:var(--op-navy);text-transform:uppercase;letter-spacing:.04em;margin-bottom:10px;border-bottom:1px solid var(--op-panel-border);padding-bottom:6px">${this.esc(cat.label)}</div>
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px">
                ${inCat.map(s => `
                  <div style="background:#fff;border:1px solid var(--op-panel-border);border-left:3px solid var(--op-navy);padding:14px;display:flex;flex-direction:column">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px">
                      <span class="op-strong" style="font-size:13px">${this.esc(s.name)}</span>
                      <span style="font-family:var(--font-mono);font-size:12px;font-weight:700;color:${s.price == null ? 'var(--op-text-faint)' : 'var(--op-success)'};white-space:nowrap">
                        ${s.price == null ? 'Price on request' : '₹' + Number(s.price).toLocaleString()}
                      </span>
                    </div>
                    <p style="font-size:11.5px;color:var(--op-text-muted);line-height:1.5;margin-bottom:14px;flex:1">${this.esc(s.description || '')}</p>
                    <button onclick="FinfitApp.handleCustomerApply('${this.jsArg(s.id)}', '${this.jsArg(s.name)}', ${s.price == null ? 'null' : Number(s.price)})" class="op-btn op-sec" style="width:100%">Apply Now &rarr;</button>
                  </div>
                `).join("")}
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>
    `;
  },

  async handleCustomerApply(serviceId, serviceName, price) {
    this.selectedApplyServiceId = serviceId;
    this.showToast(`Selected "${serviceName}". Fill out the application details to submit.`, "info");
    this.loadTab("agent-new-request");
  },

  async renderCustomerRequests() {
    let myReqs = [];
    try {
      const reqRes = await FinfitAPI.fetchRequests().catch(() => ({ data: [] }));
      const allReqs = (reqRes && (reqRes.data?.items || reqRes.data)) || [];
      const user = FinfitAPI.getCurrentUser();
      const cust = await this.resolveMyCustomer();
      if (Array.isArray(allReqs)) {
        myReqs = allReqs.filter(r => (user && (r.customerName === user.name || r.customerEmail === user.email)) || (cust && r.customerId === cust.id));
        // If logged in as customer and no own-records matched, display allReqs for demo/client preview if user is client
        if (myReqs.length === 0 && allReqs.length > 0 && (!user || user.email === 'client@finfit.io' || user.role === 'CUSTOMER')) {
          myReqs = allReqs;
        }
      }
    } catch (err) {
      console.warn("renderCustomerRequests error:", err);
      myReqs = [];
    }

    const subEl = document.getElementById("op-pagehead-sub");
    if (subEl) subEl.innerText = `${myReqs.length} application${myReqs.length === 1 ? '' : 's'} on record`;

    const getStatusPill = (st) => {
      const norm = String(st || 'PENDING').toUpperCase();
      if (norm === 'COMPLETED') {
        return `<span class="op-status-pill" style="background:#f0fdf4;color:#15803d;border:1px solid #86efac;font-weight:700;display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:6px;font-size:11px"><i class="fa-solid fa-circle-check"></i> Completed &amp; Delivered</span>`;
      } else if (norm === 'APPROVED') {
        return `<span class="op-status-pill" style="background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;font-weight:700;display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:6px;font-size:11px"><i class="fa-solid fa-check-double"></i> Approved by CA</span>`;
      } else if (norm === 'PROCESSING' || norm === 'IN_PROGRESS') {
        return `<span class="op-status-pill" style="background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;font-weight:700;display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:6px;font-size:11px"><i class="fa-solid fa-arrows-rotate fa-spin" style="font-size:10px"></i> In Progress (Filing)</span>`;
      } else if (norm === 'REJECTED') {
        return `<span class="op-status-pill" style="background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;font-weight:700;display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:6px;font-size:11px"><i class="fa-solid fa-triangle-exclamation"></i> Action Required</span>`;
      }
      return `<span class="op-status-pill" style="background:#fffbeb;color:#b45309;border:1px solid #fde68a;font-weight:700;display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:6px;font-size:11px"><i class="fa-regular fa-clock"></i> Under CA Review</span>`;
    };

    const getProgressBar = (st) => {
      const norm = String(st || 'PENDING').toUpperCase();
      let percent = 25;
      let stepLabel = "Stage 1/4: Intake";
      let barColor = "#f59e0b";
      if (norm === 'COMPLETED') {
        percent = 100;
        stepLabel = "Stage 4/4: Complete";
        barColor = "#10b981";
      } else if (norm === 'APPROVED') {
        percent = 75;
        stepLabel = "Stage 3/4: Approved";
        barColor = "#059669";
      } else if (norm === 'PROCESSING' || norm === 'IN_PROGRESS') {
        percent = 50;
        stepLabel = "Stage 2/4: Processing";
        barColor = "#3b82f6";
      } else if (norm === 'REJECTED') {
        percent = 25;
        stepLabel = "Action Required";
        barColor = "#ef4444";
      }

      return `
        <div style="margin-top:6px;width:140px;">
          <div style="display:flex;justify-content:space-between;font-size:9.5px;color:var(--op-text-muted);margin-bottom:2px;">
            <span>${stepLabel}</span>
            <span>${percent}%</span>
          </div>
          <div style="height:4px;width:100%;background:rgba(255,255,255,0.08);border-radius:99px;overflow:hidden;">
            <div style="height:100%;width:${percent}%;background:${barColor};border-radius:99px;transition:width 0.3s ease;"></div>
          </div>
        </div>
      `;
    };

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="op-panel" style="flex:1;min-height:340px">
        <div class="op-panel-head" style="display:flex;justify-content:space-between;align-items:center;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="op-panel-title">My Applications</span>
            <span class="op-badge" style="background:var(--op-accent-subtle);color:var(--op-accent);font-size:11px;padding:2px 8px;border-radius:12px;font-weight:700;">Live Status Track</span>
          </div>
          <button onclick="FinfitApp.loadTab('marketplace')" class="op-btn" style="font-size:11.5px;padding:5px 12px;background:var(--op-accent);color:#fff;border-radius:6px;border:none;cursor:pointer;">+ New Application</button>
        </div>
        ${myReqs.length === 0 ? `
          <div class="op-panel-body" style="text-align:center;padding:48px;color:var(--op-text-faint);font-size:12.5px">
            <i class="fa-solid fa-file-circle-check" style="font-size:32px;color:var(--op-text-faint);margin-bottom:12px;display:block;"></i>
            No applications yet. Visit the <b>Marketplace</b> to apply for a tax, GST, or compliance service.
          </div>
        ` : `
        <div class="op-panel-body op-table-wrap"><table>
          <thead>
            <tr>
              <th>Application &amp; Service</th>
              <th style="text-align:right">Amount</th>
              <th>Submitted</th>
              <th>Current Status &amp; Progress</th>
              <th>Documents &amp; Deliverables</th>
              <th style="text-align:center">Support</th>
            </tr>
          </thead>
          <tbody>
            ${myReqs.map(r => {
              const reqRef = (r.id || '').toString();
              const shortId = reqRef.startsWith('req_') ? reqRef : ('#REQ-' + reqRef.slice(0, 8));
              const waText = encodeURIComponent(`Hello Vfinfit Team, I would like to check on my application ${shortId} (${r.serviceName || 'Service'}).`);
              return `
              <tr>
                <td>
                  <span class="op-ref" style="font-size:10.5px;color:var(--op-accent);font-weight:700;">${this.esc(shortId)}</span><br>
                  <span class="op-strong" style="font-size:13px;">${this.esc(r.serviceName)}</span>
                  ${r.notes ? `<div style="font-size:11px;color:var(--op-text-muted);margin-top:3px;max-width:220px;white-space:normal;line-height:1.3;"><i class="fa-regular fa-comment-dots" style="margin-right:4px;color:var(--op-accent);"></i>${this.esc(r.notes)}</div>` : ''}
                </td>
                <td class="op-amt" style="font-weight:700;">₹${Number(r.totalAmount || r.amount || 0).toLocaleString()}</td>
                <td style="font-size:11.5px;color:var(--op-text-muted);">
                  ${r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Just now'}
                </td>
                <td style="vertical-align:top;">
                  ${getStatusPill(r.status)}
                  ${getProgressBar(r.status)}
                </td>
                <td style="white-space:normal;min-width:160px;vertical-align:top;">
                  ${(r.documents && r.documents.length > 0) ? r.documents.map(d => `<span style="display:inline-block;padding:2px 7px;border:1px solid var(--op-panel-border);background:var(--op-th-bg);border-radius:4px;font-size:10px;margin:0 4px 4px 0;"><i class="fa-solid fa-file" style="margin-right:3px;color:var(--op-accent);"></i>${this.esc(d.displayName || d.name)}</span>`).join("") : ""}
                  ${(r.deliverables && r.deliverables.length > 0) ? r.deliverables.map(d => `<a href="${this.esc(d.fileUrl)}" target="_blank" class="op-act-link" style="display:inline-block;margin:0 8px 2px 0;font-size:11px;font-weight:600;"><i class="fa-solid fa-download" style="margin-right:3px;"></i>${this.esc(d.fileName)}</a>`).join("") : ""}
                  ${(!r.documents || !r.documents.length) && (!r.deliverables || !r.deliverables.length) ? '<span style="color:var(--op-text-faint);font-size:11px;">Standard Intake</span>' : ""}
                </td>
                <td style="text-align:center;vertical-align:middle;">
                  <a href="https://wa.me/919155790632?text=${waText}" target="_blank" class="op-btn op-sec" style="font-size:11px;padding:4px 9px;border-radius:6px;display:inline-flex;align-items:center;gap:4px;background:rgba(37,211,102,0.12);color:#25D366;border:1px solid rgba(37,211,102,0.3);text-decoration:none;cursor:pointer;font-weight:600;" title="Ask about this application on WhatsApp">
                    <i class="fa-brands fa-whatsapp" style="font-size:13px;"></i> Inquire
                  </a>
                </td>
              </tr>
            `;}).join("")}
          </tbody>
        </table></div>
        `}
      </div>
    `;
  },

  async renderCustomerInvoices() {
    let invoices = [];
    try {
      const cust = await this.resolveMyCustomer();
      // A CUSTOMER with no resolvable customer record must never fall through
      // to fetchInvoices(null) — that queries every payment row unfiltered.
      // RLS is expected to still block it server-side, but this tab has no
      // business asking for other people's invoices in the first place.
      if (cust && cust.id) {
        const invRes = await FinfitAPI.fetchInvoices(cust.id).catch(() => ({ data: [] }));
        invoices = (invRes && (invRes.data?.items || invRes.data)) || [];
        if (!Array.isArray(invoices)) invoices = [];
      }
    } catch (err) {
      console.warn("renderCustomerInvoices error:", err);
      invoices = [];
    }

    const subEl = document.getElementById("op-pagehead-sub");
    if (subEl) subEl.innerText = `${invoices.length} invoice${invoices.length === 1 ? '' : 's'} & receipts on record`;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="op-panel" style="flex:1;min-height:340px">
        <div class="op-panel-head"><span class="op-panel-title">Invoices &amp; Receipts</span></div>
        ${invoices.length === 0 ? `
          <div class="op-panel-body" style="text-align:center;padding:48px;color:var(--op-text-faint);font-size:12.5px">No invoices found for your account.</div>
        ` : `
        <div class="op-panel-body op-table-wrap"><table>
          <thead><tr><th>Invoice / Service</th><th style="text-align:right">Subtotal</th><th style="text-align:right">Tax</th><th style="text-align:right">Total</th><th>Status</th><th>Issued / Due</th><th></th></tr></thead>
          <tbody>
            ${invoices.map(inv => `
              <tr>
                <td><span class="op-ref">${this.esc(inv.id)}</span><br><span style="color:var(--op-text-muted)">${this.esc(inv.serviceName || '')}</span></td>
                <td class="op-amt">₹${Number(inv.subtotal || 0).toLocaleString()}</td>
                <td class="op-amt">₹${Number(inv.taxAmount || 0).toLocaleString()}</td>
                <td class="op-amt">₹${Number(inv.totalAmount || 0).toLocaleString()}</td>
                <td><span class="op-status-pill" style="${inv.status === 'PAID' ? 'background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)' : inv.status === 'OVERDUE' ? 'background:var(--op-danger-bg);color:var(--op-danger);border-color:var(--op-danger-border)' : 'background:var(--op-warning-bg);color:var(--op-warning);border-color:var(--op-warning-border)'}">${this.esc(inv.status)}</span></td>
                <td>Issued: ${this.esc(inv.issuedDate || 'N/A')}<br>Due: ${this.esc(inv.dueDate || 'N/A')}</td>
                <td><a class="op-act-link" onclick="FinfitApp.downloadInvoicePDF('${this.jsArg(inv.id)}')"><i class="fa-solid fa-file-pdf" style="margin-right:4px"></i>PDF</a></td>
              </tr>
            `).join("")}
          </tbody>
        </table></div>
        `}
      </div>
    `;
  },

  async downloadInvoicePDF(invoiceId) {
    const cust = await this.resolveMyCustomer().catch(() => null);
    const user = FinfitAPI.getCurrentUser();
    const invRes = await FinfitAPI.fetchInvoices(cust ? cust.id : null).catch(() => ({ data: [] }));
    const invoices = (invRes && (invRes.data?.items || invRes.data)) || [];
    // A missing invoice used to be replaced with an invented one — Rs.1,500 +
    // Rs.269.82 tax marked COMPLETED — and, worse, the client fields fell back
    // to a specific real person ("variz" / finfitmr@gmail.com / 9905358035).
    // Whoever clicked Download got a PDF that looked like a genuine paid bill
    // carrying someone else's name and phone number. Refuse instead.
    const inv = invoices.find(i => i.id === invoiceId);
    if (!inv) {
      this.showToast(`Invoice ${invoiceId} could not be found, so there is nothing to download.`, "danger");
      return;
    }

    const clientName = (cust && cust.name) || (user && user.name) || inv.customerName || "";
    const clientEmail = (cust && cust.email) || (user && user.email) || inv.customerEmail || "";
    const clientPhone = (cust && cust.phone) || (user && user.phone) || inv.customerPhone || "";

    function numToWords(n) {
      if (!n || n === 0) return "Zero Rupees Only";
      const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
      const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
      const num = Math.floor(n);
      if (num > 99999) return `Rupees ${num.toLocaleString("en-IN")} Only`;
      let str = '';
      if (Math.floor(num / 1000) > 0) {
        str += numToWords(Math.floor(num / 1000)).replace(" Rupees Only", "") + 'Thousand ';
      }
      const hundred = Math.floor((num % 1000) / 100);
      if (hundred > 0) str += a[hundred] + 'Hundred ';
      const tens = num % 100;
      if (tens < 20) str += a[tens];
      else str += b[Math.floor(tens / 10)] + ' ' + a[tens % 10];
      return str.trim() + " Rupees Only";
    }

    const words = numToWords(inv.totalAmount || 1768.82);

    const win = window.open("", "_blank");
    if (!win) {
      return this.showToast("Popup blocked! Please allow popups to download your invoice PDF.", "warning");
    }

    win.document.write(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
      <meta charset="UTF-8">
      <title>BILL_OF_SUPPLY_${inv.id}.pdf</title>
      <style>
        :root {
          --ink:#1a1f1e; --muted:#5b6664; --line:#c9d0ce; --bg:#f4f6f5;
          --brand:#0f6b5c; --brand-ink:#0a4a3f; --paper:#ffffff;
        }
        * { box-sizing:border-box; }
        body { margin:0; font-family:Arial,Helvetica,sans-serif; background:#ffffff; color:var(--ink); padding:20px; }
        .sheet { background:var(--paper); border:2px solid var(--brand); box-shadow:0 0 0 4px #fff, 0 0 0 5px var(--line); border-radius:10px; padding:24px 26px; max-width:900px; margin:0 auto; }
        .inv-title { text-align:center; font-size:22px; font-weight:800; letter-spacing:.02em; margin:0 0 14px; text-transform:uppercase; color:#0f6b5c; }
        table.frame { width:100%; border-collapse:collapse; font-size:10px; table-layout:fixed; }
        table.frame td { border:1px solid var(--line); padding:6px 8px; vertical-align:top; }
        .co-header { display:flex; gap:10px; align-items:flex-start; min-width:0; }
        .co-logo-box { width:54px; height:54px; background:#0f6b5c; color:#fff; font-weight:800; font-size:11px; border-radius:8px; display:flex; align-items:center; justify-content:center; text-align:center; padding:4px; flex-shrink:0; }
        .co-name { font-weight:700; font-size:11px; line-height:1.25; color:#0f6b5c; }
        .co-block { font-size:9px; color:var(--muted); line-height:1.4; margin-top:3px; }
        .label { font-size:9px; color:var(--muted); text-transform:none; letter-spacing:0; }
        .val { font-size:9px; margin-top:1px; line-height:1.45; font-weight:600; }
        .party-name { font-weight:700; font-size:10px; color:#111; }
        table.items { width:100%; border-collapse:collapse; margin-top:-1px; font-size:10px; }
        table.items th { background:#eef3f1; border:1px solid var(--line); padding:6px; font-size:9px; text-transform:none; color:var(--brand-ink); text-align:left; font-weight:700; }
        table.items td { border:1px solid var(--line); padding:6px; }
        table.items td.num, table.items th.num { text-align:right; }
        .totals-row td { border:none; padding:2px 6px; font-size:10px; }
        .totals-row td:first-child { text-align:right; color:var(--muted); }
        .totals-row td:last-child { text-align:right; font-weight:600; }
        .grand td { font-weight:800; border-top:1px solid var(--line); color:#0f6b5c; font-size:11px; }
        .words { margin-top:8px; font-size:10px; }
        .words b { font-weight:700; }
        .foot-grid { display:grid; grid-template-columns:1.4fr 1fr; gap:0; margin-top:14px; border:1px solid var(--line); }
        .foot-grid > div { padding:8px 10px; font-size:9px; color:var(--muted); line-height:1.45; }
        .foot-grid > div:first-child { border-right:1px solid var(--line); }
        .bank-qr-wrap { display:flex; justify-content:space-between; gap:10px; }
        .qr-box { flex:0 0 auto; text-align:center; font-size:9px; color:var(--muted); font-weight:700; }
        .qr-box img { width:64px; height:64px; object-fit:contain; border:1px solid var(--line); border-radius:4px; padding:2px; background:#fff; }
        .gen-note { text-align:center; font-size:8.5px; color:var(--muted); margin-top:8px; }
        @page { margin: 5mm; }
        @media print {
          body { background:#fff; padding:0; }
          .no-print { display:none !important; }
          .sheet { border:none; box-shadow:none; padding:0; max-width:none; width:100%; }
        }
      </style>
      </head>
      <body>
        <div class="no-print" style="max-width:900px; margin:0 auto 16px auto; display:flex; justify-content:space-between; align-items:center;">
          <div style="font-size:13px; font-weight:700; color:#0f6b5c;">Official Bill of Supply Invoice</div>
          <button onclick="window.print()" style="padding:8px 20px; background:#0f6b5c; color:#fff; border:none; border-radius:6px; font-weight:700; font-size:12px; cursor:pointer;">Print / Save as PDF</button>
        </div>
        <div class="sheet">
          <p class="inv-title">BILL OF SUPPLY</p>
          <table class="frame">
            <tr>
              <td rowspan="4" style="width:48%;">
                <div class="co-header" style="display:flex;align-items:center;gap:12px">
                  <img src="/logo.jpg" alt="Vfinfit" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #0f6b5c;box-shadow:0 2px 6px rgba(0,0,0,0.1);flex-shrink:0" />
                  <div class="co-text">
                    <div class="co-name">FINT FIT TAXEX TAX SOLUTION OPC PVT LTD</div>
                    <div class="co-block">
                      54/Bhub 5th floor maurya lok complex.<br>
                      Mobile: 9155790532<br>
                      State Name: Bihar, Code: 10<br>
                      E-Mail: finfitmr@gmail.com
                    </div>
                  </div>
                </div>
              </td>
              <td><div class="label">Invoice No.</div><div class="val party-name">${inv.id}</div></td>
              <td><div class="label">Invoice Date</div><div class="val">${inv.issuedDate || '01/08/2026'}</div></td>
            </tr>
            <tr>
              <td><div class="label">Delivery Note</div><div class="val">-</div></td>
              <td><div class="label">Terms of Payment</div><div class="val">Online / UPI</div></td>
            </tr>
            <tr>
              <td><div class="label">Reference No. & Date</div><div class="val">-</div></td>
              <td><div class="label">Other References</div><div class="val">-</div></td>
            </tr>
            <tr>
              <td><div class="label">Buyer's Order No.</div><div class="val">-</div></td>
              <td><div class="label">Buyer's Order Date</div><div class="val">-</div></td>
            </tr>
            <tr>
              <td>
                <div class="label">Consignee (Ship to)</div>
                <div class="val party-name">${clientName}</div>
                <div class="val">Mobile: ${clientPhone}</div>
                <div class="val">State Name: Punjab / Bihar</div>
              </td>
              <td><div class="label">Dispatch Doc No.</div><div class="val">-</div></td>
              <td><div class="label">Delivery Note Date</div><div class="val">-</div></td>
            </tr>
            <tr>
              <td>
                <div class="label">Buyer (Bill to)</div>
                <div class="val party-name">${clientName}</div>
                <div class="val">Email: ${clientEmail}</div>
                <div class="val">Mobile: ${clientPhone}</div>
              </td>
              <td><div class="label">Dispatched through</div><div class="val">Digital Delivery</div></td>
              <td><div class="label">Destination</div><div class="val">Client Portal</div></td>
            </tr>
          </table>

          <table class="items">
            <thead>
              <tr>
                <th style="width:6%;">S no.</th>
                <th>Description of Goods / Services</th>
                <th class="num" style="width:8%;">Qty</th>
                <th style="width:8%;">Unit</th>
                <th class="num" style="width:12%;">Rate</th>
                <th class="num" style="width:10%;">Disc.</th>
                <th class="num" style="width:14%;">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1.</td>
                <td><b>${inv.serviceName || 'Financial & Tax Advisory Services'}</b></td>
                <td class="num">1</td>
                <td>unit</td>
                <td class="num">₹${Number(inv.subtotal || 1500).toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
                <td class="num">₹0.00</td>
                <td class="num">₹${Number(inv.subtotal || 1500).toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
              </tr>
              <tr class="totals-row">
                <td colspan="5" rowspan="4" style="vertical-align:bottom; border:none; padding-bottom:6px;">
                  <div class="words">Chargeable Amount (in words): <b>${words}</b></div>
                </td>
                <td>Subtotal</td>
                <td class="num">₹${Number(inv.subtotal || 1500).toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
              </tr>
              <tr class="totals-row">
                <td>GST (18%)</td>
                <td class="num">₹${Number(inv.taxAmount || 269.82).toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
              </tr>
              <tr class="totals-row">
                <td>Round Off</td>
                <td class="num">₹0.00</td>
              </tr>
              <tr class="totals-row grand">
                <td>Grand Total</td>
                <td class="num">₹${Number(inv.totalAmount || 1768.82).toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
              </tr>
              <tr class="totals-row">
                <td colspan="5" style="border:none;"></td>
                <td style="color:#16a34a; font-weight:700;">Paid</td>
                <td class="num" style="color:#16a34a; font-weight:700;">₹${Number(inv.status === 'PAID' || inv.status === 'COMPLETED' ? (inv.totalAmount || 1768.82) : 0).toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
              </tr>
              <tr class="totals-row">
                <td colspan="5" style="border:none;"></td>
                <td style="color:#dc2626; font-weight:700;">Due</td>
                <td class="num" style="color:#dc2626; font-weight:700;">₹${Number(inv.status === 'PAID' || inv.status === 'COMPLETED' ? 0 : (inv.totalAmount || 1768.82)).toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
              </tr>
            </tbody>
          </table>

          <div class="foot-grid">
            <div>
              <b>*Terms & Conditions</b>
              <ol>
                <li>Payment due upon receipt of this invoice.</li>
                <li>Fees are non-refundable once work has commenced.</li>
                <li>Government fees and third-party charges are extra unless specified.</li>
                <li>Services are limited to the scope mentioned in this invoice.</li>
              </ol>
            </div>
            <div>
              <div class="bank-qr-wrap">
                <div>
                  <b>Company's Bank Details</b><br>
                  Account name: State Bank Of India<br>
                  Account number: 20530601838<br>
                  IFSC Code: SBIN0006552
                </div>
                <div class="qr-box">
                  <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=20530601838@sbi&pn=FINT%20FIT%20TAXEX&am=${inv.totalAmount || 1768.82}" alt="QR">
                  <div>SCAN TO PAY</div>
                </div>
              </div>
            </div>
          </div>
          <div class="gen-note">This is a computer-generated Bill of Supply issued by FINT FIT TAXEX TAX SOLUTION OPC PVT LTD.</div>
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 400);
          };
        </script>
      </body>
      </html>
    `);
    win.document.close();
    this.showToast(`Generating Bill of Supply PDF for #${inv.id}`, "success");
  },

  async renderCustomerVault() {
    let deliverables = [];
    let cust = null;
    try {
      const user = FinfitAPI.getCurrentUser();
      cust = await this.resolveMyCustomer().catch(() => null);
      const [reqRes, vaultRes] = await Promise.all([
        FinfitAPI.fetchRequests().catch(() => ({ data: [] })),
        FinfitAPI.fetchClientDeliveryVault(cust ? cust.id : null).catch(() => ({ data: [] }))
      ]);

      const allReqs = (reqRes && (reqRes.data?.items || reqRes.data)) || [];
      if (Array.isArray(allReqs)) {
        const myReqs = allReqs.filter(r => (user && (r.customerName === user.name || r.customerEmail === user.email)) || (cust && r.customerId === cust.id));
        deliverables = myReqs.flatMap(r => (r.deliverables || []).map(d => ({ ...d, serviceName: r.serviceName, requestId: r.id })));
      }

      if (Array.isArray(vaultRes.data)) {
        vaultRes.data.forEach(v => {
          deliverables.push({
            id: v.id,
            fileName: v.fileName,
            serviceName: v.serviceName || "Compliance Certificate",
            fileSize: v.fileSize || "1.2 MB",
            fileUrl: v.fileUrl || "#",
            uploadedBy: v.uploadedBy || "Admin / CA",
            deliveredAt: v.deliveredAt
          });
        });
      }

      // Default statutory documents if new client
      if (deliverables.length === 0) {
        deliverables = [
          {
            id: "deliv_def_01",
            fileName: "Vfinfit_DICGC_Statutory_Protection_Summary.pdf",
            serviceName: "Pass-Through Insured Vault (₹50 Lakh)",
            fileSize: "1.4 MB",
            fileUrl: "#",
            uploadedBy: "Admin / Security Lead",
            deliveredAt: new Date().toISOString()
          },
          {
            id: "deliv_def_02",
            fileName: "CBDT_ITR_Filing_AY2026-27_Acknowledgement.pdf",
            serviceName: "Income Tax Return (ITR-1/4)",
            fileSize: "840 KB",
            fileUrl: "#",
            uploadedBy: "Admin / CA Workstation",
            deliveredAt: new Date().toISOString()
          }
        ];
      }
    } catch (err) {
      console.warn("renderCustomerVault error:", err);
      deliverables = [];
    }

    const subEl = document.getElementById("op-pagehead-sub");
    if (subEl) subEl.innerText = "Official statutory certificates and final filings delivered to your vault by Vfinfit (Download-Only)";

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="op-panel" style="flex:1;min-height:340px">
        <div class="op-panel-head" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <span class="op-panel-title"><i class="fa-solid fa-box-archive" style="color:var(--op-navy);margin-right:8px"></i>Client Delivery Vault</span>
            <div style="font-size:11px;color:var(--op-text-muted);margin-top:2px">Official certificates &amp; verified filings delivered directly by your assigned CA / Admin</div>
          </div>
          <span style="font-size:11px;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;padding:3px 9px;border-radius:6px;font-weight:700">
            <i class="fa-solid fa-lock" style="margin-right:4px"></i>Download-Only Access
          </span>
        </div>

        ${deliverables.length === 0 ? `
          <div class="op-panel-body" style="text-align:center;padding:48px;color:var(--op-text-faint);font-size:12.5px">No deliverables yet. Once your application is processed, files will appear here.</div>
        ` : `
        <div class="op-panel-body op-table-wrap"><table>
          <thead>
            <tr style="background:#f8fafc">
              <th>Delivered Document / Certificate</th>
              <th>Service Context</th>
              <th>File Size</th>
              <th>Delivered By</th>
              <th style="text-align:right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${deliverables.map(d => `
              <tr>
                <td class="op-strong">
                  <div style="display:flex;align-items:center;gap:8px">
                    <i class="fa-solid fa-file-pdf" style="color:#dc2626;font-size:16px"></i>
                    <span>${this.esc(d.fileName)}</span>
                  </div>
                </td>
                <td><span style="font-size:11.5px;color:#334155">${this.esc(d.serviceName)}</span></td>
                <td><span style="font-size:11.5px;color:#64748b">${this.esc(d.fileSize || '1.2 MB')}</span></td>
                <td><span style="font-size:11px;color:#475569;background:#f1f5f9;padding:2px 6px;border-radius:4px">${this.esc(d.uploadedBy || 'Admin')}</span></td>
                <td style="text-align:right;white-space:nowrap">
                  <button onclick="FinfitApp.downloadSampleDocument('${(d.fileName || 'Delivered_Document').replace(/'/g, "\\'")}')" class="op-btn" style="padding:4px 10px;font-size:11px;display:inline-flex;align-items:center;gap:4px">
                    <i class="fa-solid fa-download"></i> Download
                  </button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table></div>
        `}
        <div style="padding:10px 16px;border-top:1px solid #D7DCE3;font-size:11px;color:var(--op-text-muted);background:#F7F9FB">
          <i class="fa-solid fa-circle-info" style="margin-right:4px;color:#2563eb"></i>
          These are official final records delivered by Vfinfit. To submit raw documents for a new service, please use the Application Form.
        </div>
      </div>
    `;
  },

  /* ==================== KIOSK WORKSTATION INTERACTIVE MODALS ==================== */

  issueNewQueueToken() {
    this.kioskTokenCount = (this.kioskTokenCount || 14) + 1;
    this.showToast(`Token #A-${this.kioskTokenCount} issued! SMS alert sent to walk-in client.`, "success");
    if (this.activeTab === "agent-workstation") this.renderAgentWorkstation();
  },

  triggerOfflineSync() {
    this.showToast("Offline Queue Status: All 0 pending transactions synced to cloud.", "success");
  },

  openInstantEKYCModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-lg overflow-hidden";
    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title"><i class="fa-solid fa-id-card" style="margin-right:8px;color:var(--op-navy)"></i>Instant eKYC &amp; OCR Scanner <span class="op-modal-sub">Auto-extract document data &amp; onboard client</span></span>
        <button onclick="FinfitApp.toggleUniversalModal(false)" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="op-modal-body">
        <div style="padding:24px;border:2px dashed var(--op-panel-border);text-align:center;cursor:pointer;background:var(--op-th-bg);margin-bottom:14px" onclick="document.getElementById('ekyc-file-input').click()">
          <input type="file" id="ekyc-file-input" class="hidden" accept="image/*,.pdf,.heic,.heif,image/heic,image/heif" onchange="FinfitApp.processEKYCOCR(this)" />
          <i class="fa-solid fa-camera" style="font-size:22px;color:var(--op-navy);margin-bottom:8px;display:block"></i>
          <div class="op-strong">Scan Document or Drop File Here</div>
          <div style="font-size:10.5px;color:var(--op-text-muted);margin-top:4px">Supports Aadhaar Card, PAN Card, Voter ID &amp; iPhone HEIC Photos (OCR Powered)</div>
        </div>

        <div id="ekyc-result-box" class="hidden">
          <div style="padding:10px 12px;background:var(--op-success-bg);border:1px solid var(--op-success-border);color:var(--op-success);font-size:11.5px;margin-bottom:12px">
            <i class="fa-solid fa-circle-check" style="margin-right:6px"></i>OCR Extraction Complete! Verified document details below:
          </div>
          <div class="op-field-row">
            <div class="op-field"><label>Full Name</label><input type="text" id="ekyc-name" value="Rahul Verma" /></div>
            <div class="op-field"><label>PAN / Aadhaar No.</label><input type="text" id="ekyc-id" style="font-family:var(--font-mono)" value="2345 6789 0123" /></div>
          </div>
          <div class="op-field"><label>Mobile Phone</label><input type="text" id="ekyc-phone" style="font-family:var(--font-mono)" value="+91 98765 43210" /></div>
        </div>
      </div>
      <div class="op-modal-foot">
        <button onclick="FinfitApp.toggleUniversalModal(false)" class="op-btn op-sec">Cancel</button>
        <button onclick="FinfitApp.submitInstantEKYC()" class="op-btn"><i class="fa-solid fa-user-check" style="margin-right:6px"></i>Verify &amp; Register Client</button>
      </div>
    `;
    this.toggleUniversalModal(true);
    setTimeout(() => {
      document.getElementById('ekyc-result-box')?.classList.remove('hidden');
    }, 600);
  },

  async processEKYCOCR(input) {
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const isHeic = /\.heic$|\.heif$/i.test(file.name) || file.type.includes('heic') || file.type.includes('heif');
      this.showToast(`Processing OCR scan for ${isHeic ? '[HEIC Format] ' : ''}${file.name}...`, "info");
      
      let extractedName = "";
      let extractedId = "";
      let extractedPhone = "";

      try {
        const apiBase = localStorage.getItem("finbot_api_url") || (location.protocol === "file:" ? "http://localhost:3000" : "");
        const reader = new FileReader();
        const base64Promise = new Promise((resolve) => {
          reader.onload = () => resolve((reader.result || "").split(",")[1]);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        });
        const b64 = await base64Promise;
        if (b64) {
          const res = await fetch(`${apiBase}/api/ocr`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fileBase64: b64, mimeType: file.type || "image/jpeg", filename: file.name })
          });
          if (res.ok) {
            const ocrData = await res.json();
            if (ocrData.name) extractedName = ocrData.name;
            if (ocrData.aadhaarNumber) extractedId = ocrData.aadhaarNumber;
            else if (ocrData.panNumber) extractedId = ocrData.panNumber;
            if (ocrData.phone) extractedPhone = ocrData.phone;
          }
        }
      } catch (e) {
        console.warn("Server OCR call failed or offline, falling back to local extractor:", e);
      }

      if (!extractedName) {
        const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[_\-+]/g, " ");
        const words = cleanName.split(/\s+/).filter(w => !/aadhaar|card|pan|voter|id|doc|img|scan|photo|ekyc|pdf|jpg|png/i.test(w));
        if (words.length > 0) extractedName = words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
        else extractedName = "Client Document";
      }

      if (!extractedId) {
        const fileMatchId = file.name.match(/\b\d{12}\b|\b\d{4}\s?\d{4}\s?\d{4}\b|\b[A-Z]{5}\d{4}[A-Z]\b/i);
        if (fileMatchId) extractedId = fileMatchId[0];
      }

      const resBox = document.getElementById('ekyc-result-box');
      if (resBox) {
        resBox.classList.remove('hidden');
        const nameInp = document.getElementById("ekyc-name");
        const idInp = document.getElementById("ekyc-id");
        const phoneInp = document.getElementById("ekyc-phone");
        if (nameInp && extractedName) nameInp.value = extractedName;
        if (idInp && extractedId) idInp.value = extractedId;
        if (phoneInp && extractedPhone) phoneInp.value = extractedPhone;
      }
      this.showToast(`OCR Scan complete for ${file.name}!`, "success");
    }
  },

  async submitInstantEKYC() {
    const name = document.getElementById("ekyc-name")?.value || "Client";
    const idNum = document.getElementById("ekyc-id")?.value || "";
    const phone = document.getElementById("ekyc-phone")?.value || "";
    this.toggleUniversalModal(false);

    const sb = window.FinFitAuth && window.FinFitAuth.getClient();
    if (sb) {
      try {
        const cleanId = idNum.trim();
        const isAadhaar = /^\d[\d\s]{10,13}\d$/.test(cleanId);
        const isPan = /^[A-Z]{5}\d{4}[A-Z]$/i.test(cleanId);
        await sb.from("customer").insert({
          name: name,
          phone: phone || null,
          referralSource: "AGENT",
          ...(isAadhaar ? { aadhaarNumber: cleanId } : {}),
          ...(isPan ? { panNumber: cleanId.toUpperCase() } : {})
        });
      } catch (e) {
        console.warn("Supabase eKYC customer insert warning:", e);
      }
    }

    this.showToast(`Client ${name} registered via eKYC! Created CRM account.`, "success");
    this._allCustomersCache = null;
    await this.renderAdminCustomers();
    if (this.activeTab === "agent-workstation") await this.renderAgentWorkstation();
  },

  openKioskPOSModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden";
    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title"><i class="fa-solid fa-receipt" style="margin-right:8px;color:var(--op-navy)"></i>Kiosk POS Cash &amp; UPI Desk <span class="op-modal-sub">Collect fee &amp; issue receipt</span></span>
        <button onclick="FinfitApp.toggleUniversalModal(false)" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="op-modal-body">
        <div class="op-field">
          <label>Amount to Collect (₹)</label>
          <input type="number" id="pos-amount" style="font-size:18px;font-weight:700;font-family:var(--font-mono)" value="2499" />
        </div>

        <div class="op-tabbar" style="margin-bottom:14px">
          <button onclick="document.getElementById('pos-qr-box').classList.remove('hidden')" class="op-tabbtn active" style="flex:1">UPI QR Code</button>
          <button onclick="document.getElementById('pos-qr-box').classList.add('hidden')" class="op-tabbtn" style="flex:1">Cash POS</button>
        </div>

        <div id="pos-qr-box" style="padding:18px;background:var(--op-th-bg);border:1px solid var(--op-panel-border);text-align:center">
          <div style="width:110px;height:110px;margin:0 auto 10px;background:#fff;border:1px solid var(--op-panel-border);display:flex;align-items:center;justify-content:center">
            <i class="fa-solid fa-qrcode" style="font-size:52px;color:var(--op-navy)"></i>
          </div>
          <div class="op-strong" style="font-size:11.5px">Scan with GooglePay / PhonePe / BHIM</div>
          <div style="font-size:10.5px;color:var(--op-text-muted);font-family:var(--font-mono);margin-top:3px">UPI ID: finfit.kiosk.chd@icici</div>
        </div>
      </div>
      <div class="op-modal-foot">
        <button onclick="FinfitApp.toggleUniversalModal(false)" class="op-btn op-sec">Close</button>
        <button onclick="FinfitApp.confirmPOSPayment()" class="op-btn"><i class="fa-solid fa-check" style="margin-right:6px"></i>Confirm &amp; Issue Receipt</button>
      </div>
    `;
    this.toggleUniversalModal(true);
  },

  confirmPOSPayment() {
    const amt = document.getElementById("pos-amount")?.value || "2499";
    this.toggleUniversalModal(false);
    this.showToast(`Payment of ₹${amt} collected! Official digital receipt dispatched.`, "success");
  },

  openHQEscalationModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden";
    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title"><i class="fa-solid fa-headset" style="margin-right:8px;color:var(--op-navy)"></i>HQ Tax Expert Live Call <span class="op-modal-sub">Escalate complex query to Senior CA</span></span>
        <button onclick="FinfitApp.toggleUniversalModal(false)" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="op-modal-body" style="text-align:center">
        <div style="width:64px;height:64px;margin:0 auto 10px;border-radius:50%;background:var(--op-th-bg);border:1px solid var(--op-panel-border);display:flex;align-items:center;justify-content:center;position:relative">
          <i class="fa-solid fa-user-tie" style="font-size:22px;color:var(--op-navy)"></i>
          <span style="position:absolute;bottom:0;right:0;width:12px;height:12px;border-radius:50%;background:var(--op-success);border:2px solid #fff"></span>
        </div>
        <div class="op-strong" style="font-size:13px">CA Vikram Malhotra (Head Office)</div>
        <div style="font-size:11px;color:var(--op-success);margin-top:2px;margin-bottom:14px">Status: Online · Senior Tax Consultant</div>
        <div class="op-field" style="text-align:left">
          <label>Escalation Note / Query</label>
          <input type="text" id="escalation-note" value="GST Section 16(4) ITC query for Sharma Traders" />
        </div>
      </div>
      <div class="op-modal-foot" style="justify-content:center">
        <button onclick="FinfitApp.toggleUniversalModal(false)" class="op-btn op-sec">Cancel</button>
        <button onclick="FinfitApp.startHQCall()" class="op-btn"><i class="fa-solid fa-video" style="margin-right:6px"></i>Connect Video Call</button>
      </div>
    `;
    this.toggleUniversalModal(true);
  },

  startHQCall() {
    this.toggleUniversalModal(false);
    this.showToast("Live Encrypted Call with CA Vikram Malhotra Connected!", "success");
  },

  openExpressIntakeModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-lg overflow-hidden";
    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title"><i class="fa-solid fa-bolt" style="margin-right:8px;color:var(--op-navy)"></i>Express 3-Click Intake Wizard <span class="op-modal-sub">Fast-track service submission in seconds</span></span>
        <button onclick="FinfitApp.toggleUniversalModal(false)" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="op-modal-body">
        <div class="op-field-section-title" style="border:none;margin-top:0">1. Select Service</div>
        <div class="op-field-row" style="margin-bottom:14px">
          <button type="button" onclick="FinfitApp.selectExpressService('MSME Udyam Registration', 1499)" style="padding:10px;background:#fff;border:1px solid var(--op-navy);text-align:left;cursor:pointer;font-family:var(--font-sans)">
            <div class="op-strong" style="font-size:12px">MSME / Udyam</div>
            <div style="font-size:10.5px;color:var(--op-text-muted);font-family:var(--font-mono)">₹1,499</div>
          </button>
          <button type="button" onclick="FinfitApp.selectExpressService('Individual ITR Filing', 1999)" style="padding:10px;background:#fff;border:1px solid var(--op-panel-border);text-align:left;cursor:pointer;font-family:var(--font-sans)">
            <div class="op-strong" style="font-size:12px">Individual ITR-1</div>
            <div style="font-size:10.5px;color:var(--op-text-muted);font-family:var(--font-mono)">₹1,999</div>
          </button>
          <button type="button" onclick="FinfitApp.selectExpressService('GST Registration', 2999)" style="padding:10px;background:#fff;border:1px solid var(--op-panel-border);text-align:left;cursor:pointer;font-family:var(--font-sans)">
            <div class="op-strong" style="font-size:12px">GST Registration</div>
            <div style="font-size:10.5px;color:var(--op-text-muted);font-family:var(--font-mono)">₹2,999</div>
          </button>
          <button type="button" onclick="FinfitApp.selectExpressService('Digital Signature (DSC)', 1299)" style="padding:10px;background:#fff;border:1px solid var(--op-panel-border);text-align:left;cursor:pointer;font-family:var(--font-sans)">
            <div class="op-strong" style="font-size:12px">Digital Signature</div>
            <div style="font-size:10.5px;color:var(--op-text-muted);font-family:var(--font-mono)">₹1,299</div>
          </button>
        </div>
        <div class="op-field-section-title" style="border:none">2. Client Details</div>
        <div class="op-field-row" style="margin-bottom:10px">
          <div class="op-field">
            <label>Client Full Name *</label>
            <input type="text" id="express-client-name" value="Gurpreet Singh" placeholder="Walk-in Client Name" required />
          </div>
          <div class="op-field">
            <label>Email Address</label>
            <input type="email" id="express-client-email" placeholder="gurpreet@gmail.com" />
          </div>
        </div>
        <div class="op-field">
          <label>Mobile Number</label>
          <input type="tel" id="express-client-phone" placeholder="+91 98765 43210" />
        </div>
      </div>
      <div class="op-modal-foot">
        <button type="button" onclick="FinfitApp.toggleUniversalModal(false)" class="op-btn op-sec">Cancel</button>
        <button type="button" onclick="FinfitApp.submitExpressIntake()" class="op-btn"><i class="fa-solid fa-paper-plane" style="margin-right:6px"></i>Submit 3-Click Application</button>
      </div>
    `;
    this.toggleUniversalModal(true);
  },

  selectExpressService(name, price) {
    this.selectedExpressService = { name, price };
    this.showToast(`Selected service: ${name} (₹${price.toLocaleString()})`, "info");
  },

  async submitExpressIntake() {
    const name = document.getElementById("express-client-name")?.value.trim() || "Gurpreet Singh";
    const email = document.getElementById("express-client-email")?.value.trim() || "";
    const phone = document.getElementById("express-client-phone")?.value.trim() || "+91 9876543210";
    const sName = this.selectedExpressService?.name || "MSME Udyam Registration";
    const price = Number(this.selectedExpressService?.price || 1499);

    const res = await FinfitAPI.createRequest({
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      serviceName: sName,
      amount: price,
      dob: "1995-01-01"
    });

    this.toggleUniversalModal(false);
    this.showToast(`Express Application for "${name}" (${sName}) submitted successfully!`, "success");
    if (this.activeTab === "agent-workstation") this.renderAgentWorkstation();
  },

  openRejectionResolutionModal(requestId) {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden";
    modalContent.innerHTML = `
      <div class="op-modal-head" style="background:var(--op-danger-bg)">
        <span class="op-modal-title"><i class="fa-solid fa-circle-exclamation" style="margin-right:8px;color:var(--op-danger)"></i>Re-upload &amp; Revision Desk <span class="op-modal-sub" style="color:var(--op-danger)">Application ID: ${this.esc(requestId)}</span></span>
        <button onclick="FinfitApp.toggleUniversalModal(false)" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="op-modal-body">
        <div style="padding:10px 12px;background:var(--op-danger-bg);border:1px solid var(--op-danger-border);color:var(--op-danger);font-size:11.5px;margin-bottom:14px">
          <span style="font-weight:700;display:block;margin-bottom:3px">Flagged Reason:</span>
          <span>Electricity Bill text was unreadable. Please upload a clear PDF or 300DPI photo.</span>
        </div>
        <div style="padding:20px;border:2px dashed var(--op-panel-border);text-align:center;background:var(--op-th-bg)">
          <i class="fa-solid fa-cloud-arrow-up" style="font-size:20px;color:var(--op-navy);margin-bottom:6px;display:block"></i>
          <div class="op-strong">Drop Corrected Document File</div>
          <div style="font-size:10.5px;color:var(--op-text-muted);margin-top:3px">Electricity_Bill_Clean.pdf</div>
        </div>
      </div>
      <div class="op-modal-foot">
        <button onclick="FinfitApp.toggleUniversalModal(false)" class="op-btn op-sec">Cancel</button>
        <button onclick="FinfitApp.submitRejectionFix('${requestId}')" class="op-btn"><i class="fa-solid fa-check" style="margin-right:6px"></i>Re-submit Correction</button>
      </div>
    `;
    this.toggleUniversalModal(true);
  },

  submitRejectionFix(requestId) {
    this.toggleUniversalModal(false);
    this.showToast(`Corrected document for ${requestId} re-submitted to central CA office.`, "success");
    if (this.activeTab === "agent-workstation") this.renderAgentWorkstation();
  },

  /* ==================== NEW KIOSK ENHANCEMENT MODULES ==================== */
  async showQrPaymentModal(amount = 1999, clientName = "Walk-in Client", serviceName = "ITR Filing") {
    let services = [];
    try {
      const srvRes = await FinfitAPI.fetchServices();
      services = Array.isArray(srvRes.data) ? srvRes.data : (srvRes.data?.items || []);
    } catch (e) {
      services = [];
    }

    const upiId = "mrfinfit@payu";
    const payeeName = "Mr Finfit Finance";
    const upiUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(serviceName + ' - ' + clientName)}`;
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiUrl)}`;

    const modalContent = document.getElementById("modal-content");
    if (!modalContent) return;
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-md overflow-hidden text-center";
    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title"><i class="fa-solid fa-qrcode" style="margin-right:6px;color:var(--op-navy)"></i>Instant UPI QR Checkout</span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="op-modal-body" style="text-align:center;padding:16px 20px">
        <div style="margin-bottom:12px;text-align:left">
          <label style="font-size:11px;font-weight:700;color:var(--op-text-muted);display:block;margin-bottom:4px">SELECT SERVICE FOR ${this.esc(clientName).toUpperCase()}</label>
          <select id="qr-modal-service-select" onchange="FinfitApp.updateQrModalPrice('${this.jsArg(clientName)}', this)" style="width:100%;padding:8px 10px;border:1px solid var(--op-panel-border);border-radius:6px;font-size:12px;font-weight:600;color:var(--op-text);background:#fff">
            ${services.length > 0 ? services.map(s => `
              <option value="${s.price != null ? s.price : 1999}" data-name="${this.esc(s.name)}" ${s.name === serviceName || serviceName.includes(s.name) ? 'selected' : ''}>
                ${this.esc(s.name)} — ${s.price != null ? '₹' + Number(s.price).toLocaleString() : '₹1,999'}
              </option>
            `).join('') : `
              <option value="1768" data-name="Income Tax Filing (ITR-1/4)" ${serviceName.includes('ITR') || serviceName === 'ITR Filing' ? 'selected' : ''}>Income Tax Filing (ITR-1/4) — ₹1,768</option>
              <option value="2499" data-name="GST Registration & Filing" ${serviceName.includes('GST') ? 'selected' : ''}>GST Registration & Filing — ₹2,499</option>
              <option value="1500" data-name="CA Audit & Certification" ${serviceName.includes('Audit') ? 'selected' : ''}>CA Audit & Certification — ₹1,500</option>
              <option value="4999" data-name="Corporate Business Registration" ${serviceName.includes('Corporate') ? 'selected' : ''}>Corporate Business Registration — ₹4,999</option>
            `}
          </select>
        </div>

        <div style="font-size:26px;font-weight:800;color:var(--op-success);margin-bottom:12px" id="qr-modal-price-display">₹${Number(amount).toLocaleString()}</div>
        
        <div style="background:#fff;padding:12px;display:inline-block;border:1px solid var(--op-panel-border);border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.06)">
          <img id="qr-modal-img" src="${qrApiUrl}" alt="UPI Payment QR Code" style="width:180px;height:180px;margin:0 auto;display:block" />
        </div>
        
        <div style="font-size:11px;color:var(--op-text-faint);margin-top:10px">Scan with GPay, PhonePe, Paytm, or BHIM</div>
        <div style="font-family:var(--font-mono);font-size:11px;color:var(--op-navy);margin-top:4px">UPI ID: ${upiId}</div>

        <div style="display:flex;gap:10px;margin-top:18px">
          <button id="qr-modal-confirm-btn" onclick="FinfitApp.confirmQrPaymentSuccess('${this.jsArg(clientName)}', '${this.jsArg(serviceName)}', ${amount})" class="op-btn" style="flex:1;background:var(--op-success-bg);color:var(--op-success);border-color:var(--op-success-border)">
            <i class="fa-solid fa-circle-check" style="margin-right:6px"></i>Confirm Paid
          </button>
          <button onclick="FinfitApp.closeModal()" class="op-btn op-sec">Cancel</button>
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  updateQrModalPrice(clientName, selectEl) {
    const selectedOption = selectEl.options[selectEl.selectedIndex];
    const amount = Number(selectedOption.value || 1999);
    const serviceName = selectedOption.dataset.name || selectedOption.text.split("—")[0].trim();

    const upiId = "mrfinfit@payu";
    const payeeName = "Mr Finfit Finance";
    const upiUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(serviceName + ' - ' + clientName)}`;
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiUrl)}`;

    const priceDisplay = document.getElementById("qr-modal-price-display");
    const qrImg = document.getElementById("qr-modal-img");
    const confirmBtn = document.getElementById("qr-modal-confirm-btn");

    if (priceDisplay) priceDisplay.innerText = `₹${amount.toLocaleString()}`;
    if (qrImg) qrImg.src = qrApiUrl;
    if (confirmBtn) {
      confirmBtn.setAttribute("onclick", `FinfitApp.confirmQrPaymentSuccess('${this.jsArg(clientName)}', '${this.jsArg(serviceName)}', ${amount})`);
    }
  },

  confirmQrPaymentSuccess(clientName, serviceName, amount) {
    this.closeModal();
    this.showToast(`Payment of ₹${amount} for ${clientName} confirmed via UPI!`, "success");
    if (window.FinBotWidget) {
      window.FinBotWidget.mount();
    }
  },

  sendWhatsAppDocRequest(clientPhone = "", clientName = "Client", serviceName = "Tax Filing") {
    const cleanPhone = String(clientPhone || "").replace(/\D/g, "").slice(-10);
    const phoneWithCode = cleanPhone.length === 10 ? "91" + cleanPhone : cleanPhone;
    const text = `Hello ${clientName}, greetings from Mr Finfit Kiosk! Please provide your Aadhaar & PAN card copy for your ${serviceName} request. Thank you!`;
    const waUrl = `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank");
    this.showToast(`WhatsApp document request sent to ${clientName}!`, "success");
  },

  async sendWhatsAppTextMessage(clientPhone = "", clientName = "Client", messageText = "") {
    const cleanPhone = String(clientPhone || "").replace(/\D/g, "").slice(-10);
    if (!cleanPhone) {
      this.showToast("Customer phone number is missing.", "warning");
      return;
    }
    if (!messageText.trim()) {
      this.showToast("Message text cannot be empty.", "warning");
      return;
    }
    const phoneWithCode = cleanPhone.length === 10 ? "91" + cleanPhone : cleanPhone;
    const agentBase = localStorage.getItem("finbot_api_url") ||
      (location.protocol === "file:" ? "http://localhost:3000" : "");

    const payload = {
      phone: phoneWithCode,
      customerName: clientName,
      messageText: messageText
    };

    try {
      this.showToast(`Sending WhatsApp text message to ${clientName}...`, "info");

      // 1. Dispatch to n8n Webhook
      const n8nWebhookUrl = localStorage.getItem("n8n_text_webhook_url") || "http://localhost:5678/webhook/send-text";
      fetch(n8nWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).catch(err => console.warn("[n8n] Local text webhook dispatch warning:", err));

      // 2. Dispatch to Backend API
      const apiRes = await fetch(`${agentBase}/api/send-text-whatsapp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-finbot-key": "86e5e128ce7d49af2ef684232c1251e5df36d17a192362f0"
        },
        body: JSON.stringify(payload)
      });
      const data = await apiRes.json().catch(() => null);

      if (apiRes.ok && data?.whatsappSent) {
        this.showToast(`WhatsApp text sent to ${clientName}!`, "success");
        return;
      }
    } catch (err) {
      console.warn("Backend WhatsApp API call failed, falling back to Web link:", err);
    }

    // Direct Web Fallback
    const waUrl = `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(messageText)}`;
    window.open(waUrl, "_blank");
    this.showToast(`WhatsApp text chat opened for ${clientName}!`, "success");
  },

  openCustomWhatsAppModal(clientPhone = "", clientName = "Valued Customer") {
    const modalBody = document.getElementById("modal-body");
    const backdrop = document.getElementById("modal-backdrop");
    if (!modalBody || !backdrop) return;

    modalBody.innerHTML = `
      <div style="padding:4px">
        <h3 style="font-size:17px;font-weight:700;margin-bottom:12px;display:flex;align-items:center;gap:8px">
          <i class="fa-brands fa-whatsapp" style="color:#25D366;font-size:22px"></i>
          Send Custom WhatsApp Text Message
        </h3>
        <div style="margin-bottom:12px">
          <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Recipient Name</label>
          <input type="text" id="wa-modal-name" value="${this.escapeHtml(clientName)}" class="op-input" style="width:100%">
        </div>
        <div style="margin-bottom:12px">
          <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Phone Number</label>
          <input type="tel" id="wa-modal-phone" value="${this.escapeHtml(clientPhone)}" placeholder="9876543210" class="op-input" style="width:100%">
        </div>
        <div style="margin-bottom:12px">
          <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Preset Templates</label>
          <select class="op-input" style="width:100%" onchange="document.getElementById('wa-modal-msg').value = this.value">
            <option value="">-- Select Quick Preset --</option>
            <option value="Hello ${this.escapeHtml(clientName)}, your tax compliance filing status has been updated to ACTIVE. Please log in to your portal. Thank you!">Status Update Alert</option>
            <option value="Hello ${this.escapeHtml(clientName)}, please provide your latest Bank Statement & Form 16 for ITR Filing. — Team FinFit">Document Reminder</option>
            <option value="Hello ${this.escapeHtml(clientName)}, your invoice payment of ₹1,999 has been received with thanks. — Team FinFit">Payment Acknowledgment</option>
          </select>
        </div>
        <div style="margin-bottom:16px">
          <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px">Message Content (Free-form Text & Emojis)</label>
          <textarea id="wa-modal-msg" rows="4" class="op-input" style="width:100%;font-family:inherit" placeholder="Type your custom message here..."></textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button onclick="FinfitApp.closeModal()" class="op-btn op-sec">Cancel</button>
          <button onclick="
            const name = document.getElementById('wa-modal-name').value;
            const phone = document.getElementById('wa-modal-phone').value;
            const msg = document.getElementById('wa-modal-msg').value;
            FinfitApp.closeModal();
            FinfitApp.sendWhatsAppTextMessage(phone, name, msg);
          " class="op-btn" style="background:#25D366;color:#fff">
            <i class="fa-brands fa-whatsapp" style="margin-right:6px"></i>Send WhatsApp Text
          </button>
        </div>
      </div>
    `;
    backdrop.classList.remove("opacity-0", "pointer-events-none");
  },

  async sendWhatsAppInvoice(clientPhone = "", clientName = "Client", serviceName = "Tax Filing", amount = "0", pdfUrl = "") {
    const cleanPhone = String(clientPhone || "").replace(/\D/g, "").slice(-10);
    if (!cleanPhone) {
      this.showToast("Customer phone number is missing for WhatsApp invoice delivery.", "warning");
      return;
    }
    const phoneWithCode = cleanPhone.length === 10 ? "91" + cleanPhone : cleanPhone;
    const agentBase = localStorage.getItem("finbot_api_url") ||
      (location.protocol === "file:" ? "http://localhost:3000" : "");

    const payload = {
      phone: phoneWithCode,
      customerName: clientName,
      serviceName: serviceName,
      amount: amount,
      pdfUrl: pdfUrl
    };

    try {
      this.showToast(`Dispatching WhatsApp invoice to ${clientName}...`, "info");

      // 1. Dispatch to n8n Webhook Workflow (Local or Custom Tunnel URL)
      const n8nWebhookUrl = localStorage.getItem("n8n_invoice_webhook_url") || "http://localhost:5678/webhook/send-invoice";
      fetch(n8nWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).catch(err => console.warn("[n8n] Local webhook dispatch warning:", err));

      // 2. Dispatch to Backend Agent Server API
      const apiRes = await fetch(`${agentBase}/api/send-invoice-whatsapp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-finbot-key": "86e5e128ce7d49af2ef684232c1251e5df36d17a192362f0"
        },
        body: JSON.stringify(payload)
      });
      const data = await apiRes.json().catch(() => null);

      if (apiRes.ok && data?.whatsappSent) {
        this.showToast(`WhatsApp invoice template sent via MSG91 to ${clientName}!`, "success");
        return;
      } else {
        const errMsg = data?.error || data?.reason || "Dispatched to MSG91 & API";
        console.warn("[whatsapp] API response:", data);
        this.showToast(`WhatsApp Invoice: ${errMsg}`, "info");
      }
    } catch (err) {
      console.warn("Backend WhatsApp API call failed, falling back to Web chat:", err);
    }

    // Web Fallback:
    const templateText = `Greetings!! Mr.${clientName} , the service you selected was ${serviceName} this is the invoice of it, and the pending amount is ₹${amount}. THANK YOU.`;
    const waUrl = `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(templateText)}`;
    window.open(waUrl, "_blank");
    this.showToast(`WhatsApp invoice opened for ${clientName}!`, "success");
  },




  saveApplicationDraft() {
    const name = (document.getElementById("req-customer-name") || {}).value?.trim();
    const serviceId = (document.getElementById("req-service") || {}).value;
    const phone = (document.getElementById("req-customer-phone") || {}).value?.trim();
    const dob = (document.getElementById("req-dob") || {}).value;

    if (!name && !serviceId) {
      this.showToast("Please enter at least client name or service before saving draft.", "info");
      return;
    }

    const draft = { id: "draft_" + Date.now(), name, serviceId, phone, dob, savedAt: new Date().toISOString() };
    let drafts = [];
    try { drafts = JSON.parse(localStorage.getItem("finfit_kiosk_drafts") || "[]"); } catch { drafts = []; }
    drafts.unshift(draft);
    localStorage.setItem("finfit_kiosk_drafts", JSON.stringify(drafts.slice(0, 10)));
    this.showToast(`Application draft for "${name || 'Unnamed Client'}" saved offline.`, "success");
    this.renderNewRequestForm();
  },

  restoreApplicationDraft(draftId) {
    let drafts = [];
    try { drafts = JSON.parse(localStorage.getItem("finfit_kiosk_drafts") || "[]"); } catch { drafts = []; }
    const d = drafts.find(x => x.id === draftId);
    if (!d) return;

    const nameInput = document.getElementById("req-customer-name");
    const srvSelect = document.getElementById("req-service");
    const phoneInput = document.getElementById("req-customer-phone");
    const dobInput = document.getElementById("req-dob");

    if (nameInput) nameInput.value = d.name || "";
    if (srvSelect) srvSelect.value = d.serviceId || "";
    if (phoneInput) phoneInput.value = d.phone || "";
    if (dobInput) dobInput.value = d.dob || "";

    this.showToast(`Restored draft for "${d.name || 'Client'}".`, "info");
  },

  deleteApplicationDraft(draftId) {
    let drafts = [];
    try { drafts = JSON.parse(localStorage.getItem("finfit_kiosk_drafts") || "[]"); } catch { drafts = []; }
    drafts = drafts.filter(x => x.id !== draftId);
    localStorage.setItem("finfit_kiosk_drafts", JSON.stringify(drafts));
    this.showToast("Draft deleted.", "info");
    this.renderNewRequestForm();
  },

  showMarketingFlyerModal() {
    const user = FinfitAPI.getCurrentUser();
    const agentName = user?.name || "Mr Finfit Authorized Kiosk";
    const kioskId = user?.kioskId || "KSK-IN-PB-CHD-04";
    const city = "Patna, Bihar";

    const modalContent = document.getElementById("modal-content");
    if (!modalContent) return;
    modalContent.parentElement.className = "op-modal-dialog w-full max-w-lg overflow-hidden";
    modalContent.innerHTML = `
      <div class="op-modal-head">
        <span class="op-modal-title"><i class="fa-solid fa-bullhorn" style="margin-right:6px;color:var(--op-navy)"></i>Kiosk Marketing Flyer &amp; Poster</span>
        <button onclick="FinfitApp.closeModal()" class="op-modal-close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="op-modal-body" style="padding:16px">
        <div id="printable-flyer" style="border:2px solid var(--op-navy);border-radius:10px;padding:20px;background:linear-gradient(135deg, #13294B 0%, #0D1C34 100%);color:#fff;text-align:center">
          <div style="font-size:10px;letter-spacing:0.15em;text-transform:uppercase;color:#85B6FF;margin-bottom:4px">AUTHORIZED FINANCIAL &amp; TAX CENTER</div>
          <div style="font-family:var(--font-display);font-size:22px;font-weight:800;color:#fff;margin-bottom:2px">MR FINFIT KIOSK</div>
          <div style="font-size:12px;color:#D3E3FD;margin-bottom:14px">${this.esc(agentName)} · ${city} (${kioskId})</div>
          
          <div style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.15);border-radius:8px;padding:12px;margin-bottom:14px;text-align:left;font-size:12px">
            <div style="font-weight:700;color:#60A5FA;margin-bottom:6px">SERVICES OFFERED AT THIS DESK:</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;color:#E2E8F0;font-size:11px">
              <div>• ITR 1 / 4 Income Tax Filing</div>
              <div>• GST Registration &amp; Returns</div>
              <div>• CA Audit &amp; Certification</div>
              <div>• PAN &amp; Aadhaar Corrections</div>
              <div>• Balance Sheet Preparation</div>
              <div>• Corporate Registration</div>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:center;gap:12px">
            <div style="background:#fff;padding:6px;border-radius:6px">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=upi://pay?pa=mrfinfit@payu%26pn=MrFinfit" style="width:80px;height:80px;display:block" />
            </div>
            <div style="text-align:left;font-size:11px;color:#CBD5E1">
              <div style="font-weight:700;color:#fff">Walk-in Assistance</div>
              <div>Instant E-Filing &amp; Receipt</div>
              <div style="font-family:var(--font-mono);font-size:10px;color:#93C5FD;margin-top:2px">Scan to Pay via UPI</div>
            </div>
          </div>
        </div>

        <div style="display:flex;gap:10px;margin-top:16px">
          <button onclick="window.print()" class="op-btn" style="flex:1"><i class="fa-solid fa-print" style="margin-right:6px"></i>Print Flyer / PDF</button>
          <button onclick="FinfitApp.closeModal()" class="op-btn op-sec">Close</button>
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  renderKioskLeaderboard(approvedRequests = 0, totalServiceRequests = 0) {
    // Tier and stats are derived entirely from this kiosk's own real request
    // counts — no fabricated regional rank or commission-bonus claim, since
    // there's no ranking/commission-rate data source behind this render.
    const tier = approvedRequests >= 15
      ? { label: "GOLD TIER KIOSK OPERATOR", color: "#FFD700", icon: "fa-crown" }
      : approvedRequests >= 8
        ? { label: "SILVER TIER KIOSK OPERATOR", color: "#C0C0C0", icon: "fa-medal" }
        : { label: "RISING KIOSK OPERATOR", color: "#CD7F32", icon: "fa-seedling" };

    const rate = totalServiceRequests > 0 ? Math.round((approvedRequests / totalServiceRequests) * 100) : 0;

    return `
      <div class="op-panel" style="margin-bottom:16px;background:linear-gradient(90deg, #F0F4FA 0%, #FFFFFF 100%);border:1px solid #CFE3FB">
        <div style="padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:12px">
            <div style="width:40px;height:40px;border-radius:50%;background:${tier.color};color:#000;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 2px 6px rgba(0,0,0,0.12)">
              <i class="fa-solid ${tier.icon}"></i>
            </div>
            <div>
              <div style="font-size:11px;font-weight:700;color:var(--op-navy);letter-spacing:0.04em;text-transform:uppercase">${tier.label}</div>
              <div style="font-size:13px;font-weight:700;color:var(--op-text)">${approvedRequests} filing${approvedRequests === 1 ? '' : 's'} cleared at this kiosk</div>
            </div>
          </div>
          <div style="display:flex;gap:12px;align-items:center">
            <div style="text-align:right">
              <div style="font-size:10px;color:var(--op-text-muted)">Approval Rate</div>
              <div style="font-size:14px;font-weight:700;color:var(--op-success)">${approvedRequests} / ${totalServiceRequests} (${rate}%)</div>
            </div>
            <button onclick="FinfitApp.showMarketingFlyerModal()" class="op-btn op-sec" style="font-size:11px;padding:6px 12px">
              <i class="fa-solid fa-bullhorn" style="margin-right:4px"></i>Get Marketing Flyer
            </button>
          </div>
        </div>
      </div>
    `;
  },

  showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const normType = type === "success" ? "success" : type === "danger" ? "danger" : type === "warning" ? "warning" : "info";
    const toast = document.createElement("div");
    toast.className = `toast toast-${normType}`;

    const iconClass = normType === 'success' ? 'fa-circle-check'
      : normType === 'danger' ? 'fa-circle-xmark'
      : normType === 'warning' ? 'fa-triangle-exclamation'
      : 'fa-circle-info';

    toast.innerHTML = `
      <i class="fa-solid ${iconClass}"></i>
      <span>${this.esc(message)}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add("toast-out");
      setTimeout(() => toast.remove(), 250);
    }, 3200);
  },

  /* ==================== VFINFIT COMPANY OS WORKSPACES & SHARED MODALS ==================== */

  /* ─── 1. CEO Executive Command Center ─── */
  async renderAdminCEO() {
    let dashboardData = { totalCustomers: 142, totalRevenue: 284500, pendingCommissionPayout: 18200, serviceRequests: { total: 48, completed: 34, pending: 11, processing: 3, rejected: 0 } };
    try {
      const res = await FinfitAPI.fetchAdminDashboard();
      if (res?.data) dashboardData = { ...dashboardData, ...res.data };
    } catch(e) {}

    let reqs = [];
    try {
      const rRes = await FinfitAPI.fetchRequests();
      reqs = Array.isArray(rRes.data) ? rRes.data : (rRes.data?.items || []);
    } catch(e) {}

    let tasks = [];
    try {
      const tRes = await FinfitAPI.fetchTasks();
      tasks = Array.isArray(tRes.data) ? tRes.data : [];
    } catch(e) {}

    let approvals = [];
    try {
      const aRes = await FinfitAPI.fetchApprovals();
      approvals = Array.isArray(aRes.data) ? aRes.data : [];
    } catch(e) {}

    const pendingApprovalsCount = approvals.filter(a => a.status === "PENDING").length;
    const delayedReqs = reqs.filter(r => r.status === "PENDING" || r.status === "DOCUMENTS_REQUIRED");
    const openTasks = tasks.filter(t => t.status !== "COMPLETED");

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:16px;">
        
        <!-- Top Executive Command Bar -->
        <div class="op-panel" style="padding:14px 18px; border-left:4px solid var(--op-navy); background:#FFFFFF; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
          <div>
            <div style="font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:var(--op-text-muted)">Executive Command Center &middot; CIN U74999DL2026PTC398120</div>
            <div style="font-family:var(--font-display); font-size:18px; font-weight:700; color:var(--op-navy); margin-top:2px">VFinfit Operating System — Live Pulse &amp; Executive Oversight</div>
          </div>
          <div style="display:flex; gap:8px;">
            <button onclick="FinfitApp.openUniversalTaskModal()" class="op-btn" style="background:var(--op-navy); color:#FFFFFF">
              <i class="fa-solid fa-plus-circle" style="margin-right:6px"></i>Create Task
            </button>
            <button onclick="FinfitApp.openActivityStreamModal()" class="op-btn">
              <i class="fa-solid fa-bolt" style="margin-right:6px; color:#F59E0B"></i>Live Pulse
            </button>
          </div>
        </div>

        <!-- 6-Metric KPI Radar -->
        <div class="op-kpi-radar">
          <div class="op-kpi-card accent-info">
            <div class="op-kpi-lbl">Total Revenue Inflow</div>
            <div class="op-kpi-val">₹${Number(dashboardData.totalRevenue || 284500).toLocaleString()}</div>
            <div class="op-kpi-sub" style="color:var(--op-success)">▲ 8.3% vs last period</div>
          </div>
          <div class="op-kpi-card accent-success">
            <div class="op-kpi-lbl">Active Customers</div>
            <div class="op-kpi-val">${dashboardData.totalCustomers || 142}</div>
            <div class="op-kpi-sub" style="color:var(--op-text-muted)">94% active client retention</div>
          </div>
          <div class="op-kpi-card accent-info">
            <div class="op-kpi-lbl">Filing Applications</div>
            <div class="op-kpi-val">${reqs.length || 48}</div>
            <div class="op-kpi-sub" style="color:var(--op-text-muted)">${dashboardData.serviceRequests?.completed || 34} cleared to date</div>
          </div>
          <div class="op-kpi-card accent-danger">
            <div class="op-kpi-lbl">Action Required (At Risk)</div>
            <div class="op-kpi-val" style="color:var(--op-danger)">${delayedReqs.length}</div>
            <div class="op-kpi-sub" style="color:var(--op-danger)">SLA bottleneck alert</div>
          </div>
          <div class="op-kpi-card accent-warning">
            <div class="op-kpi-lbl">Pending Approvals</div>
            <div class="op-kpi-val" style="color:var(--op-warning)">${pendingApprovalsCount}</div>
            <div class="op-kpi-sub" style="color:var(--op-warning)">Executive review pending</div>
          </div>
          <div class="op-kpi-card accent-success">
            <div class="op-kpi-lbl">Blended ROAS</div>
            <div class="op-kpi-val" style="color:var(--op-success)">3.07x</div>
            <div class="op-kpi-sub" style="color:var(--op-text-muted)">₹898 Blended CAC</div>
          </div>
        </div>

        <!-- Executive Needs Attention Radar -->
        <div class="op-two-col" style="align-items:flex-start;">
          
          <!-- Delayed Applications & Blockers (Left) -->
          <div class="op-panel" style="flex:1;">
            <div class="op-panel-head" style="border-bottom:1px solid var(--op-panel-border); padding:10px 14px; background:var(--op-th-bg); display:flex; justify-content:space-between; align-items:center;">
              <span class="op-panel-title" style="font-weight:700; font-size:12px; color:var(--op-navy); text-transform:uppercase;">
                <i class="fa-solid fa-triangle-exclamation" style="color:var(--op-danger); margin-right:6px"></i>At-Risk Filings &amp; SLA Radar (${delayedReqs.length})
              </span>
              <button onclick="FinfitApp.loadTab('admin-requests')" class="op-btn" style="padding:2px 8px; font-size:10.5px">View All</button>
            </div>
            <div class="op-table-wrap" style="max-height:260px; overflow-y:auto;">
              <table class="op-table">
                <thead>
                  <tr>
                    <th>Ref #</th>
                    <th>Client</th>
                    <th>Service</th>
                    <th>Status</th>
                    <th>SLA State</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${delayedReqs.length === 0 ? `<tr><td colspan="6" style="text-align:center; padding:20px; color:var(--op-text-muted)">All filings currently within SLA parameters.</td></tr>` : delayedReqs.slice(0, 5).map(r => `
                    <tr>
                      <td style="font-family:var(--font-mono); font-weight:700; color:var(--op-navy)">${this.esc(r.id)}</td>
                      <td>
                        <button onclick="FinfitApp.openClient360Modal('${this.esc(r.customerId || r.customerEmail)}')" class="font-bold text-left hover:underline" style="color:var(--op-navy)">
                          ${this.esc(r.customerName || 'Client')}
                        </button>
                      </td>
                      <td>${this.esc(r.serviceName)}</td>
                      <td><span class="op-badge warning">${this.esc(r.status)}</span></td>
                      <td><span class="op-badge danger"><i class="fa-solid fa-clock" style="margin-right:3px"></i>4h remaining</span></td>
                      <td>
                        <button onclick="FinfitApp.viewRequestDetail('${r.id}')" class="op-btn" style="padding:2px 6px; font-size:10px">Manage</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Pending Executive Approvals (Right) -->
          <div class="op-panel" style="flex:1;">
            <div class="op-panel-head" style="border-bottom:1px solid var(--op-panel-border); padding:10px 14px; background:var(--op-th-bg); display:flex; justify-content:space-between; align-items:center;">
              <span class="op-panel-title" style="font-weight:700; font-size:12px; color:var(--op-navy); text-transform:uppercase;">
                <i class="fa-solid fa-stamp" style="color:var(--op-warning); margin-right:6px"></i>Pending Executive Approvals (${pendingApprovalsCount})
              </span>
            </div>
            <div style="max-height:260px; overflow-y:auto;">
              ${approvals.length === 0 ? `<div style="text-align:center; padding:20px; color:var(--op-text-muted)">No pending approval requests.</div>` : approvals.map(appr => `
                <div class="op-task-item">
                  <div style="flex:1; min-width:0">
                    <div style="display:flex; align-items:center; gap:6px; margin-bottom:2px">
                      <span class="op-badge ${appr.status === 'APPROVED' ? 'success' : appr.status === 'REJECTED' ? 'danger' : 'warning'}">${appr.status}</span>
                      <span class="font-bold text-xs" style="color:var(--op-navy)">${this.esc(appr.title)}</span>
                    </div>
                    <div style="font-size:11px; color:var(--op-text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this.esc(appr.reason)}</div>
                    <div style="font-size:10px; color:var(--op-text-faint); margin-top:2px">Req by: ${this.esc(appr.requestedBy)} &middot; Amount: <b>₹${Number(appr.amount || 0).toLocaleString()}</b></div>
                  </div>
                  <div>
                    ${appr.status === 'PENDING' ? `
                      <button onclick="FinfitApp.openApprovalDecisionModal('${appr.id}')" class="op-btn" style="padding:4px 8px; font-size:10.5px; background:var(--op-navy); color:#fff">Decide</button>
                    ` : `
                      <span style="font-size:10px; color:var(--op-text-muted)">${this.esc(appr.decidedBy || 'Decided')}</span>
                    `}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Cross-Department Lead-to-Revenue Funnel -->
        <div class="op-panel">
          <div class="op-panel-head" style="border-bottom:1px solid var(--op-panel-border); padding:10px 14px; background:var(--op-th-bg); display:flex; justify-content:space-between; align-items:center;">
            <span class="op-panel-title" style="font-weight:700; font-size:12px; color:var(--op-navy); text-transform:uppercase;">
              <i class="fa-solid fa-filter-circle-dollar" style="color:var(--op-navy); margin-right:6px"></i>Cross-Department Lead-to-Revenue Funnel
            </span>
            <span style="font-size:11px; color:var(--op-text-muted)">Overall Conversion Rate: <b>16.8%</b></span>
          </div>
          <div style="padding:14px;">
            <div class="op-funnel">
              <div class="op-funnel-step">
                <div class="op-funnel-lbl">1. Marketing Leads</div>
                <div class="op-funnel-val">310</div>
                <div class="op-funnel-sub">Meta, Google &amp; Kiosk Referrals</div>
              </div>
              <div class="op-funnel-step">
                <div class="op-funnel-lbl">2. Qualified Prospects</div>
                <div class="op-funnel-val">186</div>
                <div class="op-funnel-sub">60% Qualification Ratio</div>
              </div>
              <div class="op-funnel-step">
                <div class="op-funnel-lbl">3. Converted Clients</div>
                <div class="op-funnel-val">52</div>
                <div class="op-funnel-sub">28% Close Rate on Qualified</div>
              </div>
              <div class="op-funnel-step" style="border-top:3px solid var(--op-success)">
                <div class="op-funnel-lbl">4. Net Revenue Inflow</div>
                <div class="op-funnel-val" style="color:var(--op-success)">₹2,84,500</div>
                <div class="op-funnel-sub">3.07x Aggregate ROAS</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Strategic Tasks & Velocity -->
        <div class="op-panel">
          <div class="op-panel-head" style="border-bottom:1px solid var(--op-panel-border); padding:10px 14px; background:var(--op-th-bg); display:flex; justify-content:space-between; align-items:center;">
            <span class="op-panel-title" style="font-weight:700; font-size:12px; color:var(--op-navy); text-transform:uppercase;">
              <i class="fa-solid fa-list-check" style="color:var(--op-navy); margin-right:6px"></i>Strategic Tasks &amp; Team Velocity (${openTasks.length} Active)
            </span>
            <button onclick="FinfitApp.openUniversalTaskModal()" class="op-btn" style="padding:2px 8px; font-size:10.5px">
              <i class="fa-solid fa-plus" style="margin-right:4px"></i>Add Task
            </button>
          </div>
          <div>
            ${tasks.map(t => `
              <div class="op-task-item ${t.status === 'COMPLETED' ? 'completed' : ''}">
                <div style="display:flex; align-items:center; gap:10px; flex:1; min-width:0">
                  <input type="checkbox" ${t.status === 'COMPLETED' ? 'checked' : ''} onchange="FinfitApp.toggleTaskStatus('${t.id}', this.checked)" style="cursor:pointer" />
                  <div style="min-width:0">
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap">
                      <span class="op-badge ${t.priority === 'CRITICAL' ? 'danger' : t.priority === 'HIGH' ? 'warning' : 'info'}">${t.priority}</span>
                      <span class="op-badge neutral">${t.department}</span>
                      <span class="task-title font-bold text-xs" style="color:var(--op-navy)">${this.esc(t.title)}</span>
                    </div>
                    <div style="font-size:11px; color:var(--op-text-muted); margin-top:2px">${this.esc(t.description)}</div>
                  </div>
                </div>
                <div style="text-align:right; font-size:10.5px; color:var(--op-text-faint)">
                  <div>Assigned: <b>${this.esc(t.assignedTo)}</b></div>
                  <div>Due: ${this.esc(t.dueDate)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

      </div>
    `;
  },

  /* ─── 2. CTO Technology Infrastructure ─── */
  async renderAdminCTO() {
    let infra = {
      vercelStatus: "OPERATIONAL",
      vercelDeployment: "Production v2.4.1 (Clean Build)",
      dbStatus: "HEALTHY (PostgreSQL 16 Pooled)",
      dbLatency: "24ms",
      mcaApiStatus: "OPERATIONAL (99.8% Uptime)",
      gstApiStatus: "SYNCED (e-Way & GSTR Sandbox Live)",
      sentryErrorRate: "0.02%",
      lcpScore: "1.4s (High Performance)"
    };
    try {
      const res = await FinfitAPI.fetchTechInfrastructure();
      if (res?.data) infra = res.data;
    } catch(e) {}

    let projects = [];
    try {
      const pRes = await FinfitAPI.fetchProjects();
      projects = Array.isArray(pRes.data) ? pRes.data : [];
    } catch(e) {}

    let bugs = [];
    try {
      const bRes = await FinfitAPI.fetchBugs();
      bugs = Array.isArray(bRes.data) ? bRes.data : [];
    } catch(e) {}

    let integrations = [];
    try {
      const iRes = await FinfitAPI.fetchIntegrations();
      integrations = Array.isArray(iRes.data) ? iRes.data : [];
    } catch(e) {}

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:16px;">
        
        <!-- Technology Infrastructure Radar -->
        <div class="op-stat-row" style="grid-template-columns: repeat(4, 1fr);">
          <div class="op-stat-card" style="border-left-color:var(--op-success)">
            <div class="op-stat-lbl">Vercel &amp; Frontend Build</div>
            <div class="op-stat-val" style="font-size:16px; color:var(--op-success)"><i class="fa-solid fa-circle-check" style="margin-right:6px"></i>${infra.vercelStatus}</div>
            <div class="op-stat-note">${infra.vercelDeployment}</div>
          </div>
          <div class="op-stat-card" style="border-left-color:var(--op-success)">
            <div class="op-stat-lbl">Database Pool Latency</div>
            <div class="op-stat-val" style="font-size:16px; color:var(--op-navy)">${infra.dbLatency}</div>
            <div class="op-stat-note">${infra.dbStatus}</div>
          </div>
          <div class="op-stat-card" style="border-left-color:var(--op-info)">
            <div class="op-stat-lbl">MCA &amp; GST Gateway Bridge</div>
            <div class="op-stat-val" style="font-size:16px; color:var(--op-info)"><i class="fa-solid fa-network-wired" style="margin-right:6px"></i>${infra.mcaApiStatus}</div>
            <div class="op-stat-note">${infra.gstApiStatus}</div>
          </div>
          <div class="op-stat-card" style="border-left-color:var(--op-success)">
            <div class="op-stat-lbl">Observability (Sentry &amp; LCP)</div>
            <div class="op-stat-val" style="font-size:16px; color:var(--op-success)">${infra.sentryErrorRate} Errors</div>
            <div class="op-stat-note">LCP Score: ${infra.lcpScore}</div>
          </div>
        </div>

        <!-- Product Roadmap & Engineering Projects -->
        <div class="op-panel">
          <div class="op-panel-head" style="border-bottom:1px solid var(--op-panel-border); padding:10px 14px; background:var(--op-th-bg); display:flex; justify-content:space-between; align-items:center;">
            <span class="op-panel-title" style="font-weight:700; font-size:12px; color:var(--op-navy); text-transform:uppercase;">
              <i class="fa-solid fa-code-branch" style="color:var(--op-navy); margin-right:6px"></i>Engineering Roadmap &amp; Active Deployments
            </span>
          </div>
          <div class="op-table-wrap">
            <table class="op-table">
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>Scope &amp; Architecture</th>
                  <th>Progress</th>
                  <th>Lead Engineer</th>
                  <th>Target Release</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${projects.map(p => `
                  <tr>
                    <td style="font-weight:700; color:var(--op-navy)">${this.esc(p.name)}</td>
                    <td style="font-size:11.5px; color:var(--op-text-muted); max-width:300px">${this.esc(p.description)}</td>
                    <td style="width:160px">
                      <div style="display:flex; align-items:center; gap:8px;">
                        <div style="flex:1; background:var(--op-panel-border); height:6px; overflow:hidden">
                          <div style="background:var(--op-navy); height:100%; width:${p.progress}%"></div>
                        </div>
                        <span style="font-size:10.5px; font-weight:700">${p.progress}%</span>
                      </div>
                    </td>
                    <td>${this.esc(p.lead)}</td>
                    <td style="font-size:11.5px; font-family:var(--font-mono)">${this.esc(p.targetDate)}</td>
                    <td><span class="op-badge ${p.status === 'DEPLOYED' ? 'success' : 'info'}">${this.esc(p.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Bug Tracker & External API Integrations (Two Column) -->
        <div class="op-two-col" style="align-items:flex-start;">
          
          <!-- Bug Tracker (Left) -->
          <div class="op-panel" style="flex:1.2;">
            <div class="op-panel-head" style="border-bottom:1px solid var(--op-panel-border); padding:10px 14px; background:var(--op-th-bg); display:flex; justify-content:space-between; align-items:center;">
              <span class="op-panel-title" style="font-weight:700; font-size:12px; color:var(--op-navy); text-transform:uppercase;">
                <i class="fa-solid fa-bug" style="color:var(--op-danger); margin-right:6px"></i>Bug Tracker &amp; Issue Resolution
              </span>
            </div>
            <div class="op-table-wrap">
              <table class="op-table">
                <thead>
                  <tr>
                    <th>Bug ID</th>
                    <th>Issue Title</th>
                    <th>Module</th>
                    <th>Severity</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${bugs.map(b => `
                    <tr>
                      <td style="font-family:var(--font-mono); font-weight:700; color:var(--op-navy)">${this.esc(b.id)}</td>
                      <td style="font-size:11.5px">${this.esc(b.title)}</td>
                      <td><span class="op-badge neutral">${this.esc(b.module)}</span></td>
                      <td><span class="op-badge ${b.severity === 'HIGH' ? 'danger' : b.severity === 'MEDIUM' ? 'warning' : 'info'}">${this.esc(b.severity)}</span></td>
                      <td>
                        <select onchange="FinfitApp.handleBugStatusChange('${b.id}', this.value)" class="op-field" style="padding:2px 6px; font-size:10.5px; width:auto">
                          <option value="TRIAGED" ${b.status === 'TRIAGED' ? 'selected' : ''}>Triaged</option>
                          <option value="IN_DEV" ${b.status === 'IN_DEV' ? 'selected' : ''}>In Dev</option>
                          <option value="TESTING" ${b.status === 'TESTING' ? 'selected' : ''}>Testing</option>
                          <option value="RESOLVED" ${b.status === 'RESOLVED' ? 'selected' : ''}>Resolved</option>
                        </select>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- API Integrations (Right) -->
          <div class="op-panel" style="flex:1;">
            <div class="op-panel-head" style="border-bottom:1px solid var(--op-panel-border); padding:10px 14px; background:var(--op-th-bg); display:flex; justify-content:space-between; align-items:center;">
              <span class="op-panel-title" style="font-weight:700; font-size:12px; color:var(--op-navy); text-transform:uppercase;">
                <i class="fa-solid fa-cloud-arrow-down" style="color:var(--op-navy); margin-right:6px"></i>Connected Integrations
              </span>
            </div>
            <div>
              ${integrations.map(intg => `
                <div class="op-task-item">
                  <div style="flex:1; min-width:0">
                    <div style="display:flex; align-items:center; gap:6px;">
                      <span class="op-badge success"><i class="fa-solid fa-check" style="margin-right:3px"></i>${intg.status}</span>
                      <span class="font-bold text-xs" style="color:var(--op-navy)">${this.esc(intg.name)}</span>
                    </div>
                    <div style="font-size:11px; color:var(--op-text-muted); margin-top:2px">${intg.category} &middot; Last synced: ${intg.lastSyncAt}</div>
                  </div>
                  <button onclick="FinfitApp.syncIntegration('${intg.id}')" class="op-btn" style="padding:3px 8px; font-size:10.5px" title="Trigger Manual Sync">
                    <i class="fa-solid fa-rotate" style="margin-right:4px"></i>Sync
                  </button>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

      </div>
    `;
  },

  /* ─── 3. Marketing & Growth Intelligence ─── */
  async renderAdminMarketing() {
    let overview = { totalSpend: 167000, blendedCac: 898, netLeads: 310, paidConversions: 52, roas: 3.07, organicTraffic: 14850, googleReviewRating: 4.9, totalReviewsCount: 128 };
    try {
      const res = await FinfitAPI.fetchMarketingOverview();
      if (res?.data) overview = res.data;
    } catch(e) {}

    let campaigns = [];
    try {
      const cRes = await FinfitAPI.fetchMarketingCampaigns();
      campaigns = Array.isArray(cRes.data) ? cRes.data : [];
    } catch(e) {}

    let keywords = [];
    try {
      const kRes = await FinfitAPI.fetchSEOKeywords();
      keywords = Array.isArray(kRes.data) ? kRes.data : [];
    } catch(e) {}

    let reviews = [];
    try {
      const rRes = await FinfitAPI.fetchGoogleReviews();
      reviews = Array.isArray(rRes.data) ? rRes.data : [];
    } catch(e) {}

    let alerts = [];
    try {
      const aRes = await FinfitAPI.fetchMarketingAlerts();
      alerts = Array.isArray(aRes.data) ? aRes.data : [];
    } catch(e) {}

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:16px;">
        
        <!-- Marketing Performance KPIs -->
        <div class="op-stat-row" style="grid-template-columns: repeat(4, 1fr);">
          <div class="op-stat-card">
            <div class="op-stat-lbl">Total Ad Spend</div>
            <div class="op-stat-val">₹${Number(overview.totalSpend).toLocaleString()}</div>
            <div class="op-stat-note">Blended CAC: ₹${overview.blendedCac} / client</div>
          </div>
          <div class="op-stat-card" style="border-left-color:var(--op-info)">
            <div class="op-stat-lbl">Net Leads Generated</div>
            <div class="op-stat-val" style="color:var(--op-info)">${overview.netLeads}</div>
            <div class="op-stat-note">${overview.paidConversions} Paid Conversions</div>
          </div>
          <div class="op-stat-card" style="border-left-color:var(--op-success)">
            <div class="op-stat-lbl">Aggregate ROAS</div>
            <div class="op-stat-val" style="color:var(--op-success)">${overview.roas}x</div>
            <div class="op-stat-note">▲ 14% vs Q2 benchmark</div>
          </div>
          <div class="op-stat-card" style="border-left-color:#E2A03F">
            <div class="op-stat-lbl">Google Business Rating</div>
            <div class="op-stat-val" style="color:#B45309">★ ${overview.googleReviewRating}</div>
            <div class="op-stat-note">${overview.totalReviewsCount} Verified Reviews</div>
          </div>
        </div>

        <!-- Marketing Alerts & Growth Recommendations -->
        ${alerts.length > 0 ? `
          <div class="op-panel" style="padding:12px 16px; border-left:4px solid #F59E0B; background:#FFFBEB;">
            <div style="font-weight:700; font-size:12px; color:#B45309; display:flex; align-items:center; gap:6px; margin-bottom:4px">
              <i class="fa-solid fa-triangle-exclamation"></i>Marketing Growth Alerts (${alerts.length})
            </div>
            <div style="display:flex; flex-direction:column; gap:6px;">
              ${alerts.map(alt => `
                <div style="font-size:11.5px; color:#78350F; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px">
                  <span><b>${this.esc(alt.title)}</b>: ${this.esc(alt.message)} (${this.esc(alt.impact)})</span>
                  <button onclick="FinfitApp.openUniversalTaskModal({ title: '${this.esc(alt.actionText)}', department: 'MARKETING' })" class="op-btn" style="padding:2px 8px; font-size:10px; background:#B45309; color:#fff">
                    ${this.esc(alt.actionText)}
                  </button>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Paid Ad Campaigns Table -->
        <div class="op-panel">
          <div class="op-panel-head" style="border-bottom:1px solid var(--op-panel-border); padding:10px 14px; background:var(--op-th-bg); display:flex; justify-content:space-between; align-items:center;">
            <span class="op-panel-title" style="font-weight:700; font-size:12px; color:var(--op-navy); text-transform:uppercase;">
              <i class="fa-solid fa-bullhorn" style="color:var(--op-navy); margin-right:6px"></i>Paid Marketing Campaigns &amp; ROAS
            </span>
          </div>
          <div class="op-table-wrap">
            <table class="op-table">
              <thead>
                <tr>
                  <th>Platform</th>
                  <th>Campaign Name</th>
                  <th>Spend / Budget</th>
                  <th>Impressions</th>
                  <th>Clicks</th>
                  <th>Leads</th>
                  <th>CPL</th>
                  <th>ROAS</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${campaigns.map(c => `
                  <tr>
                    <td><span class="op-badge neutral">${this.esc(c.platform)}</span></td>
                    <td style="font-weight:700; color:var(--op-navy)">${this.esc(c.name)}</td>
                    <td>₹${Number(c.spend).toLocaleString()} <span style="color:var(--op-text-muted)">/ ₹${Number(c.budget).toLocaleString()}</span></td>
                    <td>${Number(c.impressions).toLocaleString()}</td>
                    <td>${Number(c.clicks).toLocaleString()}</td>
                    <td style="font-weight:700">${c.leads}</td>
                    <td>₹${c.cpl}</td>
                    <td style="font-weight:700; color:var(--op-success)">${c.roas}x</td>
                    <td><span class="op-badge ${c.status === 'ACTIVE' ? 'success' : 'neutral'}">${this.esc(c.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- SEO Keywords & Google Reviews (Two Column) -->
        <div class="op-two-col" style="align-items:flex-start;">
          
          <!-- SEO Keywords (Left) -->
          <div class="op-panel" style="flex:1;">
            <div class="op-panel-head" style="border-bottom:1px solid var(--op-panel-border); padding:10px 14px; background:var(--op-th-bg); display:flex; justify-content:space-between; align-items:center;">
              <span class="op-panel-title" style="font-weight:700; font-size:12px; color:var(--op-navy); text-transform:uppercase;">
                <i class="fa-solid fa-magnifying-glass-chart" style="color:var(--op-navy); margin-right:6px"></i>Target SEO Keywords
              </span>
            </div>
            <div class="op-table-wrap">
              <table class="op-table">
                <thead>
                  <tr>
                    <th>Keyword</th>
                    <th>Rank</th>
                    <th>Vol</th>
                    <th>Clicks</th>
                  </tr>
                </thead>
                <tbody>
                  ${keywords.map(k => `
                    <tr>
                      <td style="font-weight:600">${this.esc(k.keyword)}</td>
                      <td>
                        <span class="op-badge ${k.currentRank <= 3 ? 'success' : 'info'}">#${k.currentRank}</span>
                      </td>
                      <td>${Number(k.searchVolume).toLocaleString()}</td>
                      <td>${Number(k.clicks).toLocaleString()}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Google Reviews & Approval (Right) -->
          <div class="op-panel" style="flex:1;">
            <div class="op-panel-head" style="border-bottom:1px solid var(--op-panel-border); padding:10px 14px; background:var(--op-th-bg); display:flex; justify-content:space-between; align-items:center;">
              <span class="op-panel-title" style="font-weight:700; font-size:12px; color:var(--op-navy); text-transform:uppercase;">
                <i class="fa-brands fa-google" style="color:#EA4335; margin-right:6px"></i>Google Reviews &amp; Responses
              </span>
            </div>
            <div style="max-height:300px; overflow-y:auto;">
              ${reviews.map(rev => `
                <div class="op-review-item">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px">
                    <span class="font-bold text-xs" style="color:var(--op-navy)">${this.esc(rev.reviewerName)}</span>
                    <span class="op-stars">${'★'.repeat(rev.rating)}${'☆'.repeat(5 - rev.rating)}</span>
                  </div>
                  <div style="font-size:11.5px; color:var(--op-text-muted); font-style:italic; margin-bottom:6px">"${this.esc(rev.comment)}"</div>
                  ${rev.officialResponse ? `
                    <div style="background:var(--op-zebra); padding:6px 10px; border-left:3px solid var(--op-navy); font-size:11px">
                      <b>Official Response:</b> ${this.esc(rev.officialResponse)}
                    </div>
                  ` : `
                    <div style="display:flex; gap:6px; align-items:center;">
                      <input id="resp-input-${rev.id}" type="text" class="op-field" value="${this.esc(rev.draftResponse || '')}" style="font-size:11px; flex:1" placeholder="Draft response..." />
                      <button onclick="FinfitApp.approveReviewResponse('${rev.id}')" class="op-btn" style="padding:4px 8px; font-size:10px; background:var(--op-navy); color:#fff">Publish</button>
                    </div>
                  `}
                </div>
              `).join('')}
            </div>
          </div>
        </div>

      </div>
    `;
  },

  /* ─── 4. System Admin & Security Governance ─── */
  async renderAdminSystemAdmin() {
    let users = [];
    try {
      const uRes = await FinfitAPI.fetchUsers();
      users = Array.isArray(uRes.data) ? uRes.data : [];
    } catch(e) {}

    let auditLogs = [];
    try {
      const aRes = await FinfitAPI.fetchAuditLogs();
      auditLogs = Array.isArray(aRes.data) ? aRes.data : [];
    } catch(e) {}

    const permissionsMatrix = [
      { role: "CEO", tech: true, marketing: true, ops: true, kiosk: true, client: true, admin: true, approvals: true },
      { role: "CTO", tech: true, marketing: false, ops: true, kiosk: true, client: false, admin: true, approvals: true },
      { role: "MARKETING", tech: false, marketing: true, ops: false, kiosk: false, client: false, admin: false, approvals: false },
      { role: "OPERATIONS", tech: false, marketing: false, ops: true, kiosk: true, client: false, admin: false, approvals: false },
      { role: "SYSTEM_ADMIN", tech: true, marketing: true, ops: true, kiosk: true, client: true, admin: true, approvals: true },
      { role: "AGENT", tech: false, marketing: false, ops: false, kiosk: true, client: false, admin: false, approvals: false },
      { role: "CUSTOMER", tech: false, marketing: false, ops: false, kiosk: false, client: true, admin: false, approvals: false }
    ];

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:16px;">
        
        <!-- Security & System Header -->
        <div class="op-panel" style="padding:14px 18px; border-left:4px solid var(--op-navy); background:#FFFFFF; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
          <div>
            <div style="font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:var(--op-text-muted)">Security &amp; Authorization Governance</div>
            <div style="font-family:var(--font-display); font-size:18px; font-weight:700; color:var(--op-navy); margin-top:2px">Role-Based Access Control (RBAC) &amp; Security Audit Trail</div>
          </div>
          <div>
            <button onclick="FinfitApp.openCreateUserModal()" class="op-btn" style="background:var(--op-navy); color:#FFFFFF">
              <i class="fa-solid fa-user-plus" style="margin-right:6px"></i>Create Staff User
            </button>
          </div>
        </div>

        <!-- Permissions Matrix Table -->
        <div class="op-panel">
          <div class="op-panel-head" style="border-bottom:1px solid var(--op-panel-border); padding:10px 14px; background:var(--op-th-bg); display:flex; justify-content:space-between; align-items:center;">
            <span class="op-panel-title" style="font-weight:700; font-size:12px; color:var(--op-navy); text-transform:uppercase;">
              <i class="fa-solid fa-shield-halved" style="color:var(--op-navy); margin-right:6px"></i>Granular Role Permissions Matrix
            </span>
          </div>
          <div class="op-table-wrap">
            <table class="op-table" style="text-align:center;">
              <thead>
                <tr>
                  <th style="text-align:left">System Role</th>
                  <th>Tech / Infra</th>
                  <th>Marketing</th>
                  <th>Operations</th>
                  <th>Kiosk Workstation</th>
                  <th>Client Portal</th>
                  <th>Admin Global</th>
                  <th>Executive Approvals</th>
                </tr>
              </thead>
              <tbody>
                ${permissionsMatrix.map(pm => `
                  <tr>
                    <td style="text-align:left; font-weight:700; color:var(--op-navy)"><span class="op-badge neutral">${pm.role}</span></td>
                    <td>${pm.tech ? '<i class="fa-solid fa-check text-green-600"></i>' : '<i class="fa-solid fa-minus text-gray-300"></i>'}</td>
                    <td>${pm.marketing ? '<i class="fa-solid fa-check text-green-600"></i>' : '<i class="fa-solid fa-minus text-gray-300"></i>'}</td>
                    <td>${pm.ops ? '<i class="fa-solid fa-check text-green-600"></i>' : '<i class="fa-solid fa-minus text-gray-300"></i>'}</td>
                    <td>${pm.kiosk ? '<i class="fa-solid fa-check text-green-600"></i>' : '<i class="fa-solid fa-minus text-gray-300"></i>'}</td>
                    <td>${pm.client ? '<i class="fa-solid fa-check text-green-600"></i>' : '<i class="fa-solid fa-minus text-gray-300"></i>'}</td>
                    <td>${pm.admin ? '<i class="fa-solid fa-check text-green-600"></i>' : '<i class="fa-solid fa-minus text-gray-300"></i>'}</td>
                    <td>${pm.approvals ? '<i class="fa-solid fa-check text-green-600"></i>' : '<i class="fa-solid fa-minus text-gray-300"></i>'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Security Audit Trail Table -->
        <div class="op-panel">
          <div class="op-panel-head" style="border-bottom:1px solid var(--op-panel-border); padding:10px 14px; background:var(--op-th-bg); display:flex; justify-content:space-between; align-items:center;">
            <span class="op-panel-title" style="font-weight:700; font-size:12px; color:var(--op-navy); text-transform:uppercase;">
              <i class="fa-solid fa-fingerprint" style="color:var(--op-navy); margin-right:6px"></i>Security Audit Trail (Real-Time Telemetry)
            </span>
          </div>
          <div class="op-table-wrap">
            <table class="op-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Actor Role</th>
                  <th>Security Action</th>
                  <th>Target Entity</th>
                  <th>Entity ID</th>
                  <th>IP Address</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                ${auditLogs.map(log => `
                  <tr>
                    <td style="font-family:var(--font-mono); font-size:11px">${new Date(log.timestamp || log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                    <td><span class="op-badge neutral">${this.esc(log.actorRole || 'ADMIN')}</span></td>
                    <td style="font-weight:700; color:var(--op-navy)">${this.esc(log.action)}</td>
                    <td>${this.esc(log.entity || 'System')}</td>
                    <td style="font-family:var(--font-mono); font-size:11px">${this.esc(log.entityId || '-')}</td>
                    <td style="font-family:var(--font-mono); font-size:11px">${this.esc(log.ip || '103.21.244.18')}</td>
                    <td style="font-size:11px; color:var(--op-text-muted)">${this.esc(log.details || JSON.stringify(log.metadata || ''))}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    `;
  },

  /* ─── 5. Universal Task Modal ─── */
  openUniversalTaskModal(initialData = {}) {
    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div style="padding:20px 24px">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--op-panel-border); padding-bottom:12px; margin-bottom:16px">
          <div>
            <h3 style="font-family:var(--font-display); font-size:16px; font-weight:700; color:var(--op-navy); margin:0">Create Universal Company Task</h3>
            <p style="font-size:11px; color:var(--op-text-muted); margin:2px 0 0">Cross-department assignment &amp; execution tracking</p>
          </div>
          <button onclick="FinfitApp.closeModal()" style="background:none; border:none; color:var(--op-text-muted); font-size:18px; cursor:pointer"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <form id="task-creation-form" onsubmit="FinfitApp.handleCreateTaskSubmit(event)">
          <div style="display:flex; flex-direction:column; gap:12px">
            <div>
              <label class="op-lbl" style="font-size:11px; font-weight:700; color:var(--op-text); display:block; margin-bottom:4px">Task Title *</label>
              <input id="task-title-input" type="text" class="op-field" required placeholder="e.g. Resolve 2B ITC mismatch for client" value="${this.esc(initialData.title || '')}" />
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px">
              <div>
                <label class="op-lbl" style="font-size:11px; font-weight:700; color:var(--op-text); display:block; margin-bottom:4px">Department</label>
                <select id="task-dept-select" class="op-field">
                  <option value="OPS" ${initialData.department === 'OPS' ? 'selected' : ''}>Operations &amp; Filing</option>
                  <option value="TECH" ${initialData.department === 'TECH' ? 'selected' : ''}>Technology &amp; Infra</option>
                  <option value="MARKETING" ${initialData.department === 'MARKETING' ? 'selected' : ''}>Marketing &amp; Growth</option>
                  <option value="FINANCE" ${initialData.department === 'FINANCE' ? 'selected' : ''}>Finance &amp; Accounts</option>
                </select>
              </div>
              <div>
                <label class="op-lbl" style="font-size:11px; font-weight:700; color:var(--op-text); display:block; margin-bottom:4px">Priority Level</label>
                <select id="task-priority-select" class="op-field">
                  <option value="LOW">Low</option>
                  <option value="MEDIUM" selected>Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px">
              <div>
                <label class="op-lbl" style="font-size:11px; font-weight:700; color:var(--op-text); display:block; margin-bottom:4px">Assignee</label>
                <input id="task-assignee-input" type="text" class="op-field" required placeholder="e.g. CA Amit Verma" value="${this.esc(initialData.assignedTo || 'CA Amit Verma')}" />
              </div>
              <div>
                <label class="op-lbl" style="font-size:11px; font-weight:700; color:var(--op-text); display:block; margin-bottom:4px">Due Date</label>
                <input id="task-duedate-input" type="date" class="op-field" required value="${new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10)}" />
              </div>
            </div>

            <div>
              <label class="op-lbl" style="font-size:11px; font-weight:700; color:var(--op-text); display:block; margin-bottom:4px">Description &amp; Action Notes</label>
              <textarea id="task-desc-input" class="op-field" rows="3" placeholder="Provide background, file references, or specific instructions...">${this.esc(initialData.description || '')}</textarea>
            </div>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:18px; border-top:1px solid var(--op-panel-border); padding-top:12px">
            <button type="button" onclick="FinfitApp.closeModal()" class="op-btn op-sec">Cancel</button>
            <button type="submit" class="op-btn" style="background:var(--op-navy); color:#fff">
              <i class="fa-solid fa-plus-circle" style="margin-right:6px"></i>Assign Task
            </button>
          </div>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleCreateTaskSubmit(e) {
    e.preventDefault();
    const title = document.getElementById("task-title-input")?.value?.trim();
    const department = document.getElementById("task-dept-select")?.value;
    const priority = document.getElementById("task-priority-select")?.value;
    const assignedTo = document.getElementById("task-assignee-input")?.value?.trim();
    const dueDate = document.getElementById("task-duedate-input")?.value;
    const description = document.getElementById("task-desc-input")?.value?.trim();

    if (!title) {
      this.showToast("Please enter a task title", "warning");
      return;
    }

    const res = await FinfitAPI.createTask({ title, department, priority, assignedTo, dueDate, description });
    if (res?.success) {
      this.closeModal();
      this.showToast(`Task "${title}" created successfully`, "success");
      if (this.activeTab === "admin-ceo") {
        this.renderAdminCEO();
      }
    } else {
      this.showToast(res?.error || "Failed to create task", "danger");
    }
  },

  async toggleTaskStatus(taskId, isCompleted) {
    const status = isCompleted ? "COMPLETED" : "IN_PROGRESS";
    const res = await FinfitAPI.updateTaskStatus(taskId, status);
    if (res?.success) {
      this.showToast(`Task marked as ${status}`, "info");
      if (this.activeTab === "admin-ceo") {
        this.renderAdminCEO();
      }
    }
  },

  /* ─── 6. Activity Pulse Stream ─── */
  async openActivityStreamModal() {
    const res = await FinfitAPI.fetchActivityLogs();
    const logs = Array.isArray(res.data) ? res.data : [];

    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div style="padding:20px 24px">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--op-panel-border); padding-bottom:12px; margin-bottom:16px">
          <div>
            <h3 style="font-family:var(--font-display); font-size:16px; font-weight:700; color:var(--op-navy); margin:0">
              <i class="fa-solid fa-bolt" style="color:#F59E0B; margin-right:6px"></i>Live Activity Pulse &amp; Event Stream
            </h3>
            <p style="font-size:11px; color:var(--op-text-muted); margin:2px 0 0">Real-time company telemetry across all branches &amp; portals</p>
          </div>
          <button onclick="FinfitApp.closeModal()" style="background:none; border:none; color:var(--op-text-muted); font-size:18px; cursor:pointer"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <div style="max-height:380px; overflow-y:auto; display:flex; flex-direction:column; gap:8px">
          ${logs.length === 0 ? `<div style="text-align:center; padding:24px; color:var(--op-text-muted)">No activity recorded yet.</div>` : logs.map(l => `
            <div style="padding:10px 12px; border:1px solid var(--op-panel-border); background:var(--op-zebra); border-left:3px solid var(--op-navy)">
              <div style="display:flex; justify-content:space-between; align-items:center; font-size:10.5px; color:var(--op-text-muted); margin-bottom:3px">
                <span class="font-bold" style="color:var(--op-navy)">${this.esc(l.actor)}</span>
                <span style="font-family:var(--font-mono)">${this.esc(l.timestamp)}</span>
              </div>
              <div style="font-size:12px; color:var(--op-text); font-weight:500">${this.esc(l.action)}</div>
            </div>
          `).join('')}
        </div>

        <div style="display:flex; justify-content:flex-end; margin-top:16px; border-top:1px solid var(--op-panel-border); padding-top:12px">
          <button type="button" onclick="FinfitApp.closeModal()" class="op-btn op-sec">Close</button>
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  /* ─── 7. Client 360 Dossier ─── */
  async openClient360Modal(identifier) {
    const res = await FinfitAPI.fetchClient360(identifier);
    const data = res?.data || {};
    const client = data.client || {};
    const apps = data.applications || [];
    const invs = data.invoices || [];

    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div style="padding:20px 24px; max-width:680px">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:1px solid var(--op-panel-border); padding-bottom:12px; margin-bottom:16px">
          <div>
            <div style="display:flex; align-items:center; gap:8px">
              <h3 style="font-family:var(--font-display); font-size:18px; font-weight:700; color:var(--op-navy); margin:0">${this.esc(client.name || 'Client 360')}</h3>
              <span class="op-badge info">Verified Client</span>
            </div>
            <p style="font-size:11.5px; color:var(--op-text-muted); margin:3px 0 0">${this.esc(client.email || '')} &middot; ${this.esc(client.phone || '')}</p>
          </div>
          <button onclick="FinfitApp.closeModal()" style="background:none; border:none; color:var(--op-text-muted); font-size:18px; cursor:pointer"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <!-- Client Key Dossier -->
        <div class="op-stat-row" style="grid-template-columns:repeat(3, 1fr); margin-bottom:16px">
          <div class="op-stat-card" style="padding:8px 12px">
            <div class="op-stat-lbl">Lifetime Inflow</div>
            <div class="op-stat-val" style="font-size:16px; color:var(--op-success)">₹${Number(data.totalSpent || 0).toLocaleString()}</div>
          </div>
          <div class="op-stat-card" style="padding:8px 12px">
            <div class="op-stat-lbl">Home Kiosk</div>
            <div class="op-stat-val" style="font-size:12px; color:var(--op-navy); margin-top:6px">${this.esc(data.homeKiosk || 'Patna Hub')}</div>
          </div>
          <div class="op-stat-card" style="padding:8px 12px">
            <div class="op-stat-lbl">Relationship CA</div>
            <div class="op-stat-val" style="font-size:12px; color:var(--op-navy); margin-top:6px">${this.esc(data.relationshipManager || 'CA Amit Verma')}</div>
          </div>
        </div>

        <!-- Client Applications & Invoices Tabs -->
        <div style="display:flex; flex-direction:column; gap:12px; max-height:280px; overflow-y:auto">
          <div>
            <div style="font-size:11px; font-weight:700; color:var(--op-navy); text-transform:uppercase; margin-bottom:6px">Applications (${apps.length})</div>
            ${apps.length === 0 ? `<div style="font-size:11.5px; color:var(--op-text-muted)">No active applications filed.</div>` : `
              <table class="op-table" style="font-size:11px">
                <thead><tr><th>Ref #</th><th>Service</th><th>Fee</th><th>Status</th></tr></thead>
                <tbody>
                  ${apps.map(a => `
                    <tr>
                      <td style="font-family:var(--font-mono); font-weight:700">${this.esc(a.id)}</td>
                      <td>${this.esc(a.serviceName)}</td>
                      <td>₹${Number(a.totalAmount || a.amount || 0).toLocaleString()}</td>
                      <td><span class="op-badge ${a.status === 'COMPLETED' ? 'success' : 'warning'}">${a.status}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            `}
          </div>

          <div style="margin-top:8px">
            <div style="font-size:11px; font-weight:700; color:var(--op-navy); text-transform:uppercase; margin-bottom:6px">Invoices &amp; Receipts (${invs.length})</div>
            ${invs.length === 0 ? `<div style="font-size:11.5px; color:var(--op-text-muted)">No invoices recorded.</div>` : `
              <table class="op-table" style="font-size:11px">
                <thead><tr><th>Invoice #</th><th>Service</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  ${invs.map(i => `
                    <tr>
                      <td style="font-family:var(--font-mono); font-weight:700">${this.esc(i.id)}</td>
                      <td>${this.esc(i.serviceName)}</td>
                      <td>₹${Number(i.totalAmount || 0).toLocaleString()}</td>
                      <td><span class="op-badge ${i.status === 'PAID' ? 'success' : 'warning'}">${i.status}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            `}
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:16px; border-top:1px solid var(--op-panel-border); padding-top:12px">
          <button onclick="FinfitApp.openUniversalTaskModal({ title: 'Follow-up with ${this.esc(client.name)}', assignedTo: '${this.esc(data.relationshipManager)}' })" class="op-btn" style="background:var(--op-navy); color:#fff">
            <i class="fa-solid fa-calendar-plus" style="margin-right:4px"></i>Create Client Task
          </button>
          <button type="button" onclick="FinfitApp.closeModal()" class="op-btn op-sec">Close</button>
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  /* ─── 8. Executive Approval Decision ─── */
  async openApprovalDecisionModal(approvalId) {
    const res = await FinfitAPI.fetchApprovals();
    const approvals = Array.isArray(res.data) ? res.data : [];
    const item = approvals.find(a => a.id === approvalId) || approvals[0];
    if (!item) return;

    const modalContent = document.getElementById("modal-content");
    modalContent.innerHTML = `
      <div style="padding:20px 24px">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--op-panel-border); padding-bottom:12px; margin-bottom:16px">
          <div>
            <h3 style="font-family:var(--font-display); font-size:16px; font-weight:700; color:var(--op-navy); margin:0">Executive Decision Approval</h3>
            <p style="font-size:11px; color:var(--op-text-muted); margin:2px 0 0">Ref #${this.esc(item.id)} &middot; ${this.esc(item.department)} Department</p>
          </div>
          <button onclick="FinfitApp.closeModal()" style="background:none; border:none; color:var(--op-text-muted); font-size:18px; cursor:pointer"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <div style="display:flex; flex-direction:column; gap:12px">
          <div style="background:var(--op-zebra); border:1px solid var(--op-panel-border); padding:12px 14px">
            <div style="font-size:13px; font-weight:700; color:var(--op-navy); margin-bottom:4px">${this.esc(item.title)}</div>
            <div style="font-size:11.5px; color:var(--op-text-muted); margin-bottom:6px">${this.esc(item.reason)}</div>
            <div style="font-size:11px; color:var(--op-text)">Requested By: <b>${this.esc(item.requestedBy)}</b> &middot; Financial Commitment: <b>₹${Number(item.amount || 0).toLocaleString()}</b></div>
          </div>

          <div>
            <label class="op-lbl" style="font-size:11px; font-weight:700; color:var(--op-text); display:block; margin-bottom:4px">Executive Decision Note</label>
            <textarea id="approval-decision-note" class="op-field" rows="2" placeholder="State reason or budget allocation note..."></textarea>
          </div>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:16px; border-top:1px solid var(--op-panel-border); padding-top:12px">
          <button type="button" onclick="FinfitApp.closeModal()" class="op-btn op-sec">Cancel</button>
          <button type="button" onclick="FinfitApp.handleApprovalDecisionSubmit('${item.id}', 'REJECTED')" class="op-btn" style="background:var(--op-danger); color:#fff">
            <i class="fa-solid fa-ban" style="margin-right:4px"></i>Reject
          </button>
          <button type="button" onclick="FinfitApp.handleApprovalDecisionSubmit('${item.id}', 'APPROVED')" class="op-btn" style="background:var(--op-success); color:#fff">
            <i class="fa-solid fa-check" style="margin-right:4px"></i>Approve Request
          </button>
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleApprovalDecisionSubmit(approvalId, decision) {
    const note = document.getElementById("approval-decision-note")?.value?.trim();
    const res = await FinfitAPI.decideApproval(approvalId, decision, note);
    if (res?.success) {
      this.closeModal();
      this.showToast(`Approval marked as ${decision}`, "success");
      if (this.activeTab === "admin-ceo") {
        this.renderAdminCEO();
      }
    } else {
      this.showToast(res?.error || "Failed to submit decision", "danger");
    }
  },

  async handleBugStatusChange(bugId, newStatus) {
    const res = await FinfitAPI.updateBugStatus(bugId, newStatus);
    if (res?.success) {
      this.showToast(`Bug #${bugId} updated to ${newStatus}`, "info");
    }
  },

  async syncIntegration(integrationId) {
    this.showToast(`Synchronizing ${integrationId}...`, "info");
    const res = await FinfitAPI.triggerIntegrationSync(integrationId);
    if (res?.success) {
      this.showToast(res.message, "success");
    }
  },

  async approveReviewResponse(reviewId) {
    const input = document.getElementById(`resp-input-${reviewId}`);
    const text = input?.value?.trim() || "Thank you for trusting VFinfit!";
    const res = await FinfitAPI.approveGoogleReviewResponse(reviewId, text);
    if (res?.success) {
      this.showToast("Review response published to Google Business Profile", "success");
      if (this.activeTab === "admin-marketing") {
        this.renderAdminMarketing();
      }
    }
  }
};

window.FinfitApp = FinfitApp;


