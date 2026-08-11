export type TransactionalEmailType =
  | "REQUEST_APPROVED"
  | "REQUEST_DENIED"
  | "INVOICE_GENERATED"
  | "PAYMENT_RECEIVED";

export type EmailJobStatus =
  | "queued"
  | "claiming"
  | "validating"
  | "sending"
  | "sent"
  | "failed"
  | "skipped_duplicate"
  | "rejected_safety_gate"
  | "rejected_stale_recipient";

export interface EmailJobPayload {
  email_type: TransactionalEmailType;
  client_id: string;
  request_id?: string;
  invoice_id?: string;
  payment_id?: string;
  denial_reason?: string;
  idempotency_key: string;
  metadata?: Record<string, any>;
}

export interface EmailJobRecord {
  id: string;
  email_type: TransactionalEmailType;
  client_id: string;
  request_id: string | null;
  invoice_id: string | null;
  payment_id: string | null;
  recipient_email: string;
  recipient_name: string;
  subject: string;
  html_content: string;
  text_content: string;
  status: EmailJobStatus;
  idempotency_key: string;
  provider_idempotency_key: string;
  claimed_by_worker?: string | null;
  provider_message_id: string | null;
  financial_total?: number | null;
  error_message: string | null;
  created_at: string;
  sent_at: string | null;
}

export interface EmailSafetyGateResult {
  allowed: boolean;
  errorCode?: string;
  reason?: string;
  resolvedClientEmail?: string;
  resolvedClientName?: string;
  financialTotal?: number;
}
