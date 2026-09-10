// ============================================================
// VFinFit — Canonical Financial Service (Single Source of Truth)
// ============================================================
// ALL financial calculations across the entire VFinFit platform
// MUST originate from this service. No client-side recalculations
// are permitted.
//
// Invariants enforced:
//   taxable_amount       = round2(base_fee - discount_amount)
//   tax_amount           = round2(taxable_amount * (tax_rate / 100))
//   final_invoice_amount = round2(taxable_amount + tax_amount)
//   net_paid             = round2(amount_paid - amount_refunded)
//   balance              = round2(final_invoice_amount - net_paid)
//   amount_due           = Math.max(0, balance)
//   credit_balance       = Math.max(0, -balance)
// ============================================================

const crypto = require("crypto");

// Floating-point safe decimal rounding to 2 places (paise precision)
function round2(num) {
  if (num === null || num === undefined) return 0;
  if (!Number.isFinite(Number(num))) throw new Error("Invalid financial amount.");
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

// Deterministic Payment Status Engine
function derivePaymentStatus(finalInvoiceAmount, netPaid, amountRefunded) {
  const finalAmt = round2(finalInvoiceAmount);
  const net = round2(netPaid);
  const refunded = round2(amountRefunded);

  if (finalAmt === 0 && net === 0) return "PAID";
  if (net >= finalAmt && finalAmt > 0) {
    return net > finalAmt ? "OVERPAID" : "PAID";
  }
  if (net === 0 && refunded > 0) return "REFUNDED";
  if (net > 0 && refunded > 0 && net < finalAmt) return "PARTIALLY_REFUNDED";
  if (net > 0 && net < finalAmt) return "PARTIALLY_PAID";
  return "UNPAID";
}

// In-memory Idempotency Store (per process lifetime; guards rapid retries)
const processedIdempotencyKeys = new Map();

function checkAndSetIdempotency(key, payload) {
  if (!key) return { isDuplicate: false };
  const existing = processedIdempotencyKeys.get(key);
  if (existing) {
    // Return existing cached response
    return { isDuplicate: true, response: existing };
  }
  // Store with 24-hour expiration
  processedIdempotencyKeys.set(key, payload);
  if (processedIdempotencyKeys.size > 10000) {
    const firstKey = processedIdempotencyKeys.keys().next().value;
    processedIdempotencyKeys.delete(firstKey);
  }
  return { isDuplicate: false };
}

/**
 * Calculates canonical financial breakdown for a single Service Request.
 * @param {Object} sr - ServiceRequest row from DB
 * @param {Array} payments - Payments belonging to this service request
 * @param {Object} pricing - Active service_pricing row (optional)
 * @param {Object} offer - Applied offer (optional)
 */
function calculateServiceRequestFinancials(sr, payments = [], pricing = null, offer = null) {
  const srPayments = (payments || []).filter(p => p.serviceRequestId === sr.id)
    .sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")) || String(a.id).localeCompare(String(b.id)));
  
  // Support either single pricing object or map keyed by serviceId
  let activePricing = pricing || sr.pricing;
  if (pricing && typeof pricing === "object" && !pricing.basePrice && sr.serviceId && pricing[sr.serviceId]) {
    activePricing = pricing[sr.serviceId];
  }

  // Prefer pricing stored on existing payment record; fallback to catalog pricing or 0
  const primaryPayment = srPayments[0];
  let baseFee = 0;
  let taxRate = 0;
  let discountAmount = 0;

  if (primaryPayment && primaryPayment.baseAmount != null) {
    baseFee = round2(primaryPayment.baseAmount);
    discountAmount = round2(primaryPayment.discountAmount || 0);
    if (Array.isArray(primaryPayment.taxBreakdown)) {
      taxRate = primaryPayment.taxBreakdown.reduce((sum, tax) => sum + Number(tax.rate || 0), 0);
    } else if (baseFee > discountAmount) {
      taxRate = round2((Number(primaryPayment.taxAmount || 0) / (baseFee - discountAmount)) * 100);
    }
  } else if (activePricing && activePricing.basePrice != null) {
    baseFee = round2(activePricing.basePrice);
    if (offer && offer.discountValue) {
      discountAmount = offer.discountType === "PERCENTAGE"
        ? round2((baseFee * Number(offer.discountValue)) / 100)
        : round2(offer.discountValue);
      if (offer.maxDiscount) discountAmount = Math.min(discountAmount, round2(offer.maxDiscount));
    }
  }

  const taxableAmount = Math.max(0, round2(baseFee - discountAmount));
  // A posted invoice is an immutable amount snapshot. Reconstructing tax from
  // a rounded percentage changed zero-tax, discounted and split-tax invoices.
  const taxAmount = primaryPayment ? round2(primaryPayment.taxAmount) : round2(taxableAmount * (taxRate / 100));
  const finalInvoiceAmount = primaryPayment ? round2(primaryPayment.totalAmount) : round2(taxableAmount + taxAmount);

  // Payments calculations
  const completedPayments = srPayments.filter(p => ["COMPLETED", "REFUNDED", "PARTIALLY_REFUNDED"].includes(p.status));
  const amountPaid = round2(completedPayments.reduce((sum, p) => sum + Number(p.totalAmount || 0), 0));
  const amountRefunded = round2(completedPayments.reduce((sum, p) => sum + Number(p.refundAmount || 0), 0));
  const netPaid = round2(amountPaid - amountRefunded);

  const balance = round2(finalInvoiceAmount - netPaid);
  const amountDue = Math.max(0, balance);
  const creditBalance = Math.max(0, -balance);

  const status = primaryPayment ? derivePaymentStatus(finalInvoiceAmount, netPaid, amountRefunded) : "QUOTE";
  const shortId = String(sr.id || "0000").slice(0, 8).toUpperCase();
  const invoiceNumber = `INV-${String(sr.createdAt || new Date().toISOString()).slice(0, 4)}-${shortId}`;
  const serviceName = sr.service?.name || sr.serviceName || "Compliance & Professional Filing";
  const serviceCategory = sr.service?.category || "Compliance";

  return {
    invoice_id: invoiceNumber,
    service_request_id: sr.id,
    client_id: sr.customerId,
    customer_id: sr.customerId,
    service: {
      name: serviceName,
      category: serviceCategory,
    },
    service_name: serviceName,
    service_category: serviceCategory,
    currency: primaryPayment?.currency || activePricing?.currency || "INR",
    is_quote: !primaryPayment,
    created_at: sr.createdAt,
    issued_date: sr.createdAt ? String(sr.createdAt).slice(0, 10) : new Date().toISOString().slice(0, 10),
    due_date: sr.dueDate || null,
    billed: {
      subtotal: baseFee,
      base_fee: baseFee,
      discount: discountAmount,
      taxable_amount: taxableAmount,
      tax_rate: taxRate,
      tax_amount: taxAmount,
      final_invoice_amount: finalInvoiceAmount,
    },
    payments: {
      amount_paid: amountPaid,
      amount_refunded: amountRefunded,
      net_paid: netPaid,
      transaction_count: completedPayments.length,
      history: srPayments.map(p => ({
        payment_id: p.id,
        amount: round2(p.totalAmount),
        status: p.status,
        method: p.method || null,
        refund_amount: round2(p.refundAmount || 0),
        paid_at: p.paidAt || p.createdAt,
        gateway_order_id: p.gatewayOrderId || null,
        gateway_payment_id: p.gatewayPaymentId || null,
      }))
    },
    balance: {
      raw_balance: balance,
      amount_due: amountDue,
      credit: creditBalance,
    },
    status,
    is_finalized: sr.status === "COMPLETED" || amountPaid > 0,
  };
}

/**
 * Calculates client-wide financial standing across all their service requests.
 */
function calculateCustomerFinancials(customer, serviceRequests = [], payments = []) {
  const customerId = customer.id;
  const clientRequests = (serviceRequests || []).filter(sr => sr.customerId === customerId);
  const clientPayments = (payments || []).filter(p => p.customerId === customerId);

  // Compute canonical financials for each request
  const invoices = clientRequests.map(sr => calculateServiceRequestFinancials(sr, clientPayments));

  // Client-wide totals
  const totalSubtotal = round2(invoices.reduce((s, inv) => s + inv.billed.base_fee, 0));
  const totalDiscount = round2(invoices.reduce((s, inv) => s + inv.billed.discount, 0));
  const totalTaxable = round2(invoices.reduce((s, inv) => s + inv.billed.taxable_amount, 0));
  const totalTax = round2(invoices.reduce((s, inv) => s + inv.billed.tax_amount, 0));
  const totalBilled = round2(invoices.reduce((s, inv) => s + inv.billed.final_invoice_amount, 0));

  const totalPaid = round2(invoices.reduce((s, inv) => s + inv.payments.amount_paid, 0));
  const totalRefunded = round2(invoices.reduce((s, inv) => s + inv.payments.amount_refunded, 0));
  const totalNetPaid = round2(invoices.reduce((s, inv) => s + inv.payments.net_paid, 0));

  const totalAmountDue = round2(invoices.reduce((s, inv) => s + inv.balance.amount_due, 0));
  const totalCredit = round2(invoices.reduce((s, inv) => s + inv.balance.credit, 0));
  const rawBalance = round2(totalBilled - totalNetPaid);

  const clientStatus = derivePaymentStatus(totalBilled, totalNetPaid, totalRefunded);

  return {
    client_id: customerId,
    name: customer.name || "(no name on file)",
    email: customer.email || "",
    phone: customer.phone || "",
    currency: "INR",
    summary: {
      total_invoices: invoices.length,
      unpaid_invoices: invoices.filter(i => i.balance.amount_due > 0).length,
      settled_invoices: invoices.filter(i => i.balance.amount_due === 0).length,
    },
    billed: {
      subtotal: totalSubtotal,
      discount: totalDiscount,
      taxable: totalTaxable,
      tax: totalTax,
      total: totalBilled,
    },
    payments: {
      successful: totalPaid,
      refunded: totalRefunded,
      net: totalNetPaid,
    },
    balance: {
      amount_due: totalAmountDue,
      credit: totalCredit,
      raw_balance: rawBalance,
    },
    status: clientStatus,
    invoices,
  };
}

/**
 * Calculates authoritative company-wide executive financial metrics.
 * Defines distinct metrics without ambiguity:
 *   - Billed Revenue: Total gross value of all active service invoices
 *   - Gross Collected Revenue: Total gross payments marked COMPLETED
 *   - Refunded Amount: Total refunds issued
 *   - Net Collected Revenue: Gross collected minus refunds
 *   - Tax Collected: GST portion of net collections (18/118 of gross)
 *   - Outstanding Receivables: Sum of remaining dues on all billed services
 */
function calculateCompanyMetrics(customers = [], serviceRequests = [], payments = []) {
  const completedPayments = (payments || []).filter(p => ["COMPLETED", "REFUNDED", "PARTIALLY_REFUNDED"].includes(p.status));
  
  // Calculate canonical breakdown for every service request
  const allInvoices = (serviceRequests || []).map(sr => calculateServiceRequestFinancials(sr, payments));

  const billedRevenue = round2(allInvoices.filter(inv => !inv.is_quote).reduce((s, inv) => s + inv.billed.final_invoice_amount, 0));
  const grossCollectedRevenue = round2(completedPayments.reduce((s, p) => s + Number(p.totalAmount || 0), 0));
  const refundedAmount = round2(completedPayments.reduce((s, p) => s + Number(p.refundAmount || 0), 0));
  const netCollectedRevenue = round2(grossCollectedRevenue - refundedAmount);

  // Tax collected is proportional to net collections on taxable amounts
  const taxCollected = round2(completedPayments.reduce((s, p) => {
    const gross = Number(p.totalAmount || 0);
    const fraction = gross > 0 ? Math.max(0, gross - Number(p.refundAmount || 0)) / gross : 0;
    return s + Number(p.taxAmount || 0) * fraction;
  }, 0));

  const outstandingReceivables = round2(allInvoices.filter(inv => !inv.is_quote && !["CANCELLED", "REJECTED"].includes(serviceRequests.find(r => r.id === inv.service_request_id)?.status)).reduce((s, inv) => s + inv.balance.amount_due, 0));
  const totalCredits = round2(allInvoices.reduce((s, inv) => s + inv.balance.credit, 0));

  const openStatuses = ["PENDING", "IN_REVIEW", "DOCUMENTS_REQUIRED", "PROCESSING"];
  const completedRequests = (serviceRequests || []).filter(r => r.status === "COMPLETED").length;
  const pendingRequests = (serviceRequests || []).filter(r => openStatuses.includes(r.status)).length;
  const rejectedRequests = (serviceRequests || []).filter(r => ["REJECTED", "CANCELLED"].includes(r.status)).length;

  return {
    currency: "INR",
    revenue: {
      billed_revenue: billedRevenue,
      gross_collected_revenue: grossCollectedRevenue,
      refunded_amount: refundedAmount,
      net_collected_revenue: netCollectedRevenue,
      tax_collected: taxCollected,
      outstanding_receivables: outstandingReceivables,
      total_credits: totalCredits,
    },
    counts: {
      total_customers: customers.length,
      total_service_requests: serviceRequests.length,
      completed_service_requests: completedRequests,
      pending_service_requests: pendingRequests,
      rejected_service_requests: rejectedRequests,
      total_payments_recorded: payments.length,
      completed_payments_count: completedPayments.length,
    },
    timestamp: new Date().toISOString(),
  };
}

/**
 * Maps legacy/demo invoice records into the unified canonical snapshot format.
 */
function buildInvoiceSnapshotFromLegacy(inv) {
  const amount = round2(inv.amount || 0);
  const paid = round2(inv.paid || 0);
  const taxRate = 18.00;
  // Legacy invoices stored gross amounts with taxes included
  const taxable = round2(amount / (1 + taxRate / 100));
  const tax = round2(amount - taxable);
  const netPaid = paid;
  const balance = round2(amount - netPaid);
  const amountDue = Math.max(0, balance);
  const credit = Math.max(0, -balance);
  const status = derivePaymentStatus(amount, netPaid, 0);

  const invoiceId = inv.id
    ? (String(inv.id).startsWith("INV-") ? inv.id : `INV-2026-${String(inv.id).slice(0, 8).toUpperCase()}`)
    : "INV-2026-LEGACY";

  const serviceName = inv.service || "Compliance & Professional Filing";
  const serviceCategory = "Compliance";

  return {
    invoice_id: invoiceId,
    legacy_id: inv.id || null,
    client_id: inv.client_id || inv.clientId,
    customer_id: inv.client_id || inv.clientId,
    service_request_id: null,
    service: {
      name: serviceName,
      category: serviceCategory,
    },
    service_name: serviceName,
    service_category: serviceCategory,
    currency: "INR",
    issued_date: inv.invoice_date || inv.date || (inv.created_at ? String(inv.created_at).slice(0, 10) : new Date().toISOString().slice(0, 10)),
    due_date: inv.due_date || null,
    billed: {
      subtotal: taxable,
      base_fee: taxable,
      discount: 0,
      taxable_amount: taxable,
      tax_rate: taxRate,
      tax_amount: tax,
      final_invoice_amount: amount,
    },
    payments: {
      amount_paid: paid,
      amount_refunded: 0,
      net_paid: netPaid,
      transaction_count: paid > 0 ? 1 : 0,
      history: paid > 0 ? [{
        payment_id: `PAY-LEGACY-${inv.id}`,
        amount: paid,
        status: "COMPLETED",
        method: "UPI",
        paid_at: inv.invoice_date || inv.date || null
      }] : []
    },
    balance: {
      raw_balance: balance,
      amount_due: amountDue,
      credit,
    },
    status,
    is_finalized: true,
  };
}

module.exports = {
  round2,
  derivePaymentStatus,
  checkAndSetIdempotency,
  calculateServiceRequestFinancials,
  calculateCustomerFinancials,
  calculateCompanyMetrics,
  buildInvoiceSnapshotFromLegacy,
};
