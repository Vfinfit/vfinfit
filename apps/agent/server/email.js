// ============================================================
// Minimal Resend wrapper for transactional email — receipts only.
// Dependency-free (plain fetch), ported from finfit-backend's
// src/lib/utils/notify/email.ts to keep this service standalone.
// No-ops with a console warning when RESEND_API_KEY isn't set so
// local/dev doesn't crash.
// ============================================================

async function sendEmail(to, subject, html, attachments) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[email] RESEND_API_KEY not set — skipping send to", to);
    return false;
  }

  const body = {
    from: process.env.EMAIL_FROM || "FinFit <no-reply@finfit.local>",
    to,
    subject,
    html
  };
  // Resend attachment shape: [{ filename, content: base64String }]
  if (attachments && attachments.length) body.attachments = attachments;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "<no body>");
    console.warn(`[email] Resend send failed: ${res.status} ${body}`);
    return false;
  }
  return true;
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
  const subject = `FinFit Payment Receipt — ${formatINR(amount)} received`;
  const html = `
    <div style="margin-bottom: 16px;">
      <img src="https://dashboard.mrfinfit.in/logo%20(2).png" alt="FinFit" style="height: 40px;">
    </div>
    <p>Hi ${customerName || "there"},</p>
    <p>This confirms we've received your payment. Thank you!</p>
    <table style="border-collapse: collapse; margin: 16px 0;">
      <tr><td style="padding: 4px 12px 4px 0; color: #555;">Service</td><td style="padding: 4px 0; font-weight: bold;">${serviceName || "Service"}</td></tr>
      <tr><td style="padding: 4px 12px 4px 0; color: #555;">Amount</td><td style="padding: 4px 0; font-weight: bold;">${formatINR(amount)}</td></tr>
      <tr><td style="padding: 4px 12px 4px 0; color: #555;">Method</td><td style="padding: 4px 0;">${METHOD_LABELS[method] || method}</td></tr>
      <tr><td style="padding: 4px 12px 4px 0; color: #555;">Paid on</td><td style="padding: 4px 0;">${paidDate}</td></tr>
      <tr><td style="padding: 4px 12px 4px 0; color: #555;">Reference</td><td style="padding: 4px 0; font-family: monospace;">${paymentId}</td></tr>
    </table>
    <p style="color: #888; font-size: 13px;">Mr Finfit — Finance Fit. Business Hit.</p>
  `;
  return { subject, html };
}

function invoiceEmailTemplate({ customerName, invoiceNo }) {
  const subject = `FinFit Invoice ${invoiceNo}`;
  const html = `
    <div style="margin-bottom: 16px;">
      <img src="https://dashboard.mrfinfit.in/logo%20(2).png" alt="FinFit" style="height: 40px;">
    </div>
    <p>Hi ${customerName || "there"},</p>
    <p>Please find your invoice <strong>${invoiceNo}</strong> attached as a PDF.</p>
    <p style="color: #888; font-size: 13px;">Mr Finfit — Finance Fit. Business Hit.</p>
  `;
  return { subject, html };
}

// Service request approved / rejected notice sent to the client when an admin
// acts on their application from the Service Requests tab.
function statusEmailTemplate({ customerName, requestId, status }) {
  const ref = String(requestId || "").slice(0, 8);
  const rejected = status === "REJECTED";

  const subject = rejected
    ? `FinFit service request ${ref} — not approved`
    : `FinFit service request ${ref} — approved`;

  const body = rejected
    ? `Your service request <strong>#${ref}</strong> has been rejected due to failure to verify the identity documents. Please reapply after 24 hours.`
    : `Your service request <strong>#${ref}</strong> has been approved. Your documents are verified and our team will contact you for the further procedure.`;

  const html = `
    <div style="margin-bottom: 16px;">
      <img src="https://dashboard.mrfinfit.in/logo%20(2).png" alt="FinFit" style="height: 40px;">
    </div>
    <p>Hi ${customerName || "there"},</p>
    <p>${body}</p>
    <p style="color: #888; font-size: 13px;">Mr Finfit — Finance Fit. Business Hit.</p>
  `;
  return { subject, html };
}

function otpEmailTemplate({ otp }) {
  const subject = `Your FinFit Login OTP: ${otp}`;
  const html = `
    <div style="margin-bottom: 16px;">
      <img src="https://dashboard.mrfinfit.in/logo%20(2).png" alt="FinFit" style="height: 40px;">
    </div>
    <p>Your 6-digit OTP code for FinFit Portal is: <strong style="font-size: 20px; color: #00B774;">${otp}</strong></p>
    <p style="color: #888; font-size: 13px;">Valid for 5 minutes. Do not share this code with anyone.</p>
  `;
  return { subject, html };
}

module.exports = { sendEmail, receiptEmailTemplate, invoiceEmailTemplate, statusEmailTemplate, otpEmailTemplate };
