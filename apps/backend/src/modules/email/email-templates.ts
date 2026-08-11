import { TransactionalEmailType } from "./email.types";

export interface TemplateData {
  recipient_name: string;
  recipient_email: string;
  request_id?: string | null;
  invoice_id?: string | null;
  payment_id?: string | null;
  denial_reason?: string | null;
  service_name?: string;
  amount?: number | null;
  subtotal?: number | null;
  tax?: number | null;
  due_date?: string;
  payment_date?: string;
  portal_url?: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export class EmailTemplates {
  private static brandHeader(): string {
    return `
      <div style="background-color:#0f172a;padding:24px;text-align:center;border-top-left-radius:8px;border-top-right-radius:8px">
        <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:700;letter-spacing:-0.5px">FinFit Financial & Document Services</h1>
        <p style="color:#94a3b8;margin:4px 0 0 0;font-size:13px">Official Transactional Notification</p>
      </div>
    `;
  }

  private static brandFooter(): string {
    return `
      <div style="background-color:#f8fafc;padding:20px;text-align:center;border-bottom-left-radius:8px;border-bottom-right-radius:8px;border-top:1px solid #e2e8f0;margin-top:24px">
        <p style="color:#64748b;font-size:12px;margin:0">FinFit Services • Customer Portal & Audit Trail</p>
        <p style="color:#94a3b8;font-size:11px;margin:4px 0 0 0">This is an automated system email. Please do not reply directly to this message.</p>
      </div>
    `;
  }

  static render(type: TransactionalEmailType, data: TemplateData): RenderedEmail {
    const portalUrl = data.portal_url || "https://finfit.in/dashboard";
    const name = data.recipient_name || "Valued Client";
    const now = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

    switch (type) {
      case "REQUEST_APPROVED": {
        const reqId = data.request_id || "REQ-001";
        const serviceName = data.service_name || "Document Processing Service";
        const subject = `Service Request Approved — ${reqId}`;
        const html = `
          <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px">
            ${this.brandHeader()}
            <div style="padding:32px 24px">
              <h2 style="color:#1e293b;margin:0 0 16px 0;font-size:20px">Dear ${name},</h2>
              <p style="color:#334155;font-size:15px;line-height:1.6;margin:0 0 20px 0">
                Great news! Your service request <strong>#${reqId}</strong> for <strong>${serviceName}</strong> has been officially approved by our operations team.
              </p>
              <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;padding:16px;margin:0 0 24px 0">
                <p style="margin:0;color:#166534;font-size:14px;font-weight:600">Status: APPROVED</p>
                <p style="margin:4px 0 0 0;color:#15803d;font-size:13px">Approved Date: ${now}</p>
              </div>
              <p style="color:#334155;font-size:14px;line-height:1.6;margin:0 0 24px 0">
                Our team has initiated document processing. You can track live progress and access deliverables directly in your FinFit portal.
              </p>
              <div style="text-align:center">
                <a href="${portalUrl}" style="background:#3b82f6;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:6px;font-weight:600;display:inline-block;font-size:14px">Open Client Portal</a>
              </div>
            </div>
            ${this.brandFooter()}
          </div>
        `;
        const text = `Dear ${name},\n\nYour service request #${reqId} for ${serviceName} has been APPROVED.\n\nTrack progress: ${portalUrl}\n\nFinFit Services`;
        return { subject, html, text };
      }

      case "REQUEST_DENIED": {
        const reqId = data.request_id || "REQ-001";
        const serviceName = data.service_name || "Document Processing Service";
        const reason = data.denial_reason || "Required verification documents were missing or unclear.";
        const subject = `Service Request Update — ${reqId}`;
        const html = `
          <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px">
            ${this.brandHeader()}
            <div style="padding:32px 24px">
              <h2 style="color:#1e293b;margin:0 0 16px 0;font-size:20px">Dear ${name},</h2>
              <p style="color:#334155;font-size:15px;line-height:1.6;margin:0 0 20px 0">
                We are writing regarding your service request <strong>#${reqId}</strong> for <strong>${serviceName}</strong>.
              </p>
              <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:16px;margin:0 0 24px 0">
                <p style="margin:0;color:#991b1b;font-size:14px;font-weight:600">Status: DENIED</p>
                <p style="margin:6px 0 0 0;color:#7f1d1d;font-size:13.5px"><strong>Reason:</strong> ${reason}</p>
              </div>
              <p style="color:#334155;font-size:14px;line-height:1.6;margin:0 0 24px 0">
                You may submit an updated request with corrected information or clearer documents through your account.
              </p>
              <div style="text-align:center">
                <a href="${portalUrl}" style="background:#475569;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:6px;font-weight:600;display:inline-block;font-size:14px">Manage Request</a>
              </div>
            </div>
            ${this.brandFooter()}
          </div>
        `;
        const text = `Dear ${name},\n\nYour request #${reqId} was denied.\nReason: ${reason}\n\nResubmit: ${portalUrl}\n\nFinFit Services`;
        return { subject, html, text };
      }

      case "INVOICE_GENERATED": {
        const invId = data.invoice_id || "INV-1001";
        const amt = data.amount ? `₹${data.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}` : "₹1,500.00";
        const dueDate = data.due_date || now;
        const subject = `Tax Invoice #${invId} — FinFit Financial Services`;
        const html = `
          <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px">
            ${this.brandHeader()}
            <div style="padding:32px 24px">
              <h2 style="color:#1e293b;margin:0 0 16px 0;font-size:20px">Tax Invoice Generated</h2>
              <p style="color:#334155;font-size:15px;line-height:1.6;margin:0 0 20px 0">
                Dear ${name}, a new tax invoice <strong>#${invId}</strong> has been issued to your account.
              </p>
              <table style="width:100%;border-collapse:collapse;margin:0 0 24px 0;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px">
                <tr><td style="padding:12px 16px;color:#64748b;font-size:13.5px">Invoice ID</td><td style="padding:12px 16px;color:#0f172a;font-weight:600;text-align:right">${invId}</td></tr>
                <tr><td style="padding:12px 16px;color:#64748b;font-size:13.5px;border-top:1px solid #e2e8f0">Total Payable</td><td style="padding:12px 16px;color:#2563eb;font-weight:700;font-size:16px;text-align:right;border-top:1px solid #e2e8f0">${amt}</td></tr>
                <tr><td style="padding:12px 16px;color:#64748b;font-size:13.5px;border-top:1px solid #e2e8f0">Due Date</td><td style="padding:12px 16px;color:#0f172a;text-align:right;border-top:1px solid #e2e8f0">${dueDate}</td></tr>
              </table>
              <div style="text-align:center">
                <a href="${portalUrl}" style="background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:6px;font-weight:600;display:inline-block;font-size:14px">View & Pay Invoice</a>
              </div>
            </div>
            ${this.brandFooter()}
          </div>
        `;
        const text = `Dear ${name},\n\nNew Tax Invoice #${invId} issued.\nTotal: ${amt}\nDue: ${dueDate}\n\nPay online: ${portalUrl}\n\nFinFit Services`;
        return { subject, html, text };
      }

      case "PAYMENT_RECEIVED": {
        const payId = data.payment_id || "PAY-5001";
        const invId = data.invoice_id || "INV-1001";
        const amt = data.amount ? `₹${data.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}` : "₹1,500.00";
        const payDate = data.payment_date || now;
        const subject = `Official Payment Receipt — #${payId}`;
        const html = `
          <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px">
            ${this.brandHeader()}
            <div style="padding:32px 24px">
              <h2 style="color:#1e293b;margin:0 0 16px 0;font-size:20px">Payment Receipt Confirmed</h2>
              <p style="color:#334155;font-size:15px;line-height:1.6;margin:0 0 20px 0">
                Dear ${name}, thank you for your payment. This email serves as your official payment receipt for invoice <strong>#${invId}</strong>.
              </p>
              <table style="width:100%;border-collapse:collapse;margin:0 0 24px 0;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:6px">
                <tr><td style="padding:12px 16px;color:#047857;font-size:13.5px">Receipt ID</td><td style="padding:12px 16px;color:#065f46;font-weight:600;text-align:right">${payId}</td></tr>
                <tr><td style="padding:12px 16px;color:#047857;font-size:13.5px;border-top:1px solid #a7f3d0">Invoice Ref</td><td style="padding:12px 16px;color:#065f46;font-weight:600;text-align:right">${invId}</td></tr>
                <tr><td style="padding:12px 16px;color:#047857;font-size:13.5px;border-top:1px solid #a7f3d0">Amount Received</td><td style="padding:12px 16px;color:#047857;font-weight:700;font-size:16px;text-align:right;border-top:1px solid #a7f3d0">${amt}</td></tr>
                <tr><td style="padding:12px 16px;color:#047857;font-size:13.5px;border-top:1px solid #a7f3d0">Payment Date</td><td style="padding:12px 16px;color:#065f46;text-align:right;border-top:1px solid #a7f3d0">${payDate}</td></tr>
              </table>
              <div style="text-align:center">
                <a href="${portalUrl}" style="background:#059669;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:6px;font-weight:600;display:inline-block;font-size:14px">Download PDF Receipt</a>
              </div>
            </div>
            ${this.brandFooter()}
          </div>
        `;
        const text = `Dear ${name},\n\nPayment Receipt #${payId} confirmed for Invoice #${invId}.\nAmount Paid: ${amt}\nDate: ${payDate}\n\nDownload: ${portalUrl}\n\nFinFit Services`;
        return { subject, html, text };
      }
    }
  }
}
