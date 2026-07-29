/**
 * FinFit OTP Authentication Service
 * Seamless MSG91 (SMS / WhatsApp) & Resend (Email) OTP Authentication
 */

window.FinfitOTP = {
  config: {
    msg91ApiKey: "552585Tlrt11oEXWD16a630a2dP1",
    msg91TemplateId: "64a630a2dP1",
    resendApiKey: "re_AR4DJWo9_NQhhE2NKJePu7PtV58xgPqYU",
    resendFromEmail: "onboarding@resend.dev"
  },

  activeOTP: null,

  setKeys(msg91Key, resendKey) {
    if (msg91Key) this.config.msg91ApiKey = msg91Key;
    if (resendKey) this.config.resendApiKey = resendKey;
    localStorage.setItem("finfit_otp_config", JSON.stringify(this.config));
  },

  loadConfig() {
    try {
      const stored = localStorage.getItem("finfit_otp_config");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.msg91ApiKey) this.config.msg91ApiKey = parsed.msg91ApiKey;
        if (parsed.resendApiKey) this.config.resendApiKey = parsed.resendApiKey;
      }
    } catch(e) {}
  },

  generateOTP() {
    if (window.crypto && window.crypto.getRandomValues) {
      const array = new Uint32Array(1);
      window.crypto.getRandomValues(array);
      return (100000 + (array[0] % 900000)).toString();
    }
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  async sendOTP(destination) {
    this.loadConfig();
    const otp = this.generateOTP();
    const isEmail = destination.includes("@");

    this.activeOTP = {
      destination: destination.trim(),
      otp: otp,
      createdAt: Date.now(),
      expiresAt: Date.now() + 5 * 60 * 1000 // 5 mins
    };

    console.log(`[FinFit OTP] Generated OTP ${otp} for ${destination}`);

    // If Resend API Key is present and destination is Email
    if (isEmail && this.config.resendApiKey) {
      try {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${this.config.resendApiKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            from: this.config.resendFromEmail,
            to: destination,
            subject: `Your FinFit Login OTP: ${otp}`,
            html: `<p>Your 6-digit OTP code for FinFit Portal is: <strong>${otp}</strong>. Valid for 5 minutes.</p>`
          })
        });
      } catch (err) {
        console.warn("Resend API send failed or blocked by CORS", err);
      }
    }

    // If MSG91 API Key is present and destination is Mobile Number
    if (!isEmail && this.config.msg91ApiKey) {
      try {
        const cleanPhone = destination.replace(/[^\d]/g, '');
        await fetch(`https://control.msg91.com/api/v5/otp?template_id=${this.config.msg91TemplateId}&mobile=${cleanPhone}&otp=${otp}`, {
          method: "POST",
          headers: {
            "authkey": this.config.msg91ApiKey
          }
        });
      } catch (err) {
        console.warn("MSG91 API send failed or blocked by CORS", err);
      }
    }

    return {
      success: true,
      otp: otp,
      destination: destination,
      message: `OTP sent successfully to ${destination}`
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
  }
};

window.FinfitOTP.loadConfig();
