import { Route } from "@/lib/framework/decorators/route";
import { Service } from "@/lib/framework/decorators/service";
import { ok, fail } from "@/lib/utils/response";
import type { Ctx } from "@/lib/framework/ctx";
import { isAuthError, requireRole } from "@/lib/utils/auth-middleware";
import { EmailOutboxService } from "./email-outbox.service";
import { EmailJobPayload, TransactionalEmailType } from "./email.types";

@Service()
export class EmailService {
  /**
   * 1. Trigger Transactional Email Endpoint: POST /api/email/trigger
   */
  @Route("post", "/email/trigger")
  async triggerEmailEvent(c: Ctx) {
    try {
      await requireRole(c, "ADMIN");
      const body = await c.req.json();
      const emailType = body.email_type as TransactionalEmailType;
      const clientId = body.client_id as string;
      const requestId = body.request_id as string | undefined;
      const invoiceId = body.invoice_id as string | undefined;
      const paymentId = body.payment_id as string | undefined;
      const denialReason = body.denial_reason as string | undefined;
      let idempotencyKey = body.idempotency_key as string | undefined;

      if (!emailType || !clientId) {
        return fail(c, "Missing required parameters: email_type and client_id are mandatory.", 400);
      }

      const validTypes: TransactionalEmailType[] = [
        "REQUEST_APPROVED",
        "REQUEST_DENIED",
        "INVOICE_GENERATED",
        "PAYMENT_RECEIVED",
      ];

      if (!validTypes.includes(emailType)) {
        return fail(c, `Invalid email_type '${emailType}'. Must be one of: ${validTypes.join(", ")}`, 400);
      }

      if (!idempotencyKey) {
        idempotencyKey = `${emailType}:${clientId}:${requestId || invoiceId || paymentId || Date.now()}`;
      }

      const payload: EmailJobPayload = {
        email_type: emailType,
        client_id: clientId,
        request_id: requestId,
        invoice_id: invoiceId,
        payment_id: paymentId,
        denial_reason: denialReason,
        idempotency_key: idempotencyKey,
      };

      const jobRecord = await EmailOutboxService.enqueueAndDispatch(payload);

      if (jobRecord.status === "rejected_safety_gate") {
        return fail(c, `Safety Gate Rejected: ${jobRecord.error_message}`, 422);
      }

      return ok(c, {
        success: true,
        job_id: jobRecord.id,
        status: jobRecord.status,
        email_type: jobRecord.email_type,
        recipient_email: jobRecord.recipient_email,
        idempotency_key: jobRecord.idempotency_key,
        provider_message_id: jobRecord.provider_message_id,
        sent_at: jobRecord.sent_at,
      }, 201);
    } catch (e) {
      if (isAuthError(e)) return e.response;
      return fail(c, "Internal server error triggering transactional email.", 500);
    }
  }

  /**
   * 2. Query Email Job Status Endpoint: GET /api/email/jobs/:id
   */
  @Route("get", "/email/jobs/:id")
  async getEmailJobStatus(c: Ctx) {
    try {
      await requireRole(c, "ADMIN");
      const id = c.req.param("id");
      const job = EmailOutboxService.getJobById(id);

      if (!job) {
        return fail(c, "Email job record not found.", 404);
      }

      return ok(c, {
        id: job.id,
        email_type: job.email_type,
        client_id: job.client_id,
        recipient_email: job.recipient_email,
        recipient_name: job.recipient_name,
        subject: job.subject,
        status: job.status,
        idempotency_key: job.idempotency_key,
        provider_message_id: job.provider_message_id,
        created_at: job.created_at,
        sent_at: job.sent_at,
        error_message: job.error_message,
      });
    } catch (e) {
      if (isAuthError(e)) return e.response;
      return fail(c, "Internal server error.", 500);
    }
  }

  /**
   * 3. Retrieve Audit Logs Endpoint: GET /api/email/audit-logs
   */
  @Route("get", "/email/audit-logs")
  async getAuditLogs(c: Ctx) {
    try {
      await requireRole(c, "ADMIN");
      const logs = EmailOutboxService.getAuditLogs();
      return ok(c, {
        total: logs.length,
        logs: logs.map((j) => ({
          id: j.id,
          email_type: j.email_type,
          client_id: j.client_id,
          recipient_email: j.recipient_email,
          subject: j.subject,
          status: j.status,
          idempotency_key: j.idempotency_key,
          sent_at: j.sent_at,
          created_at: j.created_at,
        })),
      });
    } catch (e) {
      if (isAuthError(e)) return e.response;
      return fail(c, "Internal server error.", 500);
    }
  }
}
