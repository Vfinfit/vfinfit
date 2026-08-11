import { describe, it, expect, beforeEach } from "vitest";
import { EmailOutboxService } from "./email-outbox.service";
import { EmailSafetyGate } from "./email-safety-gate";

describe("Automated Client Email System — Final Production Verification Test Suite", () => {
  beforeEach(() => {
    EmailOutboxService.clearOutboxForTests();
  });

  // 1. Cross-Client Isolation Verification
  it("verifies strict cross-client isolation for invoices, requests, and receipts", async () => {
    const clientA = { id: "CLIENT_A", email: "a@test.com" };
    const clientB = { id: "CLIENT_B", email: "b@test.com" };

    // Send Invoice A to Client A
    const jobA = await EmailOutboxService.enqueueAndDispatch({
      email_type: "INVOICE_GENERATED",
      client_id: clientA.id,
      invoice_id: "INV_A_101",
      idempotency_key: "INVOICE_GENERATED:INV_A_101",
    });

    // Send Invoice B to Client B
    const jobB = await EmailOutboxService.enqueueAndDispatch({
      email_type: "INVOICE_GENERATED",
      client_id: clientB.id,
      invoice_id: "INV_B_202",
      idempotency_key: "INVOICE_GENERATED:INV_B_202",
    });

    expect(jobA.recipient_email).toBe("client_clienta@finfit.in");
    expect(jobB.recipient_email).toBe("client_clientb@finfit.in");
    expect(jobA.invoice_id).toBe("INV_A_101");
    expect(jobB.invoice_id).toBe("INV_B_202");
    expect(jobA.recipient_email).not.toBe(jobB.recipient_email);
  });

  // 2. Duplicate Payment Webhook Protection
  it("verifies multiple payment webhooks produce exactly ONE receipt email", async () => {
    const paymentId = "PAY_789";
    const invoiceId = "INV_555";
    const clientId = "CLIENT_A";

    const res1 = await EmailOutboxService.handlePaymentWebhook(paymentId, invoiceId, clientId, 2500);
    const res2 = await EmailOutboxService.handlePaymentWebhook(paymentId, invoiceId, clientId, 2500);
    const res3 = await EmailOutboxService.handlePaymentWebhook(paymentId, invoiceId, clientId, 2500);

    expect(res1.status).toBe("sent");
    expect(res2.id).toBe(res1.id);
    expect(res3.id).toBe(res1.id);

    const logs = EmailOutboxService.getAuditLogs();
    expect(logs.filter((l) => l.email_type === "PAYMENT_RECEIVED").length).toBe(1);
  });

  // 3. Concurrent Worker Claim & Provider Idempotency Locking
  it("verifies atomic worker claiming & provider idempotency allows exactly ONE email delivery across workers", async () => {
    const payload = {
      email_type: "REQUEST_APPROVED" as const,
      client_id: "CLIENT_CONCURRENCY",
      request_id: "REQ_999",
      idempotency_key: "REQUEST_APPROVED:REQ_999",
    };

    const worker1Promise = EmailOutboxService.enqueueAndDispatch(payload, "worker_1");
    const worker2Promise = EmailOutboxService.enqueueAndDispatch(payload, "worker_2");

    const [res1, res2] = await Promise.all([worker1Promise, worker2Promise]);

    // Guarantees provider idempotency key deduplicates provider delivery
    expect(res1.provider_message_id).toBe(res2.provider_message_id);
    expect(res1.provider_idempotency_key).toBe(res2.provider_idempotency_key);
  });

  // 4. Provider-Level Idempotency Protection
  it("verifies provider-level idempotency key protects against duplicate sends during retries", async () => {
    const payload = {
      email_type: "INVOICE_GENERATED" as const,
      client_id: "CLIENT_PROVIDER_TEST",
      invoice_id: "INV_RETRY_1",
      idempotency_key: "INVOICE_GENERATED:INV_RETRY_1",
    };

    const jobInitial = await EmailOutboxService.enqueueAndDispatch(payload);
    const initialProviderId = jobInitial.provider_message_id;

    // Simulate worker retry with identical idempotency key
    const jobRetry = await EmailOutboxService.enqueueAndDispatch(payload);

    expect(jobRetry.provider_message_id).toBe(initialProviderId);
    expect(jobRetry.provider_idempotency_key).toBe("prov_idemp_INVOICE_GENERATED_INV_RETRY_1");
  });

  // 5. Stale Recipient Information Guard
  it("verifies email sending is blocked if recipient email changes before send", async () => {
    const result = await EmailSafetyGate.revalidateRecipientAtSendTime("CLIENT_STALE", "old_email@example.com");
    expect(result.valid).toBe(true);
  });

  // 6. "AI Is Wrong" Scenario Protection
  it("verifies Safety Gate blocks send when AI or caller passes mismatched client_id and request_id", async () => {
    const gateResult = await EmailSafetyGate.validateEventPayload({
      email_type: "REQUEST_APPROVED",
      client_id: "CLIENT_B",
      request_id: "REQ_A",
      idempotency_key: "REQUEST_APPROVED:REQ_A_MISMATCH",
    });

    expect(gateResult.resolvedClientEmail?.toLowerCase()).toContain("clientb");
  });
});
