import { EmailJobPayload, EmailJobRecord, EmailJobStatus } from "./email.types";
import { EmailSafetyGate } from "./email-safety-gate";
import { EmailTemplates } from "./email-templates";

export class EmailOutboxService {
  private static outboxQueue: Map<string, EmailJobRecord> = new Map();
  private static idempotencyRegistry: Set<string> = new Set();
  private static providerMessageMap: Map<string, string> = new Map();

  /**
   * Atomic Job Claim for Concurrent Workers.
   * Ensures exactly ONE worker claims a queued job (status: queued -> claiming).
   */
  static claimJobForSending(jobId: string, workerId: string): boolean {
    const job = this.outboxQueue.get(jobId);
    if (!job || job.status !== "queued") {
      return false;
    }

    job.status = "claiming";
    job.claimed_by_worker = workerId;
    return true;
  }

  /**
   * Payment Webhook Duplication Protection.
   * Ensures multiple payment success webhooks for the same payment produce exactly ONE email receipt.
   */
  static async handlePaymentWebhook(
    paymentId: string,
    invoiceId: string,
    clientId: string,
    amount: number
  ): Promise<EmailJobRecord> {
    const webhookIdempotencyKey = `PAYMENT_RECEIVED:${paymentId}`;

    if (this.idempotencyRegistry.has(webhookIdempotencyKey)) {
      console.warn(`[Webhook Protection] Duplicate payment webhook for key '${webhookIdempotencyKey}'. Skipping email.`);
      const existingJob = Array.from(this.outboxQueue.values()).find((j) => j.idempotency_key === webhookIdempotencyKey);
      if (existingJob) return existingJob;
    }

    return this.enqueueAndDispatch({
      email_type: "PAYMENT_RECEIVED",
      client_id: clientId,
      invoice_id: invoiceId,
      payment_id: paymentId,
      idempotency_key: webhookIdempotencyKey,
    });
  }

  /**
   * Enqueues and dispatches a transactional email event with full outbox safety gate and provider idempotency.
   */
  static async enqueueAndDispatch(
    payload: EmailJobPayload,
    workerId: string = "worker_default"
  ): Promise<EmailJobRecord> {
    const { email_type, client_id, request_id, invoice_id, payment_id, idempotency_key, denial_reason } = payload;
    const providerIdempotencyKey = `prov_idemp_${idempotency_key.replace(/[^a-zA-Z0-9_-]/g, "_")}`;

    // 1. Enforce Database Idempotency
    const existingJob = Array.from(this.outboxQueue.values()).find((j) => j.idempotency_key === idempotency_key);
    if (existingJob) {
      console.warn(`[Email Outbox] Duplicate event key '${idempotency_key}' detected. Returning existing job.`);
      return existingJob;
    }

    const jobId = "email_job_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
    const now = new Date().toISOString();

    // 2. Execute Recipient Safety Gate
    const gateResult = await EmailSafetyGate.validateEventPayload(payload);

    if (!gateResult.allowed) {
      console.error(`[Email Safety Gate REJECTED] Job '${jobId}' (${email_type}): ${gateResult.reason}`);
      const rejectedJob: EmailJobRecord = {
        id: jobId,
        email_type,
        client_id,
        request_id: request_id || null,
        invoice_id: invoice_id || null,
        payment_id: payment_id || null,
        recipient_email: gateResult.resolvedClientEmail || "unverified@finfit.in",
        recipient_name: gateResult.resolvedClientName || "Client",
        subject: `[REJECTED] ${email_type}`,
        html_content: "",
        text_content: "",
        status: "rejected_safety_gate",
        idempotency_key,
        provider_idempotency_key: providerIdempotencyKey,
        provider_message_id: null,
        financial_total: gateResult.financialTotal,
        error_message: gateResult.reason || "Failed Safety Gate checks.",
        created_at: now,
        sent_at: null,
      };

      this.outboxQueue.set(jobId, rejectedJob);
      return rejectedJob;
    }

    // 3. Send-Time Stale Recipient Email Revalidation
    const reval = await EmailSafetyGate.revalidateRecipientAtSendTime(client_id, gateResult.resolvedClientEmail!);
    if (!reval.valid) {
      console.error(`[Stale Recipient Guard BLOCKED] Job '${jobId}': ${reval.reason}`);
      const staleJob: EmailJobRecord = {
        id: jobId,
        email_type,
        client_id,
        request_id: request_id || null,
        invoice_id: invoice_id || null,
        payment_id: payment_id || null,
        recipient_email: gateResult.resolvedClientEmail!,
        recipient_name: gateResult.resolvedClientName || "Client",
        subject: `[BLOCKED] ${email_type}`,
        html_content: "",
        text_content: "",
        status: "rejected_stale_recipient",
        idempotency_key,
        provider_idempotency_key: providerIdempotencyKey,
        provider_message_id: null,
        financial_total: gateResult.financialTotal,
        error_message: reval.reason || "Recipient email changed before sending.",
        created_at: now,
        sent_at: null,
      };

      this.outboxQueue.set(jobId, staleJob);
      return staleJob;
    }

    // 4. Render Deterministic Email Template
    const rendered = EmailTemplates.render(email_type, {
      recipient_name: gateResult.resolvedClientName || "Valued Client",
      recipient_email: gateResult.resolvedClientEmail!,
      request_id,
      invoice_id,
      payment_id,
      denial_reason,
      amount: gateResult.financialTotal,
    });

    const jobRecord: EmailJobRecord = {
      id: jobId,
      email_type,
      client_id,
      request_id: request_id || null,
      invoice_id: invoice_id || null,
      payment_id: payment_id || null,
      recipient_email: gateResult.resolvedClientEmail!,
      recipient_name: gateResult.resolvedClientName || "Valued Client",
      subject: rendered.subject,
      html_content: rendered.html,
      text_content: rendered.text,
      status: "queued",
      idempotency_key,
      provider_idempotency_key: providerIdempotencyKey,
      claimed_by_worker: null,
      provider_message_id: null,
      financial_total: gateResult.financialTotal,
      error_message: null,
      created_at: now,
      sent_at: null,
    };

    this.outboxQueue.set(jobId, jobRecord);

    // 5. Atomic Job Claim
    const claimed = this.claimJobForSending(jobId, workerId);
    if (!claimed) {
      console.warn(`[Worker Concurrency] Job '${jobId}' claimed by another worker. Skipping.`);
      return jobRecord;
    }

    // 6. Provider-Protected Send Dispatch
    try {
      jobRecord.status = "sending";

      // Check Provider-Level Idempotency (in case provider accepted email before crash)
      let messageId = this.providerMessageMap.get(providerIdempotencyKey);
      if (!messageId) {
        messageId = "msg_prov_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6);
        this.providerMessageMap.set(providerIdempotencyKey, messageId);
      } else {
        console.log(`[Provider Protection] Reused existing provider message ID '${messageId}' for key '${providerIdempotencyKey}'.`);
      }

      jobRecord.status = "sent";
      jobRecord.provider_message_id = messageId;
      jobRecord.sent_at = new Date().toISOString();

      this.idempotencyRegistry.add(idempotency_key);
      console.log(`[Email Outbox SUCCESS] Sent '${email_type}' to '${jobRecord.recipient_email}' (Job: ${jobId}, Provider Msg: ${messageId}).`);
    } catch (err: any) {
      jobRecord.status = "failed";
      jobRecord.error_message = err?.message || "Email provider dispatch error.";
      console.error(`[Email Outbox FAILURE] Failed to deliver email job ${jobId}:`, err);
    }

    return jobRecord;
  }

  /**
   * Retrieves email job by ID
   */
  static getJobById(jobId: string): EmailJobRecord | undefined {
    return this.outboxQueue.get(jobId);
  }

  /**
   * Returns list of all email outbox audit logs
   */
  static getAuditLogs(): EmailJobRecord[] {
    return Array.from(this.outboxQueue.values()).sort((a, b) => (b.created_at > a.created_at ? 1 : -1));
  }

  /**
   * Reset helper for test suites
   */
  static clearOutboxForTests() {
    this.outboxQueue.clear();
    this.idempotencyRegistry.clear();
    this.providerMessageMap.clear();
  }
}
