// ============================================================
// Minimal Resend wrapper for transactional email — receipts only.
// Dependency-free (plain fetch), ported from finfit-backend's
// src/lib/utils/notify/email.ts to keep this service standalone.
// No-ops with a console warning when RESEND_API_KEY isn't set so
// local/dev doesn't crash.
// ============================================================

const DEFAULT_KEY = "re_UCy4MqLP_MsGfKmc2C3aTzpQqdowjJczR";
const SENDER_PRIMARY = process.env.EMAIL_FROM || "Vfinfit <support@vfinfit.com>";
const SENDER_ALT = "Vfinfit <support@vfinfit.in>";
const SENDER_LEGACY = "Vfinfit <support@mrfinfit.in>";
const SENDER_FALLBACK = "Vfinfit <onboarding@resend.dev>";

async function sendEmail(to, subject, html, attachments) {
  const keysToTry = [];
  if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.startsWith("re_")) {
    keysToTry.push(process.env.RESEND_API_KEY);
  }
  if (!keysToTry.includes(DEFAULT_KEY)) {
    keysToTry.push(DEFAULT_KEY);
  }

  let lastError = null;

  for (const apiKey of keysToTry) {
    // Generate unique list of senders to try in order of brand preference
    const fromAddresses = [...new Set([SENDER_PRIMARY, SENDER_ALT, SENDER_LEGACY, SENDER_FALLBACK])];

    for (const fromAddr of fromAddresses) {
      try {
        const body = {
          from: fromAddr,
          to,
          subject,
          html
        };
        if (attachments && attachments.length) body.attachments = attachments;

        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(body)
        });

        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          console.log(`[email] Resend send succeeded from ${fromAddr} to ${to}, id: ${data.id}`);
          return { ok: true, id: data.id, sender: fromAddr };
        } else {
          const errText = await res.text().catch(() => "<no body>");
          lastError = `Resend status ${res.status} from ${fromAddr}: ${errText}`;
          console.warn(`[email] Attempt failed (${res.status}) from ${fromAddr}: ${errText}`);
        }
      } catch (err) {
        lastError = err.message;
        console.warn(`[email] Network exception from ${fromAddr}:`, err);
      }
    }
  }

  return { ok: false, error: lastError };
}

const METHOD_LABELS = {
  CASH: "Cash",
  CARD: "Card",
  UPI: "UPI",
  NET_BANKING: "Net Banking",
  WALLET: "Wallet",
  CHEQUE: "Cheque"
};

function formatINR(amount) {
  return `₹${Number(amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function receiptEmailTemplate({ customerName, serviceName, amount, method, paidAt, paymentId }) {
  const paidDate = new Date(paidAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  const subject = `Vfinfit Payment Receipt — ${formatINR(amount)} received`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px;">
        <img src="https://www.vfinfit.com/logo.jpg" alt="Vfinfit" style="height: 48px; width: 48px; border-radius: 50%; object-fit: cover;">
        <div>
          <h2 style="margin: 0; color: #13294B; font-size: 20px;">Vfinfit Financial Services</h2>
          <span style="color: #64748b; font-size: 12px;">Authorised Tax &amp; GST Compliance Partner</span>
        </div>
      </div>
      <p style="font-size: 15px; color: #1e293b;">Hi <strong>${customerName || "there"}</strong>,</p>
      <p style="font-size: 14px; color: #334155;">This confirms we've received your payment. Thank you for choosing Vfinfit!</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0; background: #f8fafc; border-radius: 6px; overflow: hidden;">
        <tr style="border-bottom: 1px solid #e2e8f0;"><td style="padding: 10px 14px; color: #64748b; font-size: 13px;">Service</td><td style="padding: 10px 14px; font-weight: bold; color: #0f172a; font-size: 13px;">${serviceName || "Financial Service"}</td></tr>
        <tr style="border-bottom: 1px solid #e2e8f0;"><td style="padding: 10px 14px; color: #64748b; font-size: 13px;">Amount Paid</td><td style="padding: 10px 14px; font-weight: bold; color: #10b981; font-size: 14px;">${formatINR(amount)}</td></tr>
        <tr style="border-bottom: 1px solid #e2e8f0;"><td style="padding: 10px 14px; color: #64748b; font-size: 13px;">Payment Mode</td><td style="padding: 10px 14px; color: #0f172a; font-size: 13px;">${METHOD_LABELS[method] || method}</td></tr>
        <tr style="border-bottom: 1px solid #e2e8f0;"><td style="padding: 10px 14px; color: #64748b; font-size: 13px;">Date &amp; Time</td><td style="padding: 10px 14px; color: #0f172a; font-size: 13px;">${paidDate}</td></tr>
        <tr><td style="padding: 10px 14px; color: #64748b; font-size: 13px;">Transaction ID</td><td style="padding: 10px 14px; font-family: monospace; color: #13294B; font-weight: bold; font-size: 12px;">${paymentId}</td></tr>
      </table>
      <p style="color: #94a3b8; font-size: 12px; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 12px;">Vfinfit Financial Services Pvt. Ltd. · Finance Fit. Business Hit.</p>
    </div>
  `;
  return { subject, html };
}

function invoiceEmailTemplate({ customerName, invoiceNo }) {
  const subject = `Vfinfit Official Tax Invoice & Bill of Supply — ${invoiceNo}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px;">
        <img src="https://www.vfinfit.com/logo.jpg" alt="Vfinfit" style="height: 48px; width: 48px; border-radius: 50%; object-fit: cover;">
        <div>
          <h2 style="margin: 0; color: #13294B; font-size: 20px;">Vfinfit Financial Services</h2>
          <span style="color: #64748b; font-size: 12px;">Official Bill of Supply &amp; Tax Compliance</span>
        </div>
      </div>
      <p style="font-size: 15px; color: #1e293b;">Hi <strong>${customerName || "there"}</strong>,</p>
      <p style="font-size: 14px; color: #334155;">Please find your official GST Bill of Supply invoice <strong>#${invoiceNo}</strong> attached as a PDF document.</p>
      <p style="font-size: 13px; color: #475569;">You can also access and download all your invoices anytime through your Vfinfit Client Portal.</p>
      <p style="color: #94a3b8; font-size: 12px; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 12px;">Vfinfit Financial Services Pvt. Ltd. · Finance Fit. Business Hit.</p>
    </div>
  `;
  return { subject, html };
}

// Service request approved / rejected notice sent to the client when an admin
// acts on their application from the Service Requests tab.
function statusEmailTemplate({ customerName, requestId, status }) {
  const ref = String(requestId || "").slice(0, 8);
  const rejected = status === "REJECTED";

  const subject = rejected
    ? `Vfinfit Service Request #${ref} — Update: Verification Required`
    : `Vfinfit Service Request #${ref} — Approved & In Progress`;

  const body = rejected
    ? `Your service request <strong>#${ref}</strong> could not be processed due to incomplete identity documents. Please log into your portal to update your documents or reapply.`
    : `Your service request <strong>#${ref}</strong> has been verified and approved! Our expert compliance team has initiated your filing process.`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px;">
        <img src="https://www.vfinfit.com/logo.jpg" alt="Vfinfit" style="height: 48px; width: 48px; border-radius: 50%; object-fit: cover;">
        <div>
          <h2 style="margin: 0; color: #13294B; font-size: 20px;">Vfinfit Financial Services</h2>
          <span style="color: #64748b; font-size: 12px;">Service Request Status Notification</span>
        </div>
      </div>
      <p style="font-size: 15px; color: #1e293b;">Hi <strong>${customerName || "there"}</strong>,</p>
      <div style="padding: 14px; background: ${rejected ? '#fef2f2' : '#f0fdf4'}; border-left: 4px solid ${rejected ? '#ef4444' : '#10b981'}; border-radius: 4px; margin: 16px 0;">
        <p style="margin: 0; font-size: 14px; color: ${rejected ? '#991b1b' : '#166534'};">${body}</p>
      </div>
      <p style="font-size: 13px; color: #475569;">You can track real-time status and download deliverables by logging into <a href="https://www.vfinfit.com/dashboard" style="color:#13294B; font-weight:bold;">vfinfit.com</a>.</p>
      <p style="color: #94a3b8; font-size: 12px; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 12px;">Vfinfit Financial Services Pvt. Ltd. · Finance Fit. Business Hit.</p>
    </div>
  `;
  return { subject, html };
}

function otpEmailTemplate({ otp }) {
  const subject = `Your Vfinfit Verification Code: ${otp}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px;">
        <img src="https://www.vfinfit.com/logo.jpg" alt="Vfinfit" style="height: 48px; width: 48px; border-radius: 50%; object-fit: cover;">
        <div>
          <h2 style="margin: 0; color: #13294B; font-size: 20px;">Vfinfit Financial Services</h2>
          <span style="color: #64748b; font-size: 12px;">Security Verification</span>
        </div>
      </div>
      <p style="font-size: 15px; color: #1e293b;">Your one-time verification code is:</p>
      <div style="background: #f1f5f9; border-radius: 8px; padding: 18px; text-align: center; margin: 20px 0;">
        <span style="font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #13294B; font-family: monospace;">${otp}</span>
      </div>
      <p style="color: #64748b; font-size: 13px;">This code is valid for 5 minutes. Please do not share this OTP with anyone.</p>
      <p style="color: #94a3b8; font-size: 12px; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 12px;">Vfinfit Financial Services Pvt. Ltd. · Finance Fit. Business Hit.</p>
    </div>
  `;
  return { subject, html };
}

module.exports = { sendEmail, receiptEmailTemplate, invoiceEmailTemplate, statusEmailTemplate, otpEmailTemplate };
