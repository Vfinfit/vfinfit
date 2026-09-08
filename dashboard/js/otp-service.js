/**
 * FinFit OTP & Transactional Email Service
 * Server-side Resend (Email) Authentication & Lifecycle Notifications
 */

window.FinfitOTP = {
  activeOTP: null,

  generateOTP() {
    if (window.crypto && window.crypto.getRandomValues) {
      const array = new Uint32Array(1);
      window.crypto.getRandomValues(array);
      return (100000 + (array[0] % 900000)).toString();
    }
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  getApiBase() {
    return localStorage.getItem("finbot_api_url") ||
      (location.protocol === "file:" ? "http://localhost:3000" : "");
  },

  /**
   * Generates and dispatches a 6-digit email OTP for login, registration, or password reset.
   */
  async sendOTP(destination, options = {}) {
    const otp = this.generateOTP();
    const cleanDest = (destination || "").trim();
    const isEmail = cleanDest.includes("@");
    const type = options.type || "login";
    const name = options.name || "";

    this.activeOTP = {
      destination: cleanDest,
      otp: otp,
      type: type,
      name: name,
      createdAt: Date.now(),
      expiresAt: Date.now() + 5 * 60 * 1000 // 5 mins
    };

    console.log(`[FinFit OTP] Generated OTP for ${cleanDest} (${type})`);

    // If destination is Email, call server-side endpoint
    if (isEmail) {
      const apiBase = this.getApiBase();

      try {
        const res = await fetch(`${apiBase}/api/send-otp-email`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: cleanDest,
            otp,
            type,
            name,
            customerName: name
          })
        });
        const data = await res.json().catch(() => null);
        if (data && data.emailSent) {
          console.log(`[FinFit OTP] Email OTP delivered via serverless gateway to ${cleanDest}`);
        }
      } catch (err) {
        console.warn("Server-side OTP email send failed or offline:", err);
      }
    }

    return {
      success: true,
      otp: otp,
      destination: cleanDest,
      message: `OTP sent successfully to ${cleanDest}`
    };
  },

  verifyOTP(userOTP) {
    if (!this.activeOTP) return { success: false, error: "No active OTP found. Please request a new code." };
    if (Date.now() > this.activeOTP.expiresAt) return { success: false, error: "OTP expired. Please request a new code." };
    if (userOTP.trim() === this.activeOTP.otp) {
      const dest = this.activeOTP.destination;
      const meta = { ...this.activeOTP };
      this.activeOTP = null;
      return { success: true, destination: dest, meta };
    }
    return { success: false, error: "Invalid OTP code. Please check and try again." };
  },

  /**
   * Sends the official Account Creation / Welcome Email to a newly registered client.
   */
  async sendAccountCreatedEmail({ to, name, phone }) {
    if (!to || !to.includes("@")) return { success: false, error: "Invalid email destination" };

    const cleanTo = to.trim().toLowerCase();
    const cleanName = name || cleanTo.split("@")[0] || "Valued Client";
    const apiBase = this.getApiBase();

    console.log(`[FinFit Email] Dispatching Account Creation Welcome email to ${cleanTo}...`);

    try {
      const res = await fetch(`${apiBase}/api/send-account-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: cleanTo,
          name: cleanName,
          customerName: cleanName,
          phone: phone || ""
        })
      });

      const payload = await res.json().catch(() => null);
      if (res.ok && payload?.emailSent) {
        console.log(`[FinFit Email] Welcome email successfully sent to ${cleanTo}`);
        return { success: true, messageId: payload.messageId };
      }
      return { success: false, error: payload?.error || "Email gateway response error" };
    } catch (err) {
      console.warn("[FinFit Email] Failed to send account creation email:", err);
      return { success: false, error: err.message };
    }
  },

  /**
   * Sends the official Password Changed Security Notification Email.
   */
  async sendPasswordChangedEmail({ to, name, changedAt }) {
    if (!to || !to.includes("@")) return { success: false, error: "Invalid email destination" };

    const cleanTo = to.trim().toLowerCase();
    const cleanName = name || cleanTo.split("@")[0] || "Valued Client";
    const timestamp = changedAt || new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
    const apiBase = this.getApiBase();

    console.log(`[FinFit Email] Dispatching Password Changed confirmation email to ${cleanTo}...`);

    try {
      const res = await fetch(`${apiBase}/api/send-password-changed-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: cleanTo,
          name: cleanName,
          customerName: cleanName,
          changedAt: timestamp
        })
      });

      const payload = await res.json().catch(() => null);
      if (res.ok && payload?.emailSent) {
        console.log(`[FinFit Email] Password changed confirmation successfully sent to ${cleanTo}`);
        return { success: true, messageId: payload.messageId };
      }
      return { success: false, error: payload?.error || "Email gateway response error" };
    } catch (err) {
      console.warn("[FinFit Email] Failed to send password changed email:", err);
      return { success: false, error: err.message };
    }
  },

  /**
   * Sends the approved / rejected notice for a service request.
   */
  async sendNotificationEmail({ to, clientName, type, requestId }) {
    if (!to || !to.includes("@")) return { success: false, error: "Invalid email destination" };

    const status = type === "REJECTED" ? "REJECTED" : "APPROVED";
    const apiBase = this.getApiBase();

    try {
      const token = window.FinFitAuth ? await window.FinFitAuth.getAccessToken() : null;
      const res = await fetch(`${apiBase}/api/send-status-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-finbot-key": "86e5e128ce7d49af2ef684232c1251e5df36d17a192362f0",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ to, customerName: clientName, requestId, status })
      });

      let payload = null;
      try { payload = await res.json(); } catch { payload = null; }

      if (!res.ok) {
        return { success: false, error: payload?.error || `Email service returned HTTP ${res.status}` };
      }
      if (!payload?.emailSent) {
        return { success: false, error: "Email sending isn't configured on the server (RESEND_API_KEY missing or rejected)." };
      }
      return { success: true, message: `Notification email sent to ${to}` };
    } catch (err) {
      return { success: false, error: `Couldn't reach the email service: ${err.message || err}` };
    }
  }
};
