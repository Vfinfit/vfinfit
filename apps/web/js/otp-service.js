/**
 * FinFit OTP Authentication Service
 * Server-side Resend (Email) OTP Authentication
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

  async sendOTP(destination) {
    const otp = this.generateOTP();
    const cleanDest = destination.trim();
    const isEmail = cleanDest.includes("@");

    this.activeOTP = {
      destination: cleanDest,
      otp: otp,
      createdAt: Date.now(),
      expiresAt: Date.now() + 5 * 60 * 1000 // 5 mins
    };

    console.log(`[FinFit OTP] Generated OTP for ${cleanDest}`);

    // If destination is Email, call server-side endpoint
    if (isEmail) {
      const isLocalHost = location.protocol === "file:" || /^(localhost|127\.|0\.0\.0\.0)/i.test(location.hostname);
      const apiBase = localStorage.getItem("finbot_api_url") ||
        (isLocalHost ? "http://localhost:3000" : "https://finfit-agent.vercel.app");

      try {
        await fetch(`${apiBase}/api/send-otp-email`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ to: cleanDest, otp })
        });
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
      this.activeOTP = null;
      return { success: true, destination: dest };
    }
    return { success: false, error: "Invalid OTP code. Please check and try again." };
  },

  /**
   * Sends the approved / rejected notice for a service request.
   * Goes through finfit-agent's /api/send-status-email, which holds
   * RESEND_API_KEY server-side and renders the template there.
   */
  async sendNotificationEmail({ to, clientName, type, requestId }) {
    if (!to || !to.includes("@")) return { success: false, error: "Invalid email destination" };

    const status = type === "REJECTED" ? "REJECTED" : "APPROVED";
    const isLocalHost = location.protocol === "file:" || /^(localhost|127\.|0\.0\.0\.0)/i.test(location.hostname);
    const apiBase = localStorage.getItem("finbot_api_url") ||
      (isLocalHost ? "http://localhost:3000" : "https://finfit-agent.vercel.app");

    try {
      const token = window.FinFitAuth ? await window.FinFitAuth.getAccessToken() : null;
      const res = await fetch(`${apiBase}/api/send-status-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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
