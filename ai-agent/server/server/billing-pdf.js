/**
 * Authoritative Billing PDF Pipeline
 * Delegates to canonical-invoice.js to ensure ONE unified visual invoice & Bill of Supply across:
 * - Admin View & Download
 * - Client Portal Download
 * - Email Dispatch Attachment
 */

const {
  buildCanonicalInvoiceData,
  generateCanonicalInvoicePdf
} = require('./canonical-invoice');

async function billingPdf(invoice, receipt) {
  const canonicalData = await buildCanonicalInvoiceData(invoice, receipt);
  return await generateCanonicalInvoicePdf(canonicalData);
}

module.exports = { billingPdf };
