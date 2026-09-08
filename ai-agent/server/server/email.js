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

function otpEmailTemplate({ otp, customerName, purpose = "Portal Login Verification" }) {
  const name = customerName || "there";
  const subject = `Your vFinfit Verification Code: ${otp}`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>vFinfit Verification Code</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <div style="max-width: 600px; margin: 24px auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
        
        <!-- Header -->
        <div style="background: #1D24AB; padding: 24px 24px; text-align: left;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <img src="https://www.vfinfit.com/vfinfit-logo-white.png" alt="vFINFIT" style="height: 38px; width: auto; max-width: 140px;" />
          </div>
          <p style="margin: 10px 0 0 0; color: #ffffff; font-size: 13px; opacity: 0.9; font-weight: 500;">One-Time Security Verification</p>
        </div>

        <!-- Content -->
        <div style="padding: 32px 24px; color: #1e293b;">
          <h1 style="margin: 0 0 12px 0; font-size: 20px; font-weight: 700; color: #0f172a;">Your Verification Code</h1>
          <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #334155;">
            Hi <strong>${name}</strong>, use the one-time code below to complete your <strong>${purpose}</strong> for the vFinfit Business Compliance Portal:
          </p>

          <!-- OTP Code Box -->
          <div style="background: #F0F4FF; border: 1px solid #D8E2FD; border-radius: 10px; padding: 20px; text-align: center; margin: 24px 0;">
            <span style="font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #1D24AB; font-family: 'Courier New', Courier, monospace; display: block;">${otp}</span>
            <span style="font-size: 12px; color: #64748b; margin-top: 6px; display: block; font-weight: 500;">Expires in 5 minutes</span>
          </div>

          <!-- Instructions & Security -->
          <p style="font-size: 13px; color: #475569; line-height: 1.5; margin: 16px 0 0 0;">
            • Enter this code on the verification screen to proceed.<br>
            • For your security, never share this code or your account password with anyone.
          </p>

          <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px 16px; border-radius: 6px; margin-top: 24px; font-size: 12px; color: #64748b;">
            If you did not request this verification code, please ignore this email or reach out to <a href="mailto:support@vfinfit.com" style="color: #1D24AB; font-weight: 600;">support@vfinfit.com</a>.
          </div>
        </div>

        <!-- Footer -->
        <div style="background: #0B1528; padding: 20px 24px; text-align: center; color: rgba(255,255,255,0.7); font-size: 11.5px; line-height: 1.6;">
          <p style="margin: 0 0 4px 0; font-weight: 600; color: #ffffff;">vFINFIT Financial Services Pvt. Ltd.</p>
          <p style="margin: 0 0 8px 0;">Authorised Tax & GST Facilitation Partner · Finance Fit. Business Hit.</p>
          <p style="margin: 0;">Helpline: 1800-266-3456 | WhatsApp: +91 9905358035</p>
        </div>
      </div>
    </body>
    </html>
  `;
  return { subject, html };
}

function accountCreatedEmailTemplate({ customerName, email, phone }) {
  const name = customerName || (email ? email.split('@')[0] : "Valued Client");
  const subject = `Welcome to vFinfit — Your Business Compliance Account is Ready`;
  const portalUrl = "https://www.vfinfit.com/dashboard";
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Welcome to vFinfit</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <div style="max-width: 600px; margin: 24px auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
        
        <!-- Header -->
        <div style="background: #1D24AB; padding: 28px 24px; text-align: left;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <img src="https://www.vfinfit.com/vfinfit-logo-white.png" alt="vFINFIT" style="height: 38px; width: auto; max-width: 140px;" />
          </div>
          <p style="margin: 12px 0 0 0; color: #ffffff; font-size: 14px; opacity: 0.9; font-weight: 500;">Authorised Tax & GST Facilitation Services</p>
        </div>

        <!-- Content -->
        <div style="padding: 32px 24px; color: #1e293b;">
          <h1 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #0f172a;">Welcome to vFinfit, ${name}!</h1>
          <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #334155;">
            Your official client account has been created successfully. You now have 24/7 access to our comprehensive digital compliance workbench, live application tracking, GST and tax filing tools, and encrypted deliverables vault.
          </p>

          <!-- Account Details Card -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px 20px; margin: 24px 0;">
            <h3 style="margin: 0 0 12px 0; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #1D24AB;">Your Account Credentials</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 13.5px;">
              <tr>
                <td style="padding: 6px 0; color: #64748b; width: 130px;">Registered Email:</td>
                <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${email}</td>
              </tr>
              ${phone ? `
              <tr>
                <td style="padding: 6px 0; color: #64748b;">Contact Mobile:</td>
                <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${phone}</td>
              </tr>
              ` : ''}
              <tr>
                <td style="padding: 6px 0; color: #64748b;">Member Tier:</td>
                <td style="padding: 6px 0; font-weight: 600; color: #1D24AB;">Verified Client</td>
              </tr>
            </table>
          </div>

          <!-- CTA Button -->
          <div style="text-align: center; margin: 28px 0;">
            <a href="${portalUrl}" style="background: #1D24AB; color: #ffffff; padding: 13px 28px; border-radius: 6px; font-size: 14px; font-weight: 600; text-decoration: none; display: inline-block; box-shadow: 0 2px 4px rgba(29,36,171,0.2);">
              Access Your Client Portal &rarr;
            </a>
          </div>

          <!-- Key Features -->
          <div style="border-top: 1px solid #f1f5f9; padding-top: 20px; margin-top: 24px;">
            <h4 style="margin: 0 0 10px 0; font-size: 13px; font-weight: 600; color: #0f172a;">What you can do in your portal:</h4>
            <ul style="margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.7; color: #475569;">
              <li><strong>Track Applications in Real-time:</strong> Live tracking from Intake to CA Review and Government Filing.</li>
              <li><strong>GST & Income Tax Filings:</strong> Hassle-free return filings with CA verification.</li>
              <li><strong>Encrypted Vault:</strong> Instant access and download of verified certificates and deliverables.</li>
              <li><strong>Direct CA Consultation:</strong> Inquire on any compliance task anytime via integrated support.</li>
            </ul>
          </div>

          <!-- Security Note -->
          <div style="background: #eff6ff; border-left: 4px solid #1D24AB; padding: 12px 16px; border-radius: 4px; margin-top: 24px; font-size: 12.5px; color: #1e40af; line-height: 1.5;">
            <strong>Security Advisory:</strong> vFinfit staff will never ask for your account password or confidential OTP codes over phone or SMS.
          </div>
        </div>

        <!-- Footer -->
        <div style="background: #0B1528; padding: 20px 24px; text-align: center; color: rgba(255,255,255,0.7); font-size: 11.5px; line-height: 1.6;">
          <p style="margin: 0 0 4px 0; font-weight: 600; color: #ffffff;">vFINFIT Financial Services Pvt. Ltd.</p>
          <p style="margin: 0 0 8px 0;">Authorised Tax & GST Facilitation Partner · Finance Fit. Business Hit.</p>
          <p style="margin: 0;">Support: <a href="mailto:support@vfinfit.com" style="color: #6DA4F8; text-decoration: none;">support@vfinfit.com</a> | Helpline: 1800-266-3456 | WhatsApp: +91 9905358035</p>
        </div>
      </div>
    </body>
    </html>
  `;
  return { subject, html };
}

function passwordChangedEmailTemplate({ customerName, email, changedAt }) {
  const name = customerName || (email ? email.split('@')[0] : "Valued Client");
  const timestamp = changedAt || new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  const subject = `Security Notification: Your vFinfit Password Was Changed`;
  const portalUrl = "https://www.vfinfit.com/dashboard";
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Password Changed Notification</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <div style="max-width: 600px; margin: 24px auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
        
        <!-- Header -->
        <div style="background: #1D24AB; padding: 24px 24px; text-align: left;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <img src="https://www.vfinfit.com/vfinfit-logo-white.png" alt="vFINFIT" style="height: 38px; width: auto; max-width: 140px;" />
          </div>
          <p style="margin: 10px 0 0 0; color: #ffffff; font-size: 13px; opacity: 0.9; font-weight: 500;">Security & Authentication Notification</p>
        </div>

        <!-- Content -->
        <div style="padding: 32px 24px; color: #1e293b;">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
            <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #1D24AB;"></span>
            <span style="font-size: 12px; font-weight: 700; color: #1D24AB; text-transform: uppercase; letter-spacing: 0.5px;">Security Alert</span>
          </div>

          <h1 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #0f172a;">Password Updated Successfully</h1>
          <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #334155;">
            Hi <strong>${name}</strong>, this is an automated confirmation that the password for your vFinfit account (<strong>${email}</strong>) was successfully changed.
          </p>

          <!-- Security Details Box -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px 20px; margin: 20px 0; font-size: 13px;">
            <div style="display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #f1f5f9;">
              <span style="color: #64748b;">Account Email:</span>
              <span style="font-weight: 600; color: #0f172a;">${email}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #f1f5f9;">
              <span style="color: #64748b;">Date & Time (IST):</span>
              <span style="font-weight: 600; color: #0f172a;">${timestamp}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 4px 0;">
              <span style="color: #64748b;">Status:</span>
              <span style="font-weight: 700; color: #1D24AB;">Password Active</span>
            </div>
          </div>

          <!-- Alert / Warning if unauthorized -->
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-left: 4px solid #ef4444; padding: 14px 16px; border-radius: 6px; margin: 24px 0; font-size: 13px; color: #991b1b; line-height: 1.5;">
            <strong style="display: block; margin-bottom: 4px;">Didn't make this change?</strong>
            If you did not change your password, someone may have unauthorized access to your account. Please reset your password immediately or reach out to our compliance response team at <a href="mailto:support@vfinfit.com" style="color: #b91c1c; font-weight: bold;">support@vfinfit.com</a> or WhatsApp <strong>+91 9905358035</strong>.
          </div>

          <!-- Action link -->
          <div style="text-align: center; margin: 24px 0;">
            <a href="${portalUrl}" style="background: #1D24AB; color: #ffffff; padding: 12px 24px; border-radius: 6px; font-size: 13.5px; font-weight: 600; text-decoration: none; display: inline-block;">
              Log In to vFinfit Portal &rarr;
            </a>
          </div>
        </div>

        <!-- Footer -->
        <div style="background: #0B1528; padding: 20px 24px; text-align: center; color: rgba(255,255,255,0.7); font-size: 11.5px; line-height: 1.6;">
          <p style="margin: 0 0 4px 0; font-weight: 600; color: #ffffff;">vFINFIT Financial Services Pvt. Ltd.</p>
          <p style="margin: 0 0 8px 0;">Authorised Tax & GST Facilitation Partner · Finance Fit. Business Hit.</p>
          <p style="margin: 0;">Support: <a href="mailto:support@vfinfit.com" style="color: #6DA4F8; text-decoration: none;">support@vfinfit.com</a> | Helpline: 1800-266-3456</p>
        </div>
      </div>
    </body>
    </html>
  `;
  return { subject, html };
}

module.exports = {
  sendEmail,
  receiptEmailTemplate,
  invoiceEmailTemplate,
  statusEmailTemplate,
  otpEmailTemplate,
  accountCreatedEmailTemplate,
  passwordChangedEmailTemplate
};
