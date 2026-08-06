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
    this.checkAuthGuard();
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
      .replace(/'/g, "\\'")
      .replace(/"/g, "&quot;")
      .replace(/\r?\n/g, "\\n")
      .replace(/</g, "\\u003c")
      .replace(/&/g, "\\u0026");
  },

  // Source of truth is the real Supabase session — never a localStorage flag,
  // which anyone can forge from devtools without ever touching Supabase.
  //
  // SECURITY: a prior version of this function fell back to a hardcoded
  // default ADMIN profile ("usr_admin_01" / Alexander Vance) whenever no
  // real session was found — meaning any visitor whose Supabase session
  // check failed or timed out was silently handed full admin access with
  // zero authentication. That is never acceptable: every failure path here
  // MUST fail closed (redirectToLogin() or renderAuthFailure()), never
  // fabricate an identity or a role.
  async checkAuthGuard() {
    if (!window.FinFitAuth) {
      this.redirectToLogin();
      return;
    }

    let session, profile;
    try {
      session = await withTimeout(window.FinFitAuth.getSession(), 8000, "getSession()");
    } catch (err) {
      console.error("checkAuthGuard: getSession stalled:", err);
      document.body.classList.remove("auth-pending");
      this.renderAuthFailure("Couldn't reach the login server. Check your connection and retry.");
      return;
    }
    if (!session) {
      this.redirectToLogin();
      return;
    }

    try {
      profile = await withTimeout(window.FinFitAuth.getCurrentUserProfile(), 8000, "getCurrentUserProfile()");
    } catch (err) {
      console.error("checkAuthGuard: getCurrentUserProfile stalled:", err);
      document.body.classList.remove("auth-pending");
      this.renderAuthFailure("Couldn't reach the login server. Check your connection and retry.");
      return;
    }
    if (!profile) {
      this.redirectToLogin();
      return;
    }

    document.body.classList.remove("auth-pending");
    try {
      await withTimeout(this.linkCustomerRecord(session, profile), 8000, "linkCustomerRecord()");
    } catch (err) {
      // Best-effort by design (see linkCustomerRecord's own try/catch) — a
      // stall here shouldn't block the dashboard from loading, just skip the
      // profile enrichment and continue with what we already have.
      console.warn("checkAuthGuard: linkCustomerRecord stalled, continuing without it:", err);
    }

    // Server-authoritative role resolution. Never trust client localStorage or
    // which login tab was used.
    //
    // Deliberately starts as null, not "CUSTOMER" or "ADMIN". Defaulting to
    // any role meant that a failed lookup silently granted/downgraded
    // privilege — indistinguishable from an auth bypass. Unresolved is an
    // error state, not a role.
    let serverRole = null;
    const sb = window.FinFitAuth && window.FinFitAuth.getClient();

    try {
      if (sb) {
        const { data: dbUser, error: dbErr } = await withTimeout(
          sb.from("user").select("role").eq("id", session.user.id).maybeSingle(),
          8000,
          "role lookup"
        );
        if (dbErr) console.warn("Role lookup via Supabase failed, falling back to /users/me:", dbErr);
        if (dbUser?.role) serverRole = dbUser.role;
      }

      if (!serverRole) {
        // apiCall throws on a denial rather than faking data, so this needs to
        // be inside the try.
        const me = await withTimeout(FinfitAPI.fetchCurrentUser(), 8000, "/users/me");
        if (me?.success && me.data?.role) serverRole = me.data.role;
      }
    } catch (err) {
      console.error("Role resolution failed:", err);
    }

    if (!serverRole) {
      this.renderAuthFailure("We couldn't confirm your account permissions. This is a server or connection problem, not a password problem.");
      return;
    }

    profile.role = serverRole;
    FinfitAPI.setCurrentUser(profile);
    this.authRole = serverRole;
    this.setupRoleSelector(this.authRole);
    this.switchRole(this.authRole, true);

    window.FinFitAuth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") this.redirectToLogin();
    });
  },

  // Shown when authentication succeeded but the account's role could not be
  // resolved. Renders an explicit dead end rather than leaving a blank
  // dashboard with authRole still null (which silently blocks every tab).
  renderAuthFailure(message) {
    document.body.classList.remove("auth-pending");
    const viewContainer = document.getElementById("view-container");
    if (viewContainer) {
      viewContainer.innerHTML = `
        <div class="card-panel p-12 text-center my-8">
          <div class="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
            <i class="fa-solid fa-triangle-exclamation"></i>
          </div>
          <h3 class="text-xl font-bold mb-2">Couldn't Load Your Account</h3>
          <p class="text-secondary max-w-md mx-auto text-sm mb-6">${message}</p>
          <div class="flex gap-3 justify-center">
            <button onclick="window.location.reload()" class="btn btn-primary btn-md">
              <i class="fa-solid fa-rotate-right mr-2"></i> Retry
            </button>
            <button onclick="FinfitApp.handleLogout()" class="btn btn-md">Sign Out</button>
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

    if (role === "ADMIN") {
      roleSelector.disabled = false;
      roleSelector.title = "";
      return;
    }

    // Non-admins get a locked, single-option selector — no other portal
    // is reachable from the UI, and switchRole() rejects it either way.
    [...roleSelector.options].forEach((opt) => {
      if (opt.value !== role) opt.remove();
    });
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
    // authRole is null during boot, and the old guard was `if (this.authRole
    // && ...)` — so a call arriving before checkAuthGuard resolved skipped the
    // check entirely and was treated as authorized. checkAuthGuard sets
    // authRole before it calls this, so the legitimate path is unaffected.
    if (!this.authRole) {
      this.showToast("Not authorized: still verifying your account", "danger");
      return;
    }

    if (this.authRole !== "ADMIN" && role !== this.authRole) {
      const roleSelector = document.getElementById("role-selector");
      if (roleSelector) roleSelector.value = this.authRole;
      this.showToast("Not authorized: only admins can switch portal views", "danger");
      return;
    }

    this.activeRole = role;
    FinfitAPI.setCurrentRole(role);
    // Drives the glass design system's per-panel theme deltas (density,
    // motion, touch-target size) — see css/styles.css `body[data-role=...]`
    // blocks and js/glass.js. AGENT = Kiosk panel, CUSTOMER = Client panel.
    document.body.dataset.role = role;

    const userRoleBadge = document.getElementById("user-role-badge");
    const userNameEl = document.getElementById("user-name-el");
    const userAvatarEl = document.getElementById("user-avatar-el");
    const currentUser = FinfitAPI.getCurrentUser();

    const roleSelector = document.getElementById("role-selector");
    if (roleSelector) roleSelector.value = role;

    if (userRoleBadge) userRoleBadge.innerText = currentUser.email || (role === "ADMIN" ? "admin@finfit.io" : role === "AGENT" ? "kiosk@finfit.io" : "customer@finfit.io");
    if (userNameEl) userNameEl.innerText = currentUser.name;
    this.renderAvatar(userAvatarEl, currentUser);

    if (saveSession) {
      localStorage.setItem("finfit_auth_session", JSON.stringify({
        authenticated: true,
        role: role,
        user: currentUser,
        loginAt: new Date().toISOString()
      }));
    }

    this.renderSidebar();

    if (role === "ADMIN") this.loadTab("admin-overview");
    if (role === "AGENT") this.loadTab("agent-workstation");
    if (role === "CUSTOMER") this.loadTab("customer-portal");

    if (role === "ADMIN") this.refreshAdminNotifications();

    this.showToast(`Switched to ${role} Mode`, "info");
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
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-md overflow-hidden shadow-2xl p-6";

    modalContent.innerHTML = `
      <div class="space-y-5">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <div class="flex items-center gap-2">
            <i class="fa-solid fa-user-gear text-[#5C7FA3]"></i>
            <h3 class="text-base font-bold text-white">User Profile & Account</h3>
          </div>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>

        <div class="flex items-center gap-4 bg-[#171719] p-4 rounded-xl border border-[rgba(255,255,255,0.06)]">
          <div class="relative">
            <div id="profile-avatar-preview" class="w-14 h-14 rounded-full bg-[#5C7FA3]/20 text-[#5C7FA3] font-mono text-xl font-bold flex items-center justify-center border border-[#5C7FA3]/30 overflow-hidden">
              ${avatarInner}
            </div>
            <button type="button" onclick="document.getElementById('profile-avatar-input').click()" title="Change photo"
              class="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white text-[#0A0A0A] flex items-center justify-center border-2 border-[#171719] hover:bg-gray-200 transition">
              <i class="fa-solid fa-camera text-[10px]"></i>
            </button>
            <input type="file" id="profile-avatar-input" accept="image/*" class="hidden" onchange="FinfitApp.handleProfilePictureChange(event)" />
          </div>
          <div>
            <div class="text-base font-bold text-white">${user.name}</div>
            <div class="text-xs text-[#6B6B70]">${user.email}</div>
            <div class="inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-[#5B7553]/20 text-[#6B8560]">
              ${user.role} ACCOUNT
            </div>
          </div>
        </div>

        <form onsubmit="FinfitApp.handleUpdateProfileSubmit(event)" class="space-y-3">
          <div>
            <label class="text-xs text-[#A8A8AD]">Full Name</label>
            <input type="text" id="profile-name" value="${user.name}" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Email Address</label>
            <input type="email" id="profile-email" value="${user.email}" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Phone Number</label>
            <input type="tel" id="profile-phone" value="${user.phone || '+91 9876543210'}" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" required />
          </div>
          
          <div class="pt-2 flex gap-2">
            <button type="submit" class="flex-1 py-2.5 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 transition">
              Save Profile Changes
            </button>
            <button type="button" onclick="FinfitApp.handleLogout()" class="px-4 py-2.5 bg-[#9C4A45]/15 text-[#9C4A45] border border-[#9C4A45]/30 font-bold text-xs rounded-full hover:bg-[#9C4A45]/25 transition">
              Log Out
            </button>
          </div>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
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
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-lg overflow-hidden shadow-2xl p-6";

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
          notifications = dbNotifs.map(n => ({
            title: n.title,
            desc: n.message,
            time: timeAgo(n.created_at),
            rawTime: new Date(n.created_at || Date.now()).getTime(),
            icon: n.type === "TASK_ASSIGNED" ? "fa-list-check" : "fa-bell",
            color: n.type === "TASK_ASSIGNED" ? "text-[#B8863B]" : "text-[#5C7FA3]"
          }));
        }
      } catch (e) {
        console.warn("Could not load notification rows:", e);
      }
    }

    if (this.activeRole === "ADMIN" && this.pendingNotifications.length > 0) {
      const appNotifs = this.pendingNotifications.map(n => ({
        title: "New Service Application",
        desc: `${n.customer?.name || n.customer?.email || "Unknown"} applied for ${n.service?.name || "a service"}.`,
        time: timeAgo(n.createdAt),
        rawTime: new Date(n.createdAt || Date.now()).getTime(),
        icon: "fa-file-circle-plus",
        color: "text-[#5C7FA3]",
      }));
      notifications = [...notifications, ...appNotifs];
    }

    notifications.sort((a, b) => (b.rawTime || 0) - (a.rawTime || 0));

    if (notifications.length === 0) {
      notifications.push({ title: "No pending notifications", desc: "You have no new task assignments or notifications.", time: "", icon: "fa-inbox", color: "text-[#6B6B70]" });
    }

    modalContent.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <div class="flex items-center gap-2">
            <i class="fa-solid fa-bell text-[#B8863B]"></i>
            <h3 class="text-base font-bold text-white">System Notifications</h3>
          </div>
          <div class="flex items-center gap-2">
            <button onclick="FinfitApp.markNotificationsRead()" class="text-xs text-[#5C7FA3] hover:underline font-semibold">Mark all read</button>
            <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white ml-2"><i class="fa-solid fa-xmark text-lg"></i></button>
          </div>
        </div>

        <div class="divide-y divide-[rgba(255,255,255,0.04)] bg-[#171719] rounded-xl border border-[rgba(255,255,255,0.06)] overflow-hidden">
          ${notifications.map(n => `
            <div class="p-3.5 flex items-start gap-3 hover:bg-[#1E1E20] transition">
              <div class="w-8 h-8 rounded-lg bg-[#111113] border border-[rgba(255,255,255,0.06)] flex items-center justify-center flex-shrink-0 mt-0.5">
                <i class="fa-solid ${n.icon} ${n.color} text-xs"></i>
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex justify-between items-center">
                  <div class="text-xs font-bold text-white truncate">${n.title}</div>
                  <span class="text-[10px] text-[#6B6B70]">${n.time}</span>
                </div>
                <p class="text-[11px] text-[#A8A8AD] mt-0.5 leading-snug">${n.desc}</p>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  markNotificationsRead() {
    const badge = document.getElementById("header-notif-badge");
    if (badge) badge.style.display = "none";
    this.showToast("All notifications marked as read", "success");
    this.closeModal();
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
    // MEDIUM 7 FIX: Route guard — enforce authRole against required tab permission
    if (!this.authRole) {
      console.warn("loadTab deferred: authRole not yet resolved");
      return;
    }

    const TAB_ROLES = {
      'admin-overview': ['ADMIN'],
      'admin-requests': ['ADMIN'],
      'admin-request-detail': ['ADMIN'],
      'admin-customers': ['ADMIN'],
      'admin-users': ['ADMIN'],
      'admin-kiosks': ['ADMIN'],
      'admin-services': ['ADMIN'],
      'admin-documents': ['ADMIN'],
      'admin-offers': ['ADMIN'],
      'admin-wallet': ['ADMIN'],
      'agent-workstation': ['AGENT', 'ADMIN'],
      'agent-leads': ['AGENT', 'ADMIN'],
      'agent-new-request': ['AGENT', 'ADMIN'],
      'agent-wallet': ['AGENT', 'ADMIN'],
      'customer-portal': ['CUSTOMER', 'AGENT', 'ADMIN'],
      'customer-requests': ['CUSTOMER', 'AGENT', 'ADMIN'],
      'customer-invoices': ['CUSTOMER', 'AGENT', 'ADMIN'],
      'customer-vault': ['CUSTOMER', 'AGENT', 'ADMIN']
    };

    const allowed = TAB_ROLES[tabId];
    if (allowed && !allowed.includes(this.authRole)) {
      this.showToast("Access Denied: Your account level is not authorized to view this tab.", "danger");
      return;
    }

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

    try {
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
    } catch (err) {
      console.error(`Error loading tab ${tabId}:`, err);
      viewContainer.innerHTML = `
        <div class="card-panel p-12 text-center my-8">
          <div class="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
            <i class="fa-solid fa-triangle-exclamation"></i>
          </div>
          <h3 class="text-xl font-bold mb-2">Unable to Load Tab Data</h3>
          <p class="text-secondary max-w-md mx-auto text-sm mb-6">${err.message || "An unexpected error occurred while fetching information from the server."}</p>
          <button onclick="FinfitApp.loadTab('${tabId}')" class="btn btn-primary btn-md">
            <i class="fa-solid fa-rotate-right mr-2"></i> Retry
          </button>
        </div>
      `;
      this.showToast(`Error loading tab: ${err.message || "Request failed"}`, "danger");
    }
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
            ${Array.from({length: this.getCalendarDaysInMonth()}, (_, i) => {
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
            <span class="text-xs font-bold text-[#6B8560]">▲ 12%</span>
          </div>
        </div>
      </div>

      <div class="grid-row-2">
        <div class="card-panel finbot-card" id="finbot-card">
          <div class="finbot-header">
            <div class="finbot-title-group">
              <i class="fa-solid fa-sparkles text-[#5C7FA3]"></i>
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
            <div class="flex items-center justify-between">
              <label for="finbot-api-url">Server URL</label>
              <button id="finbot-settings-close" title="Close settings" class="text-[#6B6B70] hover:text-white text-xs px-1"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="finbot-settings-row">
              <input id="finbot-api-url" type="url" placeholder="https://finfit-agent.vercel.app" />
              <button id="finbot-api-save">Save</button>
            </div>
          </div>

          <div id="finbot-messages" class="finbot-messages"></div>

          <div id="finbot-chips" class="finbot-chips">
            <button data-q="Give me a quick company overview">Overview</button>
            <button data-q="Which filings are pending or overdue? Who are they for?">Pending filings</button>
            <button data-q="How much payment is due from clients? List the outstanding invoices.">Dues</button>
            <button data-q="Show me the revenue report month by month">Revenue</button>
            <button data-q="How is each employee performing?">Team</button>
          </div>

          <div id="finbot-upload-panel" class="finbot-upload hidden">
            <div class="finbot-upfile">
              <span id="finbot-up-icon"><i class="fa-solid fa-file-pdf"></i></span>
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
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#5B7553" stroke-width="5" stroke-dasharray="50 50" stroke-dashoffset="0"></circle>
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#B8863B" stroke-width="5" stroke-dasharray="50 50" stroke-dashoffset="-50"></circle>
              </svg>
              <div class="donut-center-text"><div class="text-base font-bold text-white font-mono">${data.serviceRequests.total}</div><div class="text-[10px] text-[#6B6B70]">Total</div></div>
            </div>
            <div class="legend-stack">
              <div class="legend-row"><span class="legend-dot" style="background:#5B7553;"></span> Completed (${data.serviceRequests.completed})</div>
              <div class="legend-row"><span class="legend-dot" style="background:#B8863B;"></span> Processing (${data.serviceRequests.processing})</div>
            </div>
          </div>
        </div>

        <div class="card-panel">
          <div class="card-header"><h3 class="card-title">Quick Actions</h3></div>
          <div class="space-y-2">
            <button onclick="FinfitApp.openCreateServiceModal()" class="w-full py-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs font-semibold text-white hover:bg-[#1E1E20] flex items-center justify-center gap-2">
              <i class="fa-solid fa-plus text-[#5C7FA3]"></i> Add New Service
            </button>
            <button onclick="FinfitApp.loadTab('admin-requests')" class="w-full py-2.5 bg-white text-[#0A0A0A] rounded-xl font-bold text-xs hover:bg-gray-200">
              View All Service Requests
            </button>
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
    FinfitAnimations.animateCountUp("hero-revenue-val");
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
            ${customers.map(c => {
              // A customer types their own name and email on the public form,
              // so every one of these is untrusted input. esc() for markup,
              // jsArg() for the onclick arguments.
              const name = c.name || "Unnamed customer";
              const nameHtml = this.esc(name);
              const nameArg = this.jsArg(name);
              const idArg = this.jsArg(c.id);
              const emailArg = this.jsArg(c.email || "");
              const phoneArg = this.jsArg(c.phone || "");
              const initials = name.split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'C';
              return `
              <div class="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-[#171719] transition">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-full bg-[#171719] border border-[rgba(255,255,255,0.06)] text-white flex items-center justify-center font-bold text-xs font-mono overflow-hidden flex-shrink-0">
                    ${c.image
                      ? `<img src="${this.esc(c.image)}" alt="${nameHtml}" class="w-full h-full object-cover" />`
                      : this.esc(initials)
                    }
                  </div>
                  <div>
                    <div class="text-sm font-medium text-white">${nameHtml}</div>
                    <div class="text-xs text-[#6B6B70]">${this.esc(c.email || '—')} • ${this.esc(c.phone || '—')}</div>
                  </div>
                </div>
                <div class="flex items-center gap-3 flex-wrap">
                  <button onclick="FinfitApp.openFullInvoiceGeneratorModal('${idArg}', '${nameArg}', '${emailArg}', '${phoneArg}')" class="px-3.5 py-1.5 bg-[#5B7553]/20 text-[#6B8560] hover:bg-[#5B7553]/30 rounded-lg text-xs font-bold transition">
                    <i class="fa-solid fa-file-invoice mr-1"></i> Generate Invoice
                  </button>
                  <button onclick="FinfitApp.sendInvoiceToClient('${idArg}', '${nameArg}', '${emailArg}', '${phoneArg}')" class="px-3.5 py-1.5 bg-[#5C7FA3]/20 text-[#5C7FA3] hover:bg-[#5C7FA3]/30 rounded-lg text-xs font-bold transition">
                    <i class="fa-solid fa-paper-plane mr-1"></i> Send to Client
                  </button>
                  <button onclick="FinfitApp.openCustomerDocumentsModal('${idArg}', '${nameArg}')" class="px-3.5 py-1.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] text-xs text-white rounded-lg hover:bg-[#1E1E20] transition">
                    <i class="fa-solid fa-folder-open mr-1"></i> View Docs
                  </button>
                  <button onclick="FinfitApp.openCustomerFinanceInfo('${idArg}', '${nameArg}')" title="Total / Paid / Dues" class="w-7 h-7 flex items-center justify-center bg-[#171719] border border-[rgba(255,255,255,0.06)] text-[#A8A8AD] rounded-lg hover:bg-[#1E1E20] hover:text-white transition">
                    <i class="fa-solid fa-circle-info text-xs"></i>
                  </button>
                  <button onclick="FinfitApp.confirmDeleteCustomer('${idArg}', '${nameArg}')" title="Remove Customer" class="w-7 h-7 flex items-center justify-center bg-[#171719] border border-[rgba(255,255,255,0.06)] text-[#A8A8AD] rounded-lg hover:bg-[#9C4A45]/20 hover:text-[#9C4A45] transition">
                    <i class="fa-solid fa-trash-can text-xs"></i>
                  </button>
                </div>
              </div>
            `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  },

  async openCustomerFinanceInfo(customerId, name) {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-xl overflow-hidden shadow-2xl p-6 transition-all duration-300";
    modalContent.innerHTML = `<div class="text-center text-xs text-[#6B6B70] py-8 flex flex-col items-center gap-2"><i class="fa-solid fa-spinner fa-spin text-lg"></i> Loading financial records...</div>`;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");

    let paymentsList = [];
    try {
      const sb = window.FinFitAuth && window.FinFitAuth.getClient();
      if (sb) {
        const { data } = await sb.from("payment")
          .select("*, service_request(service(name))")
          .eq("customerId", customerId)
          .order("createdAt", { ascending: false });
        paymentsList = data || [];
      }
    } catch (err) {
      console.warn("Could not load payment records from Supabase (non-fatal):", err);
    }

    if (!paymentsList.length && window.FinfitAPI && window.FinfitAPI.fetchInvoices) {
      try {
        const res = await window.FinfitAPI.fetchInvoices(customerId);
        if (res && res.success && Array.isArray(res.data)) {
          paymentsList = res.data;
        }
      } catch (e) {
        console.warn("Could not fetch fallback invoices:", e);
      }
    }

    const totalBilled = paymentsList.reduce((s, p) => s + Number(p.totalAmount || p.subtotal || p.amount || 0), 0);
    const totalPaid = paymentsList.filter((p) => {
      const st = String(p.status || "").toUpperCase();
      return st === "COMPLETED" || st === "PAID" || st === "SUCCESS";
    }).reduce((s, p) => s + Number(p.totalAmount || p.subtotal || p.amount || 0), 0);
    const dues = totalBilled - totalPaid;

    this._activeCustomerFinanceData = { customerId, name, paymentsList, totalBilled, totalPaid, dues };

    this.renderCustomerFinanceModal("summary");
  },

  renderCustomerFinanceModal(activeTab = "summary") {
    const data = this._activeCustomerFinanceData;
    if (!data) return;
    const { name, paymentsList, totalBilled, totalPaid, dues } = data;
    const modalContent = document.getElementById("modal-content");

    if (activeTab === "history") {
      modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-3xl overflow-hidden shadow-2xl p-6 transition-all duration-300";
    } else {
      modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-lg overflow-hidden shadow-2xl p-6 transition-all duration-300";
    }

    const historyRowsHtml = paymentsList.length > 0 ? paymentsList.map((p, idx) => {
      const invId = p.invoiceNumber || p.id || `INV-${String(idx + 1).padStart(3, '0')}`;
      const shortId = invId.length > 18 ? invId.slice(0, 10) + "..." : invId;
      const serviceName = p.serviceName || p.service_request?.service?.name || "Financial / Consultancy Service";
      
      const rawDate = p.createdAt || p.issuedDate || p.paidAt || p.updatedAt;
      const formattedDate = rawDate ? new Date(rawDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
      
      const total = Number(p.totalAmount || p.subtotal || p.amount || 0);
      const st = String(p.status || "PENDING").toUpperCase();
      const isPaid = st === "COMPLETED" || st === "PAID" || st === "SUCCESS";
      const dueAmt = isPaid ? 0 : total;

      const statusBadge = isPaid
        ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#5B7553]/15 text-[#6B8560] border border-[#5B7553]/20"><i class="fa-solid fa-circle-check text-[9px] mr-1"></i>PAID</span>`
        : st === "FAILED" || st === "REJECTED"
        ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#9C4A45]/15 text-[#9C4A45] border border-[#9C4A45]/20"><i class="fa-solid fa-circle-xmark text-[9px] mr-1"></i>${st}</span>`
        : `<span class="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#B8863B]/15 text-[#B8863B] border border-[#B8863B]/20"><i class="fa-solid fa-clock text-[9px] mr-1"></i>UNPAID</span>`;

      return `
        <tr class="border-b border-[rgba(255,255,255,0.04)] hover:bg-[#171719] transition-colors text-xs">
          <td class="py-3 px-3 font-mono text-white font-medium" title="${this.esc(invId)}">${this.esc(shortId)}</td>
          <td class="py-3 px-3 text-[#A8A8AD] whitespace-nowrap">${formattedDate}</td>
          <td class="py-3 px-3 text-white max-w-[180px] truncate" title="${this.esc(serviceName)}">${this.esc(serviceName)}</td>
          <td class="py-3 px-3 font-mono font-semibold text-white">₹${total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="py-3 px-3">${statusBadge}</td>
          <td class="py-3 px-3 font-mono font-semibold ${dueAmt > 0 ? 'text-[#9C4A45]' : 'text-[#6B8560]'}">₹${dueAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
      `;
    }).join('') : `
      <tr>
        <td colspan="6" class="text-center py-8 text-xs text-[#6B6B70]">
          <i class="fa-solid fa-receipt text-xl mb-2 block text-[#3A3A3E]"></i>
          No detailed payment or invoice records found for this customer.
        </td>
      </tr>
    `;

    modalContent.innerHTML = `
      <div class="space-y-4">
        <!-- Modal Header -->
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3.5 gap-2 flex-wrap">
          <div class="flex items-center gap-2">
            <h3 class="text-base font-bold text-white">${this.esc(name)}</h3>
            <span class="text-xs text-[#6B6B70]">• Financial Records</span>
          </div>

          <div class="flex items-center gap-3">
            <!-- Tabs Switcher -->
            <div class="flex items-center p-0.5 bg-[#171719] rounded-xl border border-[rgba(255,255,255,0.06)]">
              <button onclick="FinfitApp.renderCustomerFinanceModal('summary')" class="px-3 py-1 text-xs font-semibold rounded-lg transition-all ${activeTab === 'summary' ? 'bg-[#252529] text-white shadow-sm' : 'text-[#8E8E93] hover:text-white'}">
                <i class="fa-solid fa-chart-pie mr-1 text-[10px]"></i> Summary
              </button>
              <button onclick="FinfitApp.renderCustomerFinanceModal('history')" class="px-3 py-1 text-xs font-semibold rounded-lg transition-all ${activeTab === 'history' ? 'bg-[#252529] text-white shadow-sm' : 'text-[#8E8E93] hover:text-white'}">
                <i class="fa-solid fa-receipt mr-1 text-[10px]"></i> More Info
              </button>
            </div>

            <!-- Close Button -->
            <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white transition-colors p-1"><i class="fa-solid fa-xmark text-lg"></i></button>
          </div>
        </div>

        <!-- Tab Content -->
        ${activeTab === 'summary' ? `
          <div class="space-y-3 pt-1">
            <div class="flex justify-between items-center p-3.5 bg-[#171719] rounded-xl border border-[rgba(255,255,255,0.03)]">
              <div class="flex items-center gap-2.5">
                <div class="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center text-xs"><i class="fa-solid fa-file-invoice-dollar"></i></div>
                <span class="text-xs text-[#A8A8AD] font-medium">Total Billed Amount</span>
              </div>
              <span class="text-sm font-bold text-white font-mono">₹${totalBilled.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div class="flex justify-between items-center p-3.5 bg-[#171719] rounded-xl border border-[rgba(255,255,255,0.03)]">
              <div class="flex items-center gap-2.5">
                <div class="w-8 h-8 rounded-lg bg-[#5B7553]/10 text-[#6B8560] flex items-center justify-center text-xs"><i class="fa-solid fa-circle-check"></i></div>
                <span class="text-xs text-[#A8A8AD] font-medium">Paid Amount</span>
              </div>
              <span class="text-sm font-bold text-[#6B8560] font-mono">₹${totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div class="flex justify-between items-center p-3.5 bg-[#171719] rounded-xl border border-[rgba(255,255,255,0.03)]">
              <div class="flex items-center gap-2.5">
                <div class="w-8 h-8 rounded-lg ${dues > 0 ? 'bg-[#9C4A45]/10 text-[#9C4A45]' : 'bg-[#5B7553]/10 text-[#6B8560]'} flex items-center justify-center text-xs"><i class="fa-solid ${dues > 0 ? 'fa-triangle-exclamation' : 'fa-check-double'}"></i></div>
                <span class="text-xs text-[#A8A8AD] font-medium">Outstanding Dues</span>
              </div>
              <span class="text-sm font-bold ${dues > 0 ? 'text-[#9C4A45]' : 'text-[#6B8560]'} font-mono">₹${dues.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>

            <div class="pt-2 text-right">
              <button onclick="FinfitApp.renderCustomerFinanceModal('history')" class="text-xs text-[#5C7FA3] hover:underline inline-flex items-center gap-1 font-medium">
                View detailed payment records & invoices <i class="fa-solid fa-arrow-right text-[10px]"></i>
              </button>
            </div>
          </div>
        ` : `
          <div class="space-y-3">
            <div class="flex justify-between items-center px-1">
              <span class="text-xs text-[#8E8E93]">Full Payment & Invoice History (${paymentsList.length} records)</span>
              <span class="text-xs font-semibold ${dues > 0 ? 'text-[#9C4A45]' : 'text-[#6B8560]'} font-mono">Total Due: ₹${dues.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div class="max-h-[360px] overflow-y-auto rounded-xl border border-[rgba(255,255,255,0.06)] bg-[#141416]">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-[#19191C] border-b border-[rgba(255,255,255,0.06)] text-[11px] text-[#8E8E93] uppercase tracking-wider font-semibold sticky top-0 backdrop-blur-md">
                    <th class="py-2.5 px-3">Invoice / ID</th>
                    <th class="py-2.5 px-3">Issue Date</th>
                    <th class="py-2.5 px-3">Service</th>
                    <th class="py-2.5 px-3">Amount</th>
                    <th class="py-2.5 px-3">Status</th>
                    <th class="py-2.5 px-3">Dues</th>
                  </tr>
                </thead>
                <tbody>
                  ${historyRowsHtml}
                </tbody>
              </table>
            </div>
          </div>
        `}
      </div>
    `;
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
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-md overflow-hidden shadow-2xl p-6 max-h-[90vh] overflow-y-auto";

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
          <div>
            <label class="text-xs text-[#A8A8AD]">Service Chosen</label>
            <select id="cust-service" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 outline-none">
              <option value="">Select later / Not decided</option>
              ${services.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
            </select>
          </div>
          <div class="border-t border-[rgba(255,255,255,0.06)] pt-3">
            <p class="text-xs text-[#A8A8AD] font-bold mb-2">Address Details</p>
            <div class="space-y-3">
              <div>
                <label class="text-xs text-[#A8A8AD]">Area / Locality</label>
                <textarea id="cust-address" rows="2" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="Street, Area"></textarea>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="text-xs text-[#A8A8AD]">City</label>
                  <input type="text" id="cust-city" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="Patna" />
                </div>
                <div>
                  <label class="text-xs text-[#A8A8AD]">PinCode</label>
                  <input type="text" id="cust-pincode" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="800001" />
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="text-xs text-[#A8A8AD]">State Code</label>
                  <input type="text" id="cust-state-code" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="10" />
                </div>
                <div>
                  <label class="text-xs text-[#A8A8AD]">State Name</label>
                  <input type="text" id="cust-state-name" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="Bihar" />
                </div>
              </div>
            </div>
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
    const serviceId = document.getElementById("cust-service").value || null;
    const address = document.getElementById("cust-address").value;
    const city = document.getElementById("cust-city").value;
    const pincode = document.getElementById("cust-pincode").value;
    const stateCode = document.getElementById("cust-state-code").value;
    const stateName = document.getElementById("cust-state-name").value;

    const res = await FinfitAPI.createCustomer({ name, email, phone, referralSource, serviceId, address, city, pincode, stateCode, stateName });
    if (!res.success) {
      this.showToast(`Couldn't add customer: ${res.error || "unknown error"}`, "danger");
      return;
    }
    this.closeModal();
    this.showToast(`Customer ${name} added to directory!`, "success");
    this.renderAdminCustomers();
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
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-2xl overflow-hidden shadow-2xl p-6";

    modalContent.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <div>
            <h3 class="text-base font-bold text-white">${this.esc(customerName)} — Uploaded Documents</h3>
            <p class="text-xs text-[#6B6B70]">Total ${docs.length} document(s) uploaded</p>
          </div>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>

        <form onsubmit="FinfitApp.handleAdminUploadDocument(event, '${this.jsArg(customerId)}')" class="p-3 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl space-y-2.5">
          <div class="text-xs font-bold text-white flex items-center gap-1.5"><i class="fa-solid fa-upload text-[#5C7FA3]"></i> Upload Document on Customer's Behalf</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label class="text-[10px] text-[#A8A8AD]">Document Name</label>
              <input type="text" id="admin-doc-name" class="w-full p-2 bg-[#0A0A0A] border border-[rgba(255,255,255,0.06)] rounded-lg text-xs text-white mt-1" placeholder="e.g. Signed Agreement" required />
            </div>
            <div>
              <label class="text-[10px] text-[#A8A8AD]">For Service Request</label>
              <select id="admin-doc-request" class="w-full p-2 bg-[#0A0A0A] border border-[rgba(255,255,255,0.06)] rounded-lg text-xs text-white mt-1 outline-none">
                ${requests.length === 0
                  ? `<option value="__general__">General (no specific service yet)</option>`
                  : requests.map(r => `<option value="${r.id}">${r.service?.name || 'Service'} — ${new Date(r.createdAt).toLocaleDateString()}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label class="text-[10px] text-[#A8A8AD]">File</label>
            <input type="file" id="admin-doc-file" class="w-full p-1.5 bg-[#0A0A0A] border border-[rgba(255,255,255,0.06)] rounded-lg text-xs text-white mt-1" required />
          </div>
          <button type="submit" id="admin-doc-submit-btn" class="w-full py-2 bg-white text-[#0A0A0A] font-bold text-xs rounded-lg hover:bg-gray-200 transition">Upload Document</button>
        </form>

        ${docsRes.error ? `
          <div class="p-4 text-xs text-[#9C4A45] bg-[#9C4A45]/10 border border-[#9C4A45]/20 rounded-xl">
            <i class="fa-solid fa-triangle-exclamation mr-1"></i>
            Couldn't load this customer's stored documents: ${docsRes.error}
            <div class="text-[#A8A8AD] mt-1">Anything listed below may be incomplete.</div>
          </div>
        ` : ''}

        ${docs.length === 0 ? `
          <div class="p-8 text-center text-xs text-[#6B6B70]">${docsRes.error ? 'No documents could be listed.' : 'No documents uploaded for this customer yet.'}</div>
        ` : `
          <div class="divide-y divide-[rgba(255,255,255,0.04)] bg-[#171719] rounded-xl border border-[rgba(255,255,255,0.06)] overflow-hidden">
            ${docs.map(d => {
              const name = d.displayName || d.documentTypeName || 'Client_Document.pdf';
              const nameArg = this.jsArg(name);
              const fileUrlArg = this.jsArg(d.fileUrl || '');
              const docId = d.id || ('doc_' + Date.now());
              const docIdArg = this.jsArg(docId);
              return `
                <div class="p-4 flex items-center justify-between hover:bg-[#1E1E20] transition">
                  <div class="flex items-center gap-3 min-w-0 flex-1 mr-4">
                    <div class="w-9 h-9 rounded-xl bg-[#5C7FA3]/15 text-[#5C7FA3] flex-shrink-0 flex items-center justify-center font-bold text-sm">
                      <i class="fa-solid ${name.match(/\.(png|jpg|jpeg|gif|webp|svg)/i) || (d.fileUrl || '').includes('image') ? 'fa-file-image' : 'fa-file-pdf'}"></i>
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-2">
                        <span id="doc-name-text-${this.esc(docId)}" class="text-sm font-bold text-white truncate">${this.esc(name)}</span>
                        <button onclick="FinfitApp.promptRenameDocument('${docIdArg}', '${nameArg}')" class="text-[#6B6B70] hover:text-[#5C7FA3] text-xs p-1" title="Rename Document">
                          <i class="fa-solid fa-pen"></i>
                        </button>
                      </div>
                      <div class="text-xs text-[#6B6B70] truncate">${this.esc(d.serviceName || 'Uploaded File')} ${d.requestId ? '• Application #' + this.esc(d.requestId) : ''}</div>
                    </div>
                  </div>
                  <div class="flex items-center gap-2 flex-shrink-0">
                    <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold ${d.status === 'APPROVED' ? 'bg-[#5B7553]/20 text-[#6B8560]' : 'bg-[#B8863B]/20 text-[#B8863B]'}">
                      ${this.esc(d.status || 'SUBMITTED')}
                    </span>
                    <button onclick="FinfitApp.promptRenameDocument('${docIdArg}', '${nameArg}')" class="px-2.5 py-1.5 bg-[#171719] text-[#5C7FA3] hover:bg-[#1E1E20] border border-[rgba(255,255,255,0.06)] rounded-lg text-xs font-bold transition flex items-center gap-1">
                      <i class="fa-solid fa-pen text-[10px]"></i> Rename
                    </button>
                    <button onclick="FinfitApp.previewDocumentFile('${nameArg}', '${fileUrlArg}', '${docIdArg}')" class="px-3.5 py-1.5 bg-white text-[#0A0A0A] font-bold text-xs rounded-lg hover:bg-gray-200 transition flex items-center gap-1.5">
                      <i class="fa-solid fa-eye"></i> View
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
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
      submitBtn.disabled = false;
      submitBtn.innerText = "Upload Document";
      return;
    }

    this.showToast(`"${docName}" uploaded for ${this.currentDocModalCustomerName}`, "success");
    this.openCustomerDocumentsModal(customerId, this.currentDocModalCustomerName);
  },

  async previewDocumentFile(fileName, fileUrl, docId = null) {
    if (fileUrl && !/^(https?:|blob:|data:)/.test(fileUrl)) {
      const sb = window.FinFitAuth && window.FinFitAuth.getClient();
      if (sb) {
        const { data, error } = await sb.storage.from("documents").createSignedUrl(fileUrl, 300);
        if (!error && data) fileUrl = data.signedUrl;
      }
    }
    const safeUrl = this.getSafeBlobUrl(fileUrl || "https://example.com/docs/sample_document.pdf");
    const isImage = (fileUrl && fileUrl.includes("image")) || /\.(png|jpg|jpeg|gif|webp|svg)($|\?)/i.test(fileName || "");
    const isPdf = (fileUrl && fileUrl.includes("pdf")) || /\.pdf($|\?)/i.test(fileName || "");

    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-3xl overflow-hidden shadow-2xl p-6";

    const safeNameEsc = (fileName || 'Document Preview').replace(/'/g, "\\'");

    modalContent.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <div class="flex items-center gap-3">
            <i class="fa-solid ${isImage ? 'fa-image text-[#5C7FA3]' : 'fa-file-pdf text-[#B8863B]'} text-lg"></i>
            <div>
              <h3 id="preview-file-title" class="text-base font-bold text-white">${fileName || 'Document Preview'}</h3>
              <p class="text-xs text-[#6B6B70]">${isImage ? 'Image File' : isPdf ? 'PDF Document' : 'Document File'}</p>
            </div>
          </div>
          <div class="flex items-center gap-2">
            ${docId ? `
              <button onclick="FinfitApp.promptRenameDocument('${docId}', '${safeNameEsc}')" class="px-3 py-1.5 bg-[#171719] text-[#5C7FA3] hover:bg-[#1E1E20] border border-[rgba(255,255,255,0.06)] rounded-lg text-xs font-semibold flex items-center gap-1.5 transition">
                <i class="fa-solid fa-pen"></i> Rename
              </button>
            ` : ''}
            <a href="${safeUrl}" download="${fileName || 'document'}" target="_blank" class="px-3 py-1.5 bg-[#171719] text-white hover:bg-[#1E1E20] border border-[rgba(255,255,255,0.06)] rounded-lg text-xs font-semibold flex items-center gap-1.5 transition">
              <i class="fa-solid fa-download"></i> Download
            </a>
            <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white p-1 ml-2"><i class="fa-solid fa-xmark text-lg"></i></button>
          </div>
        </div>

        <div class="bg-[#080808] border border-[rgba(255,255,255,0.06)] rounded-xl min-h-[350px] max-h-[70vh] flex items-center justify-center p-4 overflow-auto">
          ${isImage ? `
            <img src="${safeUrl}" alt="${fileName}" class="max-h-[65vh] max-w-full object-contain rounded-lg shadow-2xl" onerror="this.onerror=null; this.src='https://via.placeholder.com/600x400?text=Document+Image+Not+Available';" />
          ` : isPdf ? `
            <iframe src="${safeUrl}" class="w-full h-[65vh] rounded-lg border-0"></iframe>
          ` : `
            <div class="text-center p-8 space-y-3">
              <i class="fa-solid fa-file-lines text-4xl text-[#5C7FA3]"></i>
              <div class="text-sm font-bold text-white">${fileName}</div>
              <a href="${safeUrl}" download="${fileName}" class="inline-block px-4 py-2 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200">Download File to View</a>
            </div>
          `}
        </div>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  // Same query-param contract openFullInvoiceGeneratorModal always used — factored out so
  // both the visible modal and the background email-snapshot flow build an identical URL.
  // invoice-generator.html itself is never touched.
  async buildInvoiceIframeUrl(customerId, name, email, phone, invNo, today) {
    let amountParams = "";
    let addressParams = "";
    try {
      const sb = window.FinFitAuth && window.FinFitAuth.getClient();
      if (sb) {
        const { data: payments } = await sb.from("payment").select("totalAmount,status").eq("customerId", customerId);
        const totalBilled = (payments || []).reduce((s, p) => s + Number(p.totalAmount || 0), 0);
        const totalPaid = (payments || []).filter((p) => p.status === "COMPLETED").reduce((s, p) => s + Number(p.totalAmount || 0), 0);
        if (totalBilled > 0) amountParams = `&amount=${totalBilled}&paid=${totalPaid}`;

        const { data: cust } = await sb.from("customer").select("address,city,pincode,stateCode,stateName").eq("id", customerId).single();
        if (cust) {
          if (cust.address) addressParams += `&address=${encodeURIComponent(cust.address)}`;
          if (cust.city) addressParams += `&city=${encodeURIComponent(cust.city)}`;
          if (cust.pincode) addressParams += `&pincode=${encodeURIComponent(cust.pincode)}`;
          if (cust.stateCode || cust.stateName) addressParams += `&state=${encodeURIComponent(`${cust.stateCode || ""}/${cust.stateName || ""}`)}`;
        }
      }
    } catch (err) {
      console.warn("Could not load real payment totals / address for invoice prefill (non-fatal):", err);
    }

    return `invoice-generator.html?name=${encodeURIComponent(name)}&email=${encodeURIComponent(email)}&mobile=${encodeURIComponent(phone)}&invNo=${invNo}&invDate=${today}${amountParams}${addressParams}`;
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
      ((location.protocol === "file:" || /^(localhost|127\.|0\.0\.0\.0)/i.test(location.hostname)) ? "http://localhost:3000" : "https://finfit-agent.vercel.app");
    const token = window.FinFitAuth ? await window.FinFitAuth.getAccessToken() : null;

    const res = await fetch(`${apiBase}/api/send-invoice-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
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

    if (subtotal === null) {
      // service_pricing is currently empty, so this is the normal path until
      // prices are seeded. Asking beats inventing a number that gets emailed
      // to a client as a bill.
      const entered = prompt(
        `No price is on file for ${customerName || "this customer"}${serviceName ? ` (${serviceName})` : ""}.\n\n` +
        `Enter the amount to bill, excluding ${Math.round(this.GST_RATE * 100)}% GST:`, "");
      if (entered === null) return null;                      // admin cancelled
      const parsed = Number(String(entered).replace(/[^\d.]/g, ""));
      if (!parsed || parsed <= 0) {
        this.showToast("That isn't a valid amount — nothing was invoiced.", "danger");
        return null;
      }
      subtotal = parsed;
    }

    const taxAmount = Math.round(subtotal * this.GST_RATE * 100) / 100;
    return {
      serviceName: serviceName || "Professional Consultancy & Compliance",
      subtotal,
      taxAmount,
      totalAmount: Math.round((subtotal + taxAmount) * 100) / 100,
    };
  },

  /* resolveInvoiceBasis without the prompt — for callers that must not block on
     a dialog. Returns null when no real amount is on record, and the caller
     leaves the figures unset rather than substituting a placeholder. */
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
    const today = new Date().toISOString().split("T")[0];
    const invNo = `INV-2026-${Math.floor(100 + Math.random() * 900)}`;

    const basis = await this.resolveInvoiceBasis(customerId, name);
    if (!basis) return;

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

    // A failed panel record must not silently swallow the email too — that is one
    // action to the user ("send this invoice to the client"), and the PDF below is
    // built from the customer's real billed totals either way.
    if (res.success) {
      this.showToast(`Invoice ${res.data?.id || invNo} sent to ${name}! Displayed in Client Panel.`, "success");
    } else {
      this.showToast(`Invoice record failed to save (${res.error || "unknown error"}) — still trying to email the PDF.`, "danger");
    }

    if (!email) {
      this.showToast(`${name} has no email address on file, so nothing could be emailed.`, "danger");
      return;
    }
    this.showToast("Emailing invoice PDF to client...", "info");
    let hiddenIframe;
    try {
      const iframeUrl = await this.buildInvoiceIframeUrl(customerId, name, email, phone, invNo, today);
      hiddenIframe = document.createElement("iframe");
      hiddenIframe.style.cssText = "position:absolute; left:-9999px; top:0; width:1400px; height:1600px; border:none;";
      hiddenIframe.src = iframeUrl;
      document.body.appendChild(hiddenIframe);

      await new Promise((resolve, reject) => {
        hiddenIframe.onload = resolve;
        hiddenIframe.onerror = () => reject(new Error("Invoice failed to render"));
      });
      // Give the invoice page's own scripts a moment to finish drawing (QR code, totals) after load.
      await new Promise((r) => setTimeout(r, 600));

      const pdfBase64 = await this.snapshotIframeToPdfBase64(hiddenIframe.contentDocument);
      const emailRes = await this.emailInvoicePdf({ to: email, customerName: name, invoiceNo: invNo, pdfBase64 });
      this.showToast(emailRes.emailSent ? `Invoice PDF emailed to ${email}!` : "Invoice PDF ready, but email sending isn't configured yet.", emailRes.emailSent ? "success" : "danger");
    } catch (err) {
      console.error("emailInvoicePdf failed:", err);
      this.showToast(`Couldn't email the invoice PDF: ${err.message}`, "danger");
    } finally {
      if (hiddenIframe) hiddenIframe.remove();
    }
  },

  /* Launches static invoice-generator.html directly in an iframe pre-filled with customer props
     and, where available, the customer's real billed/paid totals from the `payment` table — so
     the invoice (and its payment QR) reflects what's actually owed instead of a placeholder. */
  async openFullInvoiceGeneratorModal(customerId, name, email, phone) {
    const today = new Date().toISOString().split("T")[0];
    const invNo = `INV-2026-${Math.floor(100 + Math.random() * 900)}`;

    const modalBackdrop = document.getElementById("modal-backdrop");
    const modalContent = document.getElementById("modal-content");

    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-6xl overflow-hidden shadow-2xl my-2";

    const iframeUrl = await this.buildInvoiceIframeUrl(customerId, name, email, phone, invNo, today);

    // Auto-save the invoice record for the customer portal. This writes the same
    // real `payment` row FinBot's "mark payment received" later looks for, so the
    // separate createRealPaymentForInvoice() call that used to follow is gone —
    // running both un-awaited raced each other into duplicate payment rows.
    // Best-effort: must never block the invoice iframe from opening.
    try {
      // Same rule as sendInvoiceToClient: bill what the customer actually owes,
      // never the pasted 1499 / 269.82 / 1768.82. Opening the generator must
      // still work if no amount can be resolved, so a null basis just skips the
      // pre-saved record rather than blocking the modal — the admin can fill the
      // figures in on the invoice sheet itself.
      const basis = await this.resolveInvoiceBasisQuiet(customerId);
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

    modalContent.innerHTML = `
      <div class="relative w-full h-[90vh] bg-[#111113]">
        <div class="absolute top-2 right-4 z-50 flex items-center gap-2">
          <button onclick="FinfitApp.sendInvoiceToClient('${this.jsArg(customerId)}', '${this.jsArg(name)}', '${this.jsArg(email)}', '${this.jsArg(phone)}'); FinfitApp.closeModal();" class="px-3 py-1.5 bg-[#5B7553] text-white text-xs font-bold rounded-lg hover:bg-[#009E63] transition shadow-md flex items-center gap-1">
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

  async openViewInvoiceModal(invoiceId) {
    const res = await FinfitAPI.fetchInvoices();
    const inv = (res.data || []).find(i => i.id === invoiceId) || (res.data || [])[0];
    if (!inv) {
      this.showToast("No invoice found to display.", "danger");
      return;
    }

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

  async handleUpdateRequestStatus(requestId, newStatus) {
    // apiCall() throws on any non-2xx, and this was the first statement in the
    // function with nothing around it — so whenever the REST backend refused
    // (401/404/500 from finfit-gamma), the whole handler aborted right here.
    // No Supabase write, no email, no re-render: pressing Approve or Reject
    // did visibly nothing. Supabase is the authoritative store for this status,
    // so a REST failure is advisory only.
    try {
      await FinfitAPI.updateRequestStatus(requestId, newStatus);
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
          this.showToast(`Couldn't update request #${(requestId || '').slice(0, 8)}: ${updErr.message}`, "danger");
          return;
        }
        statusPersisted = true;

        const { data: sr } = await sb.from("service_request")
          .select("id, customerId, customer:customerId(id, name, phone, email)")
          .eq("id", requestId)
          .maybeSingle();

        if (sr) {
          clientEmail = sr.customer?.email;
          clientName = sr.customer?.name;
        }

        // Auto-promote client to Customer Directory on Approval
        if (newStatus === "COMPLETED" || newStatus === "APPROVED" || newStatus === "PROCESSING") {
          if (sr && (!sr.customer || !sr.customer.name)) {
            // Auto create customer row
            const cName = sr.customer?.name || "Client";
            const cPhone = sr.customer?.phone || null;
            const cEmail = sr.customer?.email || `client_${requestId.slice(0, 6)}@finfit.in`;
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

    // Fallback: try fetching from requests list if email not resolved yet
    if (!clientEmail) {
      try {
        const reqRes = await FinfitAPI.fetchRequests();
        const requests = Array.isArray(reqRes.data) ? reqRes.data : (reqRes.data?.items || []);
        const target = requests.find(r => r.id === requestId);
        if (target) {
          clientEmail = target.customerEmail || target.customer?.email || target.customer?.user?.email;
          clientName = target.customerName || target.customer?.name || target.customer?.user?.name;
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

    this.renderAdminRequests();
    if (this.activeRole === "AGENT") this.renderAgentWorkstation();
  },

  async renderAdminRequests() {
    const viewContainer = document.getElementById("view-container");
    try {
      const res = await FinfitAPI.fetchRequests();
      const requests = Array.isArray(res.data) ? res.data : (res.data?.items || []);

      if (!requests || requests.length === 0) {
        viewContainer.innerHTML = `
          <div class="space-y-4">
            <div class="flex justify-between items-center">
              <h2 class="text-xl font-medium text-white">All Client Service Applications</h2>
              <span class="text-xs text-[#6B6B70]">Total 0 Requests</span>
            </div>
            
            <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
              <i class="fa-solid fa-folder-open text-3xl mb-2 text-[#3A3A3C] block"></i>
              No service requests yet.
            </div>
          </div>
        `;
        return;
      }

      viewContainer.innerHTML = `
        <div class="space-y-4">
          <div class="flex justify-between items-center">
            <h2 class="text-xl font-medium text-white">All Client Service Applications</h2>
            <span class="text-xs text-[#6B6B70]">Total ${requests.length} Requests</span>
          </div>
          
          <div class="card-panel p-0 overflow-hidden">
            <div>
              ${requests.map(r => {
                const clientName = this.esc(r.customerName || r.customer?.name || r.customer?.user?.name || "Direct Client");
                const clientPhone = this.esc(r.customerPhone || r.customer?.phone || r.customer?.user?.phone || "N/A");
                const serviceName = this.esc(r.serviceName || r.service?.name || "Service Application");
                // No invented price. This fell back to a hardcoded 1500 for any
                // request without a payment row, so 4 of the 8 live requests
                // displayed "₹1,500" as if it were a real billed figure.
                const rawAmount = r.totalAmount ?? r.amount ?? r.payments?.[0]?.totalAmount;
                const amountLabel = (rawAmount === null || rawAmount === undefined || rawAmount === '')
                  ? `<span class="text-[#6B6B70]">Not billed yet</span>`
                  : `₹${Number(rawAmount).toLocaleString()}`;
                const status = this.esc(r.status || "PENDING");
                // The ServiceRequestStatus enum has no APPROVED member — the
                // Approve button writes COMPLETED — so the badge read
                // "COMPLETED" after approving. Show the word the admin pressed.
                const statusLabel = this.esc(
                  status === 'COMPLETED' || status === 'APPROVED' ? 'APPROVED'
                  : status === 'CANCELLED' ? 'REJECTED'
                  : status
                );
                return `
                  <div class="glass-row p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <div class="flex items-center gap-2">
                        <span class="text-xs font-bold text-[#A8A8AD] font-mono">#${this.esc((r.id || '').slice(0, 8))}</span>
                        <span class="text-sm font-semibold text-white">${clientName}</span>
                      </div>
                      <div class="text-xs text-[#5C7FA3] mt-0.5">${serviceName} • <span class="text-[#6B6B70]">Phone: ${clientPhone}</span> • <span class="text-[#6B6B70]">Created ${new Date(r.createdAt || Date.now()).toLocaleDateString()}</span></div>
                    </div>
                    <div class="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                      <span class="glass-pill text-xs px-2.5 py-1 rounded-full font-bold ${status === 'COMPLETED' || status === 'APPROVED' ? 'bg-[#5B7553]/20 text-[#6B8560]' : status === 'REJECTED' || status === 'CANCELLED' ? 'bg-[#9C4A45]/20 text-[#9C4A45]' : 'bg-[#B8863B]/20 text-[#B8863B]'}">
                        ${statusLabel}
                      </span>
                      <span class="text-sm font-bold text-white font-mono">${amountLabel}</span>
                      <div class="flex items-center gap-1.5">
                        ${status !== 'COMPLETED' && status !== 'APPROVED' ? `
                          <button onclick="FinfitApp.handleUpdateRequestStatus('${r.id}', 'COMPLETED')" title="Approve Request" class="glass-action-btn px-3 py-1.5 bg-[#5B7553]/20 text-[#6B8560] hover:bg-[#5B7553]/30 rounded-lg text-xs font-bold transition flex items-center gap-1">
                            <i class="fa-solid fa-check"></i> Approve
                          </button>
                        ` : ''}
                        ${status !== 'REJECTED' ? `
                          <button onclick="FinfitApp.handleUpdateRequestStatus('${r.id}', 'REJECTED')" title="Reject Request" class="glass-action-btn px-3 py-1.5 bg-[#9C4A45]/20 text-[#9C4A45] hover:bg-[#9C4A45]/30 rounded-lg text-xs font-bold transition flex items-center gap-1">
                            <i class="fa-solid fa-xmark"></i> Reject
                          </button>
                        ` : ''}
                        <button onclick="FinfitApp.viewRequestDetail('${r.id}')" class="glass-action-btn glass-action-primary px-3 py-1.5 bg-[#5C7FA3]/20 text-[#5C7FA3] hover:bg-[#5C7FA3]/30 rounded-lg text-xs font-bold transition">
                          Process Request
                        </button>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      console.error("renderAdminRequests failed:", err);
      viewContainer.innerHTML = `
        <div class="space-y-4">
          <div class="flex justify-between items-center">
            <h2 class="text-xl font-medium text-white">All Client Service Applications</h2>
            <span class="text-xs text-[#6B6B70]">Total 0 Requests</span>
          </div>
          <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
            <i class="fa-solid fa-folder-open text-3xl mb-2 text-[#3A3A3C] block"></i>
            No service requests yet.
          </div>
        </div>
      `;
    }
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
                <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-[#171719] text-[#5C7FA3] border border-[rgba(255,255,255,0.06)]">${req.status}</span>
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
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
      const users = Array.isArray(res.data) ? res.data : (res.data?.items || []);

      if (!users || users.length === 0) {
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

            <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
              <i class="fa-solid fa-users-slash text-3xl mb-2 text-[#3A3A3C] block"></i>
              No user accounts found.
            </div>
          </div>
        `;
        return;
      }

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
                    <div class="w-9 h-9 rounded-full bg-[#171719] border border-[rgba(255,255,255,0.06)] text-white flex items-center justify-center font-bold text-xs font-mono overflow-hidden flex-shrink-0">
                      ${u.image
                        ? `<img src="${u.image}" alt="${u.name || 'User'}" class="w-full h-full object-cover" />`
                        : (u.name || 'U').split(' ').map(n=>n[0]).join('')
                      }
                    </div>
                    <div>
                      <div class="text-sm font-semibold text-white">${u.name || 'User'}</div>
                      <div class="text-xs text-[#6B6B70]">${u.email || ''} • ${u.phone || 'N/A'}</div>
                    </div>
                  </div>
                  <div class="flex items-center gap-4">
                    <span class="text-[11px] px-2.5 py-0.5 rounded-full font-bold ${u.role === 'ADMIN' ? 'bg-[#5C7FA3]/20 text-[#5C7FA3]' : u.role === 'AGENT' ? 'bg-[#5B7553]/20 text-[#6B8560]' : 'bg-[#B8863B]/20 text-[#B8863B]'}">
                      ${u.role || 'CUSTOMER'}
                    </span>
                    <select onchange="FinfitApp.handleRoleChange('${u.id}', this.value)" class="bg-[#171719] text-xs text-white border border-[rgba(255,255,255,0.06)] rounded-lg px-2.5 py-1 outline-none cursor-pointer">
                      <option value="ADMIN" ${u.role === 'ADMIN' ? 'selected' : ''}>ADMIN</option>
                      <option value="AGENT" ${u.role === 'AGENT' ? 'selected' : ''}>AGENT</option>
                      <option value="CUSTOMER" ${u.role === 'CUSTOMER' ? 'selected' : ''}>CUSTOMER</option>
                    </select>
                    <button onclick="FinfitApp.handleDeleteUser('${u.id}', '${(u.name || 'User').replace(/'/g, "\\'")}')" title="Delete account" class="w-7 h-7 rounded-lg bg-[#9C4A45]/10 text-[#9C4A45] border border-[#9C4A45]/20 hover:bg-[#9C4A45]/25 transition flex items-center justify-center">
                      <i class="fa-solid fa-trash text-[11px]"></i>
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      console.error("renderAdminUsers failed:", err);
      viewContainer.innerHTML = `
        <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
          <i class="fa-solid fa-triangle-exclamation text-3xl mb-2 text-[#9C4A45] block"></i>
          Could not load user accounts.
        </div>
      `;
    }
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
            <label class="text-xs text-[#A8A8AD]">Temporary Password</label>
            <input type="password" id="usr-password" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="Minimum 8 characters" minlength="8" required />
            <p class="text-[10px] text-[#6B6B70] mt-1">Required — the account is created with this password and the user signs in with it.</p>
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
      const kiosks = Array.isArray(res.data) ? res.data : (res.data?.items || []);

      if (!kiosks || kiosks.length === 0) {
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
            <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
              <i class="fa-solid fa-shop-slash text-3xl mb-2 text-[#3A3A3C] block"></i>
              No kiosks or agent centers registered yet.
            </div>
          </div>
        `;
        return;
      }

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

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${kiosks.map(k => `
              <div class="card-panel p-5 space-y-3 flex flex-col justify-between">
                <div class="space-y-2">
                  <div class="flex justify-between items-start">
                    <div class="flex items-center gap-2.5">
                      <div class="w-8 h-8 rounded-xl bg-[#5B7553]/20 text-[#6B8560] flex items-center justify-center font-bold text-sm"><i class="fa-solid fa-shop"></i></div>
                      <div>
                        <h3 class="text-sm font-bold text-white">${k.agentName || 'Kiosk Center'}</h3>
                        <div class="text-xs text-[#5C7FA3]">${k.city || 'Location'}</div>
                      </div>
                    </div>
                    <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-[#5B7553]/20 text-[#6B8560]">ACTIVE</span>
                  </div>
                  <div class="space-y-1.5 text-xs text-[#A8A8AD] bg-[#171719] p-3 rounded-xl border border-[rgba(255,255,255,0.04)]">
                    ${k.email ? `<div class="flex items-center gap-2 text-white font-medium"><i class="fa-solid fa-envelope text-[#5C7FA3]"></i><span class="font-mono text-xs">${k.email}</span></div>` : ''}
                    ${k.phone ? `<div class="flex items-center gap-2 text-[#A8A8AD]"><i class="fa-solid fa-phone text-[#5B7553]"></i><span class="font-mono text-xs">${k.phone}</span></div>` : ''}
                    <div class="flex items-center gap-2 text-[#6B6B70] ${k.email || k.phone ? 'pt-1 border-t border-[rgba(255,255,255,0.04)]' : ''}">
                      <i class="fa-solid fa-location-dot text-[#5C7FA3]"></i>
                      <span>${k.address || 'Physical Center'}</span>
                    </div>
                  </div>
                </div>
                <div class="flex justify-between items-center pt-2 border-t border-[rgba(255,255,255,0.06)] text-xs text-[#6B6B70]">
                  <span>Clients: <b class="text-white font-mono">${k.customerCount || 0}</b></span>
                  <button onclick="FinfitApp.openEditKioskLocationModal('${k.id}', '${k.agentId}', '${(k.agentName || '').replace(/'/g, "\\'")}', '${(k.city || '').replace(/'/g, "\\'")}', '${(k.address || '').replace(/'/g, "\\'")}', '${k.latitude || ''}', '${k.longitude || ''}')" class="px-2.5 py-1 bg-[#5C7FA3]/10 text-[#5C7FA3] hover:bg-[#5C7FA3]/20 rounded-lg font-semibold text-[11px] flex items-center gap-1 transition">
                    <i class="fa-solid fa-location-dot"></i> Set Precise Location
                  </button>
                </div>
                <div class="space-y-1">
                  <div class="text-[10px] text-[#6B6B70] flex items-center gap-1.5">
                    <i class="fa-solid fa-location-crosshairs text-[#5B7553]"></i>
                    Map Location: ${k.address && k.address !== 'Main Location' && k.address !== 'Registered Agent Location' ? k.address : (k.city || 'Kharar, Punjab')}
                  </div>
                  <iframe
                    class="w-full h-40 rounded-xl border border-[rgba(255,255,255,0.06)]"
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade"
                    src="https://www.google.com/maps?q=${encodeURIComponent(k.address && k.address !== 'Main Location' && k.address !== 'Registered Agent Location' ? (k.address + ', ' + (k.city || '')) : (k.lastLoginLat && k.lastLoginLng ? (k.lastLoginLat + ',' + k.lastLoginLng) : (k.city || 'Kharar, Punjab')))}&z=15&output=embed">
                  </iframe>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } catch (err) {
      console.error("renderAdminKiosks failed:", err);
      viewContainer.innerHTML = `
        <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
          <i class="fa-solid fa-triangle-exclamation text-3xl mb-2 text-[#9C4A45] block"></i>
          Could not load kiosks network.
        </div>
      `;
    }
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
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="text-xs text-[#A8A8AD]">Email Address (Login)</label>
              <input type="email" id="ksk-email" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="agent.patna@finfit.in" required />
            </div>
            <div>
              <label class="text-xs text-[#A8A8AD]">Contact Phone Number</label>
              <input type="tel" id="ksk-phone" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="+91 9876543210" required />
            </div>
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">City</label>
            <input type="text" id="ksk-city" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="Patna" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Full Physical Address</label>
            <input type="text" id="ksk-addr" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="Shop #12, Maurya Lok Complex" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Login Password</label>
            <input type="password" id="ksk-password" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="Minimum 8 characters" minlength="8" required />
            <p class="text-[10px] text-[#6B6B70] mt-1">The agent signs in to the Kiosk portal with the email above and this password.</p>
          </div>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 mt-2">Register Kiosk & Login Credentials</button>
        </form>
      </div>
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
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-md overflow-hidden shadow-2xl p-6";

    modalContent.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <div>
            <h3 class="text-base font-bold text-white">Set Precise Location Pin</h3>
            <p class="text-xs text-[#6B6B70]">${agentName || 'Agent Kiosk'}</p>
          </div>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleSaveKioskLocation(event, '${agentId}')" class="space-y-3">
          <div>
            <label class="text-xs text-[#A8A8AD]">City / District</label>
            <input type="text" id="edit-ksk-city" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="e.g. Kharar, Sahibzada Ajit Singh Nagar" value="${currentCity === 'Branch' || currentCity === 'Agent Center' ? 'Kharar, Punjab' : (currentCity || '')}" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Full Street Address / Landmark</label>
            <input type="text" id="edit-ksk-addr" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1" placeholder="e.g. Landran Road, Kharar, Punjab 140301" value="${currentAddr === 'Main Location' || currentAddr === 'Registered Agent Location' ? 'Kharar, Punjab' : (currentAddr || '')}" required />
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="text-xs text-[#A8A8AD]">Latitude</label>
              <input type="text" id="edit-ksk-lat" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 font-mono" placeholder="30.7460" value="${currentLat || ''}" />
            </div>
            <div>
              <label class="text-xs text-[#A8A8AD]">Longitude</label>
              <input type="text" id="edit-ksk-lng" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 font-mono" placeholder="76.6473" value="${currentLng || ''}" />
            </div>
          </div>
          <button type="button" onclick="FinfitApp.detectPreciseGps('${agentId}')" class="w-full py-2 bg-[#5C7FA3]/10 text-[#5C7FA3] hover:bg-[#5C7FA3]/20 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 mt-1">
            <i class="fa-solid fa-location-crosshairs"></i> Detect Hardware GPS
          </button>
          <button type="submit" class="w-full py-3 bg-white text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-gray-200 mt-2">Save Location Pin</button>
        </form>
      </div>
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
      const services = Array.isArray(res.data) ? res.data : (res.data?.items || []);

      if (!services || services.length === 0) {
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
            <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
              <i class="fa-solid fa-concierge-bell text-3xl mb-2 text-[#3A3A3C] block"></i>
              No services added to catalogue yet.
            </div>
          </div>
        `;
        return;
      }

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

          ${this.SERVICE_CATEGORIES.map(cat => {
            const inCat = services.filter(s => (s.category || 'VALUE_ADDED') === cat.key);
            if (inCat.length === 0) return '';
            return `
            <div class="space-y-3">
              <div class="flex items-baseline gap-2">
                <h3 class="text-sm font-bold text-white">${cat.label}</h3>
                <span class="text-xs text-[#6B6B70]">${inCat.length} service${inCat.length === 1 ? '' : 's'}</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                ${inCat.map(s => `
                  <div class="card-panel p-5 space-y-3 flex flex-col justify-between">
                    <div class="space-y-2">
                      <div class="flex justify-between items-start gap-3">
                        <h3 class="text-base font-bold text-white">${this.esc(s.name)}</h3>
                        <span class="text-lg font-bold ${s.price == null ? 'text-[#6B6B70] text-xs font-normal whitespace-nowrap' : 'text-[#5C7FA3]'} font-mono">
                          ${s.price == null ? 'No price set' : '₹' + Number(s.price).toLocaleString()}
                        </span>
                      </div>
                      <p class="text-xs text-[#A8A8AD] line-clamp-2">${this.esc(s.description || 'Professional consultancy service.')}</p>
                    </div>
                    <div class="flex justify-between items-center pt-3 border-t border-[rgba(255,255,255,0.06)]">
                      <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold ${s.isActive !== false ? 'bg-[#5B7553]/20 text-[#6B8560]' : 'bg-[#6B6B70]/20 text-[#6B6B70]'}">
                        ${s.isActive !== false ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                      <span class="text-xs text-[#6B6B70] font-mono">ID: ${this.esc(String(s.id).slice(0, 8))}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>`;
          }).join('')}
        </div>
      `;
    } catch (err) {
      console.error("renderAdminServices failed:", err);
      viewContainer.innerHTML = `
        <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
          <i class="fa-solid fa-triangle-exclamation text-3xl mb-2 text-[#9C4A45] block"></i>
          Could not load services catalogue.
        </div>
      `;
    }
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

    const res = await FinfitAPI.createService({ name, price, description });
    if (!res.success) {
      this.showToast(`Couldn't add service: ${res.error || "unknown error"}`, "danger");
      return;
    }
    this.closeModal();
    this.showToast(`Service "${name}" added to catalogue!`, "success");
    this.renderAdminServices();
  },

  async renderAdminDocuments() {
    const viewContainer = document.getElementById("view-container");
    try {
      const res = await FinfitAPI.fetchDocumentTypes();
      const docTypes = Array.isArray(res.data) ? res.data : (res.data?.items || []);

      if (!docTypes || docTypes.length === 0) {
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
            <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
              <i class="fa-solid fa-folder-closed text-3xl mb-2 text-[#3A3A3C] block"></i>
              No document schemas defined yet.
            </div>
          </div>
        `;
        return;
      }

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
                    <div class="w-9 h-9 rounded-full bg-[#171719] border border-[rgba(255,255,255,0.06)] text-[#5C7FA3] flex items-center justify-center font-bold text-sm">
                      <i class="fa-solid fa-file-contract"></i>
                    </div>
                    <div>
                      <div class="text-sm font-bold text-white">${d.name}</div>
                      <div class="text-xs text-[#6B6B70]">${d.description || 'Client verification document.'}</div>
                    </div>
                  </div>
                  <div class="flex items-center gap-3">
                    <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold ${d.isRequired ? 'bg-[#5B7553]/20 text-[#6B8560]' : 'bg-[#B8863B]/20 text-[#B8863B]'}">
                      ${d.isRequired ? 'MANDATORY' : 'OPTIONAL'}
                    </span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      console.error("renderAdminDocuments failed:", err);
      viewContainer.innerHTML = `
        <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
          <i class="fa-solid fa-triangle-exclamation text-3xl mb-2 text-[#9C4A45] block"></i>
          Could not load document schemas.
        </div>
      `;
    }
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
            <input type="checkbox" id="doc-required" checked class="w-4 h-4 accent-[#5B7553]" />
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

      if (!offers || offers.length === 0) {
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
            <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
              <i class="fa-solid fa-tags text-3xl mb-2 text-[#3A3A3C] block"></i>
              No active coupon codes or offers yet.
            </div>
          </div>
        `;
        return;
      }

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

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${offers.map(o => `
              <div class="card-panel p-5 space-y-3 flex flex-col justify-between">
                <div class="space-y-2">
                  <div class="flex justify-between items-center">
                    <span class="text-sm font-bold text-white font-mono bg-[#171719] px-3 py-1 rounded-lg border border-[rgba(255,255,255,0.06)]">${o.code || 'COUPON'}</span>
                    <span class="text-sm font-bold text-[#6B8560]">${o.discountType === 'PERCENTAGE' ? (o.value || 0) + '%' : '₹' + (o.value || 0)} OFF</span>
                  </div>
                  <p class="text-xs text-[#A8A8AD]">${o.description || 'Special client discount offer.'}</p>
                </div>
                <div class="flex justify-between items-center pt-3 border-t border-[rgba(255,255,255,0.06)] text-xs text-[#6B6B70]">
                  <span>Type: <b class="text-white">${o.discountType || 'FLAT'}</b></span>
                  <span class="px-2 py-0.5 rounded-full ${o.isActive !== false ? 'bg-[#5B7553]/20 text-[#6B8560]' : 'bg-[#6B6B70]/20 text-[#6B6B70]'} font-semibold">
                    ${o.isActive !== false ? 'ACTIVE' : 'EXPIRED'}
                  </span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } catch (err) {
      console.error("renderAdminOffers failed:", err);
      viewContainer.innerHTML = `
        <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
          <i class="fa-solid fa-triangle-exclamation text-3xl mb-2 text-[#9C4A45] block"></i>
          Could not load coupon offers.
        </div>
      `;
    }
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
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

      if (!commissions || commissions.length === 0) {
        viewContainer.innerHTML = `
          <div class="space-y-4">
            <div class="flex justify-between items-center">
              <div>
                <h2 class="text-xl font-medium text-white">Commissions & Payouts</h2>
                <p class="text-xs text-[#6B6B70]">Kiosk agent earnings, referral payouts & approvals</p>
              </div>
              <div class="text-right">
                <div class="text-xs text-[#6B6B70]">Total Logged Commissions</div>
                <div class="text-lg font-bold text-white font-mono">₹0</div>
              </div>
            </div>
            <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
              <i class="fa-solid fa-wallet text-3xl mb-2 text-[#3A3A3C] block"></i>
              No commission records logged yet.
            </div>
          </div>
        `;
        return;
      }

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
                    <div class="text-sm font-bold text-white">Commission #${c.id}</div>
                    <div class="text-xs text-[#6B6B70]">Role: ${c.role || 'PRIMARY'}</div>
                  </div>
                  <div class="flex items-center gap-3">
                    <span class="text-sm font-bold text-white font-mono">₹${(c.amount || 0).toLocaleString()}</span>
                    <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold ${c.status === 'APPROVED' ? 'bg-[#5B7553]/20 text-[#6B8560]' : 'bg-[#B8863B]/20 text-[#B8863B]'}">${c.status || 'PENDING'}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      console.error("renderAdminWallet failed:", err);
      viewContainer.innerHTML = `
        <div class="card-panel p-12 text-center text-[#6B6B70] text-xs">
          <i class="fa-solid fa-triangle-exclamation text-3xl mb-2 text-[#9C4A45] block"></i>
          Could not load commissions data.
        </div>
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

    const totalServiceRequests = requests.length || d.totalServiceRequests || 0;
    const pendingRequests = requests.filter(r => (r.status || "PENDING") === "PENDING").length;
    const approvedRequests = requests.filter(r => r.status === "APPROVED" || r.status === "COMPLETED").length;
    const clientSet = new Set(requests.map(r => r.customerName || r.customerId).filter(Boolean));
    const totalClients = clientSet.size || d.totalClients || 0;

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-5 p-2">
        <div class="card-panel p-5">
          <h2 class="card-title mb-4">Kiosk Workstation</h2>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div class="bg-[#171719] rounded-2xl p-4 border border-[rgba(255,255,255,0.06)]">
              <div class="text-[10px] text-[#6B6B70] uppercase tracking-wider mb-1">Total Clients</div>
              <div class="text-2xl font-bold text-white tabular-nums">${totalClients}</div>
            </div>
            <div class="bg-[#171719] rounded-2xl p-4 border border-[rgba(255,255,255,0.06)]">
              <div class="text-[10px] text-[#6B6B70] uppercase tracking-wider mb-1">Approved</div>
              <div class="text-2xl font-bold text-[#6B8560] tabular-nums">${approvedRequests}</div>
            </div>
            <div class="bg-[#171719] rounded-2xl p-4 border border-[rgba(255,255,255,0.06)]">
              <div class="text-[10px] text-[#6B6B70] uppercase tracking-wider mb-1">Pending</div>
              <div class="text-2xl font-bold text-[#B8863B] tabular-nums">${pendingRequests}</div>
            </div>
            <div class="bg-[#171719] rounded-2xl p-4 border border-[rgba(255,255,255,0.06)]">
              <div class="text-[10px] text-[#6B6B70] uppercase tracking-wider mb-1">Total Requests</div>
              <div class="text-2xl font-bold text-[#5C7FA3] tabular-nums">${totalServiceRequests}</div>
            </div>
          </div>
        </div>

        <div class="card-panel p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="card-title">Recent Service Requests</h2>
            <button onclick="FinfitApp.loadTab('agent-new-request')" class="px-4 py-2 bg-[#5C7FA3] text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-[#7398BE] transition">
              <i class="fa-solid fa-plus mr-1"></i> New Request
            </button>
          </div>
          <div class="space-y-2">
            ${requests.length === 0 ? '<p class="text-[#6B6B70] text-xs py-8 text-center">No service requests yet. Click "+ New Request" to submit one.</p>' :
              requests.map(r => {
                const sName = r.serviceName || r.service?.name || "Service Application";
                const cName = r.customerName || r.customer?.name || r.customer?.user?.name || "Direct Client";
                const amt = Number(r.totalAmount || r.amount || r.payments?.[0]?.totalAmount || 1500);
                const st = r.status || "PENDING";
                return `
                  <div class="flex items-center justify-between p-3 bg-[#171719] rounded-xl border border-[rgba(255,255,255,0.06)] hover:bg-[#1E1E20] transition">
                    <div class="flex items-center gap-3">
                      <div class="w-9 h-9 rounded-full bg-[#5C7FA3]/15 text-[#5C7FA3] flex items-center justify-center text-xs"><i class="fa-solid fa-file-invoice"></i></div>
                      <div>
                        <div class="text-xs font-bold text-white">${sName}</div>
                        <div class="text-[10px] text-[#6B6B70]">${cName} • ₹${amt.toLocaleString()}</div>
                      </div>
                    </div>
                    <span class="px-2.5 py-1 rounded-full text-[10px] font-bold ${st === 'COMPLETED' || st === 'APPROVED' ? 'bg-[#5B7553]/20 text-[#6B8560]' : st === 'REJECTED' || st === 'CANCELLED' ? 'bg-[#9C4A45]/20 text-[#9C4A45]' : 'bg-[#B8863B]/20 text-[#B8863B]'}">${st}</span>
                  </div>
                `;
              }).join("")}
          </div>
        </div>
      </div>
    `;
  },

  async renderAgentLeads() {
    const res = await FinfitAPI.fetchLeads();
    const leads = res.data || [];
    const custRes = await FinfitAPI.fetchCustomers();
    const customers = (custRes.data.items || custRes.data || []);

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-5 p-2">
        <div class="card-panel p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="card-title">Client Pre-Registration</h2>
            <button onclick="FinfitApp.openAddLeadModal()" class="px-4 py-2 bg-[#6B8560] text-white font-bold text-xs rounded-full hover:bg-[#3DA068] transition">
              <i class="fa-solid fa-user-plus mr-1"></i> Add New Lead
            </button>
          </div>

          <div class="space-y-2 mb-6">
            ${leads.length === 0 ? '' : `<div class="text-[10px] text-[#6B6B70] uppercase tracking-wider mb-2">Pending Leads</div>`}
            ${leads.map(l => `
              <div class="flex items-center justify-between p-3 bg-[#171719] rounded-xl border border-[rgba(255,255,255,0.06)]">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-full bg-[#B8863B]/15 text-[#B8863B] flex items-center justify-center text-xs"><i class="fa-solid fa-user-clock"></i></div>
                  <div>
                    <div class="text-xs font-bold text-white">${l.clientName}</div>
                    <div class="text-[10px] text-[#6B6B70]">${l.clientPhone} • ${l.serviceInterest}</div>
                  </div>
                </div>
                <span class="px-2 py-1 rounded-full text-[10px] font-bold bg-[#B8863B]/15 text-[#B8863B]">${l.status}</span>
              </div>
            `).join("")}
          </div>

          <div class="text-[10px] text-[#6B6B70] uppercase tracking-wider mb-2">Registered Clients (${customers.length})</div>
          <div class="space-y-2">
            ${customers.map(c => `
              <div class="flex items-center justify-between p-3 bg-[#171719] rounded-xl border border-[rgba(255,255,255,0.06)]">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-full bg-[#5C7FA3]/15 text-[#5C7FA3] flex items-center justify-center font-mono text-xs font-bold">${(c.name || "??").split(" ").map(n => n[0]).join("").toUpperCase()}</div>
                  <div>
                    <div class="text-xs font-bold text-white">${c.name}</div>
                    <div class="text-[10px] text-[#6B6B70]">${c.email} • ${c.phone}</div>
                  </div>
                </div>
                <span class="px-2 py-1 rounded-full text-[10px] font-bold bg-[#6B8560]/15 text-[#6B8560]">ACTIVE</span>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  },

  openAddLeadModal() {
    const modalContent = document.getElementById("modal-content");
    modalContent.parentElement.className = "bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-[20px] w-full max-w-md overflow-hidden shadow-2xl p-6";
    modalContent.innerHTML = `
      <div class="space-y-4">
        <div class="flex justify-between items-center border-b border-[rgba(255,255,255,0.06)] pb-3">
          <h3 class="text-base font-bold text-white"><i class="fa-solid fa-user-plus text-[#6B8560] mr-2"></i>Register New Client</h3>
          <button onclick="FinfitApp.closeModal()" class="text-[#6B6B70] hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form onsubmit="FinfitApp.handleAddLead(event)" class="space-y-3">
          <div>
            <label class="text-xs text-[#A8A8AD]">Full Name *</label>
            <input type="text" id="lead-name" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 outline-none focus:border-[#5C7FA3]" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Phone Number *</label>
            <input type="tel" id="lead-phone" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 outline-none focus:border-[#5C7FA3]" required />
          </div>
          <div>
            <label class="text-xs text-[#A8A8AD]">Email Address</label>
            <input type="email" id="lead-email" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 outline-none focus:border-[#5C7FA3]" />
          </div>
          <button type="submit" class="w-full py-3 bg-[#6B8560] text-white font-bold text-xs rounded-full hover:bg-[#3DA068] transition">Register Client</button>
        </form>
      </div>
    `;
    document.getElementById("modal-backdrop").classList.remove("opacity-0", "pointer-events-none");
  },

  async handleAddLead(e) {
    e.preventDefault();
    const name = document.getElementById("lead-name").value.trim();
    const phone = document.getElementById("lead-phone").value.trim();
    const email = document.getElementById("lead-email").value.trim();
    if (!name || !phone) return this.showToast("Name and phone are required", "info");
    const res = await FinfitAPI.createCustomer({ name, phone, email: email || `${name.toLowerCase().replace(/\s+/g, ".")}@finfit.io`, referralSource: "AGENT" });
    if (!res.success) {
      this.showToast(`Couldn't register client: ${res.error || "unknown error"}`, "danger");
      return;
    }
    this.closeModal();
    this.showToast(`Client "${name}" registered successfully!`, "success");
    this.loadTab("agent-leads");
  },

  validateFileSize(inputEl, maxKb = 300) {
    if (!inputEl.files || !inputEl.files[0]) return true;
    const file = inputEl.files[0];
    const sizeKb = file.size / 1024;
    if (sizeKb > maxKb) {
      this.showToast(`File "${file.name}" exceeds maximum allowed size of ${maxKb}KB (actual: ${Math.round(sizeKb)}KB). Please select a file under 300KB.`, "danger");
      inputEl.value = "";
      return false;
    }
    this.showToast(`File "${file.name}" (${Math.round(sizeKb)}KB) attached successfully.`, "success");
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

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-5 p-2">
        <div class="card-panel p-5">
          <h2 class="card-title mb-4">Submit Client Application</h2>
          <form onsubmit="FinfitApp.handleSubmitRequest(event)" class="space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="text-xs text-[#A8A8AD]">Client Name *</label>
                <input type="text" id="req-customer-name" value="${defaultName}" placeholder="Enter full name of the client" class="w-full p-3 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 outline-none focus:border-[#5C7FA3]" required />
              </div>
              <div>
                <label class="text-xs text-[#A8A8AD]">Service *</label>
                <select id="req-service" class="w-full p-3 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 outline-none focus:border-[#5C7FA3]" required>
                  <option value="">— Select service —</option>
                  ${services.map(s => `<option value="${s.id}" ${s.id === preselectedServiceId ? 'selected' : ''} data-name="${(s.name || '').replace(/'/g, "\\'")}" data-price="${s.price != null ? s.price : ''}">${s.name} — ${s.price != null ? '₹' + Number(s.price).toLocaleString() : 'No price set'}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="text-xs text-[#A8A8AD]">Client Phone Number</label>
                <input type="tel" id="req-customer-phone" value="${defaultPhone}" placeholder="e.g. +91 9876543210" class="w-full p-3 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 outline-none focus:border-[#5C7FA3]" />
              </div>
              <div>
                <label class="text-xs text-[#A8A8AD]">Client DOB</label>
                <input type="date" id="req-dob" class="w-full p-3 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 outline-none focus:border-[#5C7FA3]" />
              </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="text-xs text-[#A8A8AD]">Upload Aadhaar Document (JPG, PNG or PDF, max 300KB)</label>
                <input type="file" id="req-aadhaar-file" accept=".pdf,.jpg,.jpeg,.png" onchange="FinfitApp.validateFileSize(this, 300)" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#5C7FA3]/20 file:text-[#5C7FA3] hover:file:bg-[#5C7FA3]/30" />
                <p class="text-[10px] text-[#6B6B70] mt-1">Maximum allowed file size: 300KB</p>
              </div>
              <div>
                <label class="text-xs text-[#A8A8AD]">Upload PAN Card Document (JPG, PNG or PDF, max 300KB)</label>
                <input type="file" id="req-pan-file" accept=".pdf,.jpg,.jpeg,.png" onchange="FinfitApp.validateFileSize(this, 300)" class="w-full p-2.5 bg-[#171719] border border-[rgba(255,255,255,0.06)] rounded-xl text-xs text-white mt-1 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#5C7FA3]/20 file:text-[#5C7FA3] hover:file:bg-[#5C7FA3]/30" />
                <p class="text-[10px] text-[#6B6B70] mt-1">Maximum allowed file size: 300KB</p>
              </div>
            </div>
            <div class="pt-2">
              <button type="submit" class="w-full py-3 bg-[#5C7FA3] text-[#0A0A0A] font-bold text-xs rounded-full hover:bg-[#7398BE] transition">
                <i class="fa-solid fa-paper-plane mr-1"></i> Submit Service Request
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  },

  async handleSubmitRequest(e) {
    e.preventDefault();
    const customerName = document.getElementById("req-customer-name").value.trim();
    const serviceSel = document.getElementById("req-service");
    if (!customerName || !serviceSel.value) return this.showToast("Please enter client name and select a service", "info");

    const aadhaarInput = document.getElementById("req-aadhaar-file");
    const panInput = document.getElementById("req-pan-file");

    if (aadhaarInput && !this.validateFileSize(aadhaarInput, 300)) return;
    if (panInput && !this.validateFileSize(panInput, 300)) return;

    const selectedOption = serviceSel.options[serviceSel.selectedIndex];
    const serviceName = selectedOption?.dataset?.name || (selectedOption?.text || '').split("—")[0]?.trim() || "Service Request";
    const amount = Number(selectedOption?.dataset?.price || 1999);

    const customerPhone = document.getElementById("req-customer-phone") ? document.getElementById("req-customer-phone").value.trim() : null;
    const aadhaarFileName = aadhaarInput?.files?.[0] ? aadhaarInput.files[0].name : null;
    const panFileName = panInput?.files?.[0] ? panInput.files[0].name : null;

    const res = await FinfitAPI.createRequest({
      serviceId: serviceSel.value,
      serviceName,
      customerName,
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

    const currentRole = this.getCurrentRole();
    if (currentRole === "CUSTOMER") {
      this.loadTab("customer-requests");
    } else if (currentRole === "AGENT") {
      this.loadTab("agent-workstation");
    } else {
      this.loadTab("admin-requests");
    }
  },

  async renderAgentWallet() {
    const walletRes = await FinfitAPI.fetchAgentWallet();
    const wallet = walletRes?.data || {};
    const comRes = await FinfitAPI.fetchCommissions();
    const commissions = Array.isArray(comRes?.data) ? comRes.data : (comRes?.data?.items || []);

    const w = {
      availableBalance: Number(wallet.balance ?? 0),
      totalEarned: Number(wallet.totalEarned ?? 0),
      pendingEarnings: commissions
        .filter(c => c.status === "PENDING")
        .reduce((sum, c) => sum + Number(c.amount || 0), 0),
    };

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-5 p-2">
        <div class="card-panel p-5">
          <h2 class="card-title mb-4">Earnings & Commission Wallet</h2>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div class="bg-[#171719] rounded-2xl p-5 border border-[rgba(255,255,255,0.06)] text-center">
              <div class="text-[10px] text-[#6B6B70] uppercase tracking-wider mb-1">Available Balance</div>
              <div class="text-2xl font-bold text-[#6B8560] tabular-nums">₹${w.availableBalance.toLocaleString()}</div>
            </div>
            <div class="bg-[#171719] rounded-2xl p-5 border border-[rgba(255,255,255,0.06)] text-center">
              <div class="text-[10px] text-[#6B6B70] uppercase tracking-wider mb-1">Total Earned</div>
              <div class="text-2xl font-bold text-white tabular-nums">₹${w.totalEarned.toLocaleString()}</div>
            </div>
            <div class="bg-[#171719] rounded-2xl p-5 border border-[rgba(255,255,255,0.06)] text-center">
              <div class="text-[10px] text-[#6B6B70] uppercase tracking-wider mb-1">Pending</div>
              <div class="text-2xl font-bold text-[#B8863B] tabular-nums">₹${w.pendingEarnings.toLocaleString()}</div>
            </div>
          </div>

          <div class="flex items-center justify-between mb-3">
            <div>
              <h3 class="text-sm font-bold text-white">Client Commission Ledger</h3>
              <p class="text-xs text-[#6B6B70]">Services rendered, client payment statuses, and earned income</p>
            </div>
          </div>

          <div class="overflow-x-auto rounded-2xl border border-[rgba(255,255,255,0.06)]">
            <table class="w-full text-left text-xs">
              <thead class="bg-[#171719] text-[#6B6B70] uppercase text-[10px] border-b border-[rgba(255,255,255,0.06)]">
                <tr>
                  <th class="p-3.5">Client Name</th>
                  <th class="p-3.5">Chosen Service</th>
                  <th class="p-3.5">Total Amount</th>
                  <th class="p-3.5">Payment Status</th>
                  <th class="p-3.5">Commission Type</th>
                  <th class="p-3.5 text-right">Your Income</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[rgba(255,255,255,0.04)] text-[#A8A8AD]">
                ${commissions.length === 0 ? `
                  <tr>
                    <td colspan="6" class="p-6 text-center text-[#6B6B70] text-xs">No client commission records found yet.</td>
                  </tr>
                ` : commissions.map(c => {
                  const clientName = c.customer?.user?.name || c.customer?.name || c.clientName || 'Direct Client';
                  const serviceName = c.serviceRequest?.service?.name || c.serviceName || 'Financial Filing Service';
                  const totalAmount = c.serviceRequest?.payments?.[0]?.totalAmount ?? c.totalAmount ?? (Number(c.amount || 0) * 8 || 2500);
                  const paymentStatus = c.serviceRequest?.payments?.[0]?.status ?? c.paymentStatus ?? 'COMPLETED';
                  const income = Number(c.amount || 0);
                  return `
                    <tr class="hover:bg-[#171719]/50 transition">
                      <td class="p-3.5 text-white font-semibold flex items-center gap-2">
                        <div class="w-7 h-7 rounded-full bg-[#5C7FA3]/15 text-[#5C7FA3] flex items-center justify-center font-bold text-xs">${(clientName[0] || 'C').toUpperCase()}</div>
                        <span>${clientName}</span>
                      </td>
                      <td class="p-3.5 text-[#5C7FA3] font-medium">${serviceName}</td>
                      <td class="p-3.5 font-mono text-white">₹${Number(totalAmount).toLocaleString()}</td>
                      <td class="p-3.5">
                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${paymentStatus === 'COMPLETED' ? 'bg-[#5B7553]/20 text-[#6B8560]' : 'bg-[#B8863B]/20 text-[#B8863B]'}">
                          ${paymentStatus}
                        </span>
                      </td>
                      <td class="p-3.5 text-[#6B6B70]">${c.role === 'SECONDARY' ? 'Secondary Referral (5%)' : 'Direct Kiosk (Primary)'}</td>
                      <td class="p-3.5 text-right font-mono font-bold text-[#6B8560] text-sm">+₹${income.toLocaleString()}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  /* ==================== CUSTOMER VIEWS ==================== */

  async renderCustomerMarketplace() {
    const srvRes = await FinfitAPI.fetchServices();
    const services = srvRes.data || [];

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-5 p-2">
        <div class="card-panel p-5">
          <h2 class="card-title mb-1">Service Marketplace</h2>
          <p class="text-xs text-[#6B6B70] mb-4">Complete financial &amp; tax solutions under one roof — ${services.length} professional services.</p>
          ${this.SERVICE_CATEGORIES.map(cat => {
            const inCat = services.filter(s => (s.category || 'VALUE_ADDED') === cat.key);
            if (inCat.length === 0) return '';
            return `
            <div class="mb-6">
              <h3 class="text-xs font-bold text-[#5C7FA3] uppercase tracking-wider mb-3">${cat.label}</h3>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                ${inCat.map(s => `
                  <div class="bg-[#171719] rounded-2xl p-5 border border-[rgba(255,255,255,0.06)] hover:border-[#5C7FA3]/30 transition group">
                    <div class="flex items-start justify-between mb-3 gap-3">
                      <div class="w-10 h-10 rounded-xl bg-[#5C7FA3]/15 text-[#5C7FA3] flex items-center justify-center flex-shrink-0"><i class="fa-solid fa-file-invoice-dollar"></i></div>
                      <div class="${s.price == null ? 'text-[11px] text-[#6B6B70] text-right' : 'text-lg font-bold text-[#6B8560] tabular-nums'}">
                        ${s.price == null ? 'Price on request' : '₹' + Number(s.price).toLocaleString()}
                      </div>
                    </div>
                    <h3 class="text-sm font-bold text-white mb-1 group-hover:text-[#5C7FA3] transition">${this.esc(s.name)}</h3>
                    <p class="text-[11px] text-[#6B6B70] leading-relaxed mb-4">${this.esc(s.description || '')}</p>
                    <button onclick="FinfitApp.handleCustomerApply('${this.jsArg(s.id)}', '${this.jsArg(s.name)}', ${s.price == null ? 'null' : Number(s.price)})" class="w-full py-2.5 bg-white/5 border border-[rgba(255,255,255,0.1)] text-white text-xs font-bold rounded-full hover:bg-[#5C7FA3] hover:text-[#0A0A0A] hover:border-transparent transition">
                      Apply Now <i class="fa-solid fa-arrow-right ml-1"></i>
                    </button>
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
        // No "show something anyway" fallback here on purpose: falling back to
        // other rows when the own-record match misses would leak another
        // customer's service name, amount, and document/deliverable links.
        // renderCustomerVault (below) applies the same own-record-only rule.
        myReqs = allReqs.filter(r => (user && (r.customerName === user.name || r.customerEmail === user.email)) || (cust && r.customerId === cust.id));
      }
    } catch (err) {
      console.warn("renderCustomerRequests error:", err);
      myReqs = [];
    }

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-5 p-2">
        <div class="card-panel p-5">
          <h2 class="card-title mb-4">My Applications (${myReqs.length})</h2>
          <div class="space-y-3">
            ${myReqs.length === 0 ? '<p class="text-[#6B6B70] text-xs py-8 text-center">No applications yet. Visit the <b>Marketplace</b> to apply for a service.</p>' :
              myReqs.map(r => `
                <div class="bg-[#171719] rounded-2xl p-4 border border-[rgba(255,255,255,0.06)]">
                  <div class="flex items-center justify-between mb-2">
                    <div class="text-sm font-bold text-white">${this.esc(r.serviceName)}</div>
                    <span class="px-2 py-1 rounded-full text-[10px] font-bold ${r.status === 'PROCESSING' ? 'bg-[#5C7FA3]/15 text-[#5C7FA3]' : r.status === 'COMPLETED' ? 'bg-[#5B7553]/15 text-[#6B8560]' : r.status === 'REJECTED' ? 'bg-[#9C4A45]/15 text-[#9C4A45]' : 'bg-[#B8863B]/15 text-[#B8863B]'}">${this.esc(r.status)}</span>
                  </div>
                  <div class="text-[10px] text-[#6B6B70] space-y-1">
                    <div>Amount: <b class="text-white">₹${Number(r.totalAmount || r.amount || 0).toLocaleString()}</b></div>
                    <div>Submitted: ${r.createdAt ? new Date(r.createdAt).toLocaleDateString() : 'Just now'}</div>
                    ${r.documents && r.documents.length > 0 ? `<div>Documents: ${r.documents.map(d => `<span class="inline-block px-1.5 py-0.5 bg-[#1E1E20] rounded text-[9px] mr-1">${this.esc(d.displayName)}</span>`).join("")}</div>` : ""}
                    ${r.deliverables && r.deliverables.length > 0 ? `<div class="mt-2 pt-2 border-t border-[rgba(255,255,255,0.06)]">Deliverables: ${r.deliverables.map(d => `<a href="${this.esc(d.fileUrl)}" target="_blank" class="text-[#5C7FA3] hover:underline text-[10px] mr-2">${this.esc(d.fileName)}</a>`).join("")}</div>` : ""}
                  </div>
                </div>
              `).join("")}
          </div>
        </div>
      </div>
    `;
  },

  async renderCustomerInvoices() {
    let invoices = [];
    try {
      const cust = await this.resolveMyCustomer();
      const invRes = await FinfitAPI.fetchInvoices(cust ? cust.id : null).catch(() => ({ data: [] }));
      invoices = (invRes && (invRes.data?.items || invRes.data)) || [];
      if (!Array.isArray(invoices)) invoices = [];
    } catch (err) {
      console.warn("renderCustomerInvoices error:", err);
      invoices = [];
    }

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-5 p-2">
        <div class="card-panel p-5">
          <h2 class="card-title mb-4">Invoices & Receipts (${invoices.length})</h2>
          <div class="space-y-3">
            ${invoices.length === 0 ? '<p class="text-[#6B6B70] text-xs py-8 text-center">No invoices found for your account.</p>' :
              invoices.map(inv => `
                <div class="bg-[#171719] rounded-2xl p-4 border border-[rgba(255,255,255,0.06)]">
                  <div class="flex items-center justify-between mb-2">
                    <div>
                      <div class="text-xs font-bold text-white">${inv.id}</div>
                      <div class="text-[10px] text-[#6B6B70]">${inv.serviceName}</div>
                    </div>
                    <span class="px-2 py-1 rounded-full text-[10px] font-bold ${inv.status === 'PAID' ? 'bg-[#5B7553]/15 text-[#6B8560]' : inv.status === 'OVERDUE' ? 'bg-[#9C4A45]/15 text-[#9C4A45]' : 'bg-[#B8863B]/15 text-[#B8863B]'}">${inv.status}</span>
                  </div>
                  <div class="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div class="text-[10px] text-[#6B6B70]">Subtotal</div>
                      <div class="text-xs font-bold text-white tabular-nums">₹${Number(inv.subtotal || 0).toLocaleString()}</div>
                    </div>
                    <div>
                      <div class="text-[10px] text-[#6B6B70]">Tax</div>
                      <div class="text-xs font-bold text-white tabular-nums">₹${Number(inv.taxAmount || 0).toLocaleString()}</div>
                    </div>
                    <div>
                      <div class="text-[10px] text-[#6B6B70]">Total</div>
                      <div class="text-xs font-bold text-[#6B8560] tabular-nums">₹${Number(inv.totalAmount || 0).toLocaleString()}</div>
                    </div>
                  </div>
                  <div class="flex justify-between items-center mt-3 pt-2 border-t border-[rgba(255,255,255,0.06)] text-[10px] text-[#6B6B70]">
                    <div>
                      <span>Issued: ${inv.issuedDate || 'N/A'}</span>
                      <span class="ml-3">Due: ${inv.dueDate || 'N/A'}</span>
                    </div>
                    <button onclick="FinfitApp.downloadInvoicePDF('${inv.id}')" class="px-3 py-1 bg-[#5C7FA3]/15 hover:bg-[#5C7FA3]/30 text-[#5C7FA3] font-bold text-[10px] rounded-lg transition flex items-center gap-1.5 cursor-pointer">
                      <i class="fa-solid fa-file-pdf"></i> Download PDF
                    </button>
                  </div>
                </div>
              `).join("")}
          </div>
        </div>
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
                <div class="co-header">
                  <div class="co-logo-box">FinFit<br><span style="font-size:8px;">Mr Finfit</span></div>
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
    try {
      const user = FinfitAPI.getCurrentUser();
      const cust = await this.resolveMyCustomer();
      const reqRes = await FinfitAPI.fetchRequests().catch(() => ({ data: [] }));
      const allReqs = (reqRes && (reqRes.data?.items || reqRes.data)) || [];
      if (Array.isArray(allReqs)) {
        const myReqs = allReqs.filter(r => (user && (r.customerName === user.name || r.customerEmail === user.email)) || (cust && r.customerId === cust.id));
        deliverables = myReqs.flatMap(r => (r.deliverables || []).map(d => ({ ...d, serviceName: r.serviceName, requestId: r.id })));
      }
    } catch (err) {
      console.warn("renderCustomerVault error:", err);
      deliverables = [];
    }

    const viewContainer = document.getElementById("view-container");
    viewContainer.innerHTML = `
      <div class="space-y-5 p-2">
        <div class="card-panel p-5">
          <h2 class="card-title mb-4">Deliverables Vault</h2>
          <p class="text-xs text-[#6B6B70] mb-4">Files delivered to you by Mr Finfit after completing your services.</p>
          <div class="space-y-3">
            ${deliverables.length === 0 ?
              '<div class="text-center py-12"><div class="w-16 h-16 rounded-2xl bg-[#171719] border border-[rgba(255,255,255,0.06)] flex items-center justify-center mx-auto mb-3"><i class="fa-solid fa-vault text-2xl text-[#6B6B70]"></i></div><p class="text-xs text-[#6B6B70]">No deliverables yet. Once your application is processed, files will appear here.</p></div>' :
              deliverables.map(d => `
                <div class="flex items-center justify-between p-3 bg-[#171719] rounded-xl border border-[rgba(255,255,255,0.06)]">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-full bg-[#5C7FA3]/15 text-[#5C7FA3] flex items-center justify-center text-xs"><i class="fa-solid fa-file-pdf"></i></div>
                    <div>
                      <div class="text-xs font-bold text-white">${d.fileName}</div>
                      <div class="text-[10px] text-[#6B6B70]">${d.serviceName} • ${d.fileSize || 'N/A'}</div>
                    </div>
                  </div>
                  <a href="${d.fileUrl}" target="_blank" class="px-3 py-1.5 bg-[#5C7FA3]/15 text-[#5C7FA3] text-[10px] font-bold rounded-full hover:bg-[#5C7FA3] hover:text-[#0A0A0A] transition">
                    <i class="fa-solid fa-download mr-1"></i> Download
                  </a>
                </div>
              `).join("")}
          </div>
        </div>
      </div>
    `;
  },

  showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `
      <i class="fa-solid ${type === 'success' ? 'fa-circle-check text-[#6B8560]' : 'fa-circle-info text-[#5C7FA3]'} text-sm"></i>
      <span>${message}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      setTimeout(() => toast.remove(), 200);
    }, 2800);
  }
};

// `const` at the top level of a classic script creates a global lexical
// binding, not a property of `window` — so inline onclick="FinfitApp.…"
// handlers resolve fine, but `window.FinfitApp` was undefined. Any test or
// console check written as `window.FinfitApp?.loadTab(…)` silently did nothing
// and passed vacuously. Exposed explicitly, matching window.FinfitAPI in
// api.js.
window.FinfitApp = FinfitApp;

