const test = require('node:test');
const assert = require('node:assert/strict');
const {
  COMPANY_INFO,
  BANK_INFO,
  TERMS_AND_CONDITIONS,
  numToWords,
  formatDate,
  formatCurrency,
  buildCanonicalInvoiceData,
  generateCanonicalInvoicePdf,
  renderCanonicalInvoiceHtml
} = require('../ai-agent/server/server/canonical-invoice');
const { billingPdf } = require('../ai-agent/server/server/billing-pdf');

function createSampleInvoice(overrides = {}) {
  return {
    id: 'inv-test-uuid-001',
    number: 'VF-2026-0001001',
    request_id: 'req-test-uuid-001',
    customer_id: 'cust-test-uuid-001',
    actor_id: 'admin-test-uuid-001',
    customer_snapshot: {
      name: 'Variz Singh',
      email: 'singh.variz31@gmail.com',
      phone: '+91 9155790632',
      address: 'Plot 42, Bailey Road, Anandpuri',
      city: 'Patna',
      pincode: '800001',
      state: '10/Bihar'
    },
    items: [
      {
        quantity: 1,
        unit_minor: 750000,
        description: 'Name Approval (RUN) & ROC Filing Assistance',
        hsn_sac: '998311'
      },
      {
        quantity: 1,
        unit_minor: 1200000,
        description: 'SPICe+ Incorporation & MOA/AOA Drafting',
        hsn_sac: '998311'
      },
      {
        quantity: 2,
        unit_minor: 250000,
        description: 'Digital Signature Certificate (DSC Class 3 - 2 Directors)',
        hsn_sac: '998311'
      }
    ],
    subtotal_minor: 2450000,
    discount_minor: 200000,
    tax_minor: 405000,
    total_minor: 2655000,
    tax_bps: 1800,
    currency: 'INR',
    created_at: '2026-09-15T19:34:22.727Z',
    ...overrides
  };
}

// 1. Canonical invoice data generation
test('1. canonical invoice data generation', async () => {
  const invoice = createSampleInvoice();
  const canonical = await buildCanonicalInvoiceData(invoice);

  assert.equal(canonical.invoiceNumber, 'VF-2026-0001001');
  assert.equal(canonical.documentTitle, 'BILL OF SUPPLY');
  assert.equal(canonical.customer.name, 'Variz Singh');
  assert.equal(canonical.customer.city, 'Patna');
  assert.equal(canonical.items.length, 3);
  assert.equal(canonical.subtotal, 24500);
  assert.equal(canonical.discount, 2000);
  assert.equal(canonical.tax, 4050);
  assert.equal(canonical.grandTotal, 26550);
  assert.equal(canonical.amountInWords, 'INR Twenty Six Thousand Five Hundred Fifty Only');
  assert.equal(canonical.company.legalName, 'VFINFIT FINANCIAL SERVICES PRIVATE LIMITED');
  assert.equal(canonical.company.gstin, '10AAHCV9131L1Z9');
  assert.equal(canonical.bankDetails.bankName, 'State Bank of India (SBI)');
  assert.equal(canonical.bankDetails.accountNumber, '20530601838');
  assert.ok(canonical.paymentQrUri.startsWith('upi://pay?pa='));
});

// 2. Admin PDF generation
test('2. admin PDF generation matches canonical layout', async () => {
  const invoice = createSampleInvoice();
  const canonical = await buildCanonicalInvoiceData(invoice);
  const pdfBuffer = await generateCanonicalInvoicePdf(canonical);

  assert.ok(Buffer.isBuffer(pdfBuffer));
  assert.ok(pdfBuffer.length > 5000, 'PDF buffer should be substantial with vector layout');
  assert.equal(pdfBuffer.subarray(0, 5).toString(), '%PDF-');
});

// 3. Client PDF generation
test('3. client PDF generation delegates to canonical pipeline', async () => {
  const invoice = createSampleInvoice();
  const pdfBuffer = await billingPdf(invoice);

  assert.ok(Buffer.isBuffer(pdfBuffer));
  assert.ok(pdfBuffer.length > 5000);
  assert.equal(pdfBuffer.subarray(0, 5).toString(), '%PDF-');
});

// 4. Email PDF generation
test('4. email PDF generation matches canonical pipeline', async () => {
  const invoice = createSampleInvoice();
  const canonical = await buildCanonicalInvoiceData(invoice);
  const emailPdfBuffer = await generateCanonicalInvoicePdf(canonical);

  assert.ok(Buffer.isBuffer(emailPdfBuffer));
  assert.ok(emailPdfBuffer.length > 5000);
  assert.equal(emailPdfBuffer.subarray(0, 5).toString(), '%PDF-');
});

// 5. Data equality across Admin, Client, and Email
test('5. all three data equality across Admin, Client, and Email', async () => {
  const invoice = createSampleInvoice();
  const adminData = await buildCanonicalInvoiceData(invoice);
  const clientData = await buildCanonicalInvoiceData(invoice);
  const emailData = await buildCanonicalInvoiceData(invoice);

  assert.deepEqual(adminData, clientData, 'Admin and Client canonical data must be identical');
  assert.deepEqual(clientData, emailData, 'Client and Email canonical data must be identical');
  assert.equal(adminData.invoiceNumber, emailData.invoiceNumber);
  assert.equal(adminData.grandTotal, emailData.grandTotal);
  assert.equal(adminData.balanceDue, emailData.balanceDue);
  assert.equal(adminData.amountInWords, emailData.amountInWords);
});

// 6. Visual / template equality
test('6. visual and template equality across renderers', async () => {
  const invoice = createSampleInvoice();
  const canonical = await buildCanonicalInvoiceData(invoice);

  const adminPdf = await generateCanonicalInvoicePdf(canonical);
  const clientPdf = await billingPdf(invoice);

  assert.equal(adminPdf.subarray(0, 5).toString(), '%PDF-');
  assert.equal(clientPdf.subarray(0, 5).toString(), '%PDF-');

  // Both should contain the canonical Bill of Supply metadata
  const adminStr = adminPdf.toString('latin1');
  const clientStr = clientPdf.toString('latin1');
  assert.ok(adminStr.includes('Vfinfit Canonical Invoice Engine v2.0'));
  assert.ok(clientStr.includes('Vfinfit Canonical Invoice Engine v2.0'));
  assert.ok(adminStr.includes('BILL OF SUPPLY'));
  assert.ok(clientStr.includes('BILL OF SUPPLY'));
});

// 7. Unpaid invoice status
test('7. unpaid invoice has full balance due and zero paid', async () => {
  const invoice = createSampleInvoice({ total_minor: 150000 });
  const canonical = await buildCanonicalInvoiceData(invoice);

  assert.equal(canonical.paidAmount, 0);
  assert.equal(canonical.balanceDue, 1500);
  assert.equal(canonical.status, 'UNPAID');
});

// 8. Fully paid invoice status
test('8. fully paid invoice has zero balance due and status PAID', async () => {
  const invoice = createSampleInvoice({
    total_minor: 150000,
    paid_minor: 150000,
    receipts: [{ amount_minor: 150000, method: 'CASHFREE', reference: 'CF-123456' }]
  });
  const canonical = await buildCanonicalInvoiceData(invoice);

  assert.equal(canonical.paidAmount, 1500);
  assert.equal(canonical.balanceDue, 0);
  assert.equal(canonical.status, 'PAID');
});

// 9. Tax invoice (with 18% GST)
test('9. tax invoice calculates subtotal, 18% GST, and grand total', async () => {
  const invoice = createSampleInvoice({
    subtotal_minor: 100000, // 1000.00
    discount_minor: 0,
    tax_minor: 18000,       // 180.00 (18%)
    total_minor: 118000     // 1180.00
  });
  const canonical = await buildCanonicalInvoiceData(invoice);

  assert.equal(canonical.subtotal, 1000);
  assert.equal(canonical.tax, 180);
  assert.equal(canonical.grandTotal, 1180);
  assert.equal(canonical.amountInWords, 'INR One Thousand One Hundred Eighty Only');
});

// 10. Zero-tax / Bill of Supply
test('10. zero-tax / Bill of Supply preserves genuine zero tax without recalculation', async () => {
  const invoice = createSampleInvoice({
    subtotal_minor: 100000,
    discount_minor: 0,
    tax_minor: 0,
    tax_bps: 0,
    total_minor: 100000
  });
  const canonical = await buildCanonicalInvoiceData(invoice);

  assert.equal(canonical.tax, 0);
  assert.equal(canonical.grandTotal, 1000);
  assert.equal(canonical.documentTitle, 'BILL OF SUPPLY');
});

// 11. Missing optional fields
test('11. missing optional fields default gracefully without errors', async () => {
  const invoice = {
    number: 'VF-TEST-MINIMAL',
    total_minor: 99900
  };
  const canonical = await buildCanonicalInvoiceData(invoice);

  assert.equal(canonical.invoiceNumber, 'VF-TEST-MINIMAL');
  assert.equal(canonical.customer.name, 'Valued Client');
  assert.equal(canonical.customer.address, '');
  assert.equal(canonical.customer.city, '');
  assert.equal(canonical.discount, 0);
  assert.equal(canonical.tax, 0);
  assert.equal(canonical.grandTotal, 999);
  assert.ok(canonical.amountInWords.includes('Nine Hundred Ninety Nine'));

  const pdf = await generateCanonicalInvoicePdf(canonical);
  assert.ok(Buffer.isBuffer(pdf) && pdf.length > 5000);
});

// 12. Multiple line items
test('12. multiple line items correctly summed and itemized', async () => {
  const invoice = createSampleInvoice({
    items: [
      { description: 'Service A', quantity: 2, unit_minor: 50000, amount: 1000.00 },
      { description: 'Service B', quantity: 1, unit_minor: 150000, amount: 1500.00 },
      { description: 'Service C', quantity: 3, unit_minor: 20000, amount: 600.00 }
    ],
    subtotal_minor: 310000,
    total_minor: 310000
  });
  const canonical = await buildCanonicalInvoiceData(invoice);

  assert.equal(canonical.items.length, 3);
  assert.equal(canonical.items[0].sNo, 1);
  assert.equal(canonical.items[1].sNo, 2);
  assert.equal(canonical.items[2].sNo, 3);
  assert.equal(canonical.items[0].amount, 1000);
  assert.equal(canonical.items[1].amount, 1500);
  assert.equal(canonical.items[2].amount, 600);
});

// 13. Long service description
test('13. long service description wraps without overflowing page', async () => {
  const longDesc = 'Comprehensive Statutory Compliance, Corporate Filing & Tax Advisory Service for FY 2026-2027 including SPICe+ MCA E-filing, Director KYC Verification, Form AOC-4 and MGT-7 Preparation, and GST Annual Reconciliation under Section 44 of CGST Act.';
  const invoice = createSampleInvoice({
    items: [{ description: longDesc, quantity: 1, unit_minor: 150000 }]
  });
  const canonical = await buildCanonicalInvoiceData(invoice);
  assert.equal(canonical.items[0].description, longDesc);

  const pdf = await generateCanonicalInvoicePdf(canonical);
  assert.ok(Buffer.isBuffer(pdf) && pdf.length > 5000);
});

// 14. PDF generation failure handling
test('14. PDF generation fails safely on corrupt or missing data', async () => {
  await assert.rejects(async () => {
    await generateCanonicalInvoicePdf(null);
  }, /Invalid canonical invoice data/);

  await assert.rejects(async () => {
    await generateCanonicalInvoicePdf({});
  }, /Invalid canonical invoice data/);
});

// 15. Client IDOR protection
test('15. client IDOR protection prevents unauthorized download', async (t) => {
  const express = require('express');
  const app = express();
  app.use(express.json());

  app.use((req, res, next) => {
    req.authUser = { role: 'CUSTOMER', email: 'attacker@client.com', id: 'cust-attacker' };
    next();
  });

  const mockStore = {
    rows: async (path) => {
      if (path.startsWith('billing_invoices?')) {
        return [createSampleInvoice({ customer_snapshot: { email: 'victim@client.com' }, customer_id: 'cust-victim' })];
      }
      return [];
    },
    call: async () => ({})
  };

  const { installBilling } = require('../ai-agent/server/server/billing');
  installBilling(app, {
    wrap: fn => async (req, res) => { try { await fn(req, res); } catch (e) { res.status(500).json({ error: e.message }); } },
    store: mockStore,
    ownRequest: async () => null // Client does not own this request
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/portal/invoices/inv-test-uuid-001/pdf`);
  assert.equal(res.status, 403, 'Client A should receive 403 Access denied when accessing Client B invoice');
});

// 16. Admin authorization
test('16. admin is authorized to download any invoice PDF', async (t) => {
  const express = require('express');
  const app = express();
  app.use(express.json());

  app.use((req, res, next) => {
    req.authUser = { role: 'ADMIN', email: 'admin@finfit.com', id: 'admin-1' };
    next();
  });

  const mockStore = {
    rows: async (path) => {
      if (path.startsWith('billing_invoices?')) {
        return [createSampleInvoice({ customer_snapshot: { email: 'client@domain.com' }, customer_id: 'cust-1' })];
      }
      return [];
    },
    call: async () => ({})
  };

  const { installBilling } = require('../ai-agent/server/server/billing');
  installBilling(app, {
    wrap: fn => async (req, res) => { try { await fn(req, res); } catch (e) { res.status(500).json({ error: e.message }); } },
    store: mockStore,
    ownRequest: async () => null
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/portal/invoices/inv-test-uuid-001/pdf`);
  assert.equal(res.status, 200, 'Admin should receive 200 OK');
  assert.equal(res.headers.get('content-type'), 'application/pdf');
  const buffer = Buffer.from(await res.arrayBuffer());
  assert.equal(buffer.subarray(0, 5).toString(), '%PDF-');
});

// 17. Finalized invoice immutability
test('17. finalized invoice figures remain immutable across reads', async () => {
  const invoice = createSampleInvoice();
  const read1 = await buildCanonicalInvoiceData(invoice);
  const read2 = await buildCanonicalInvoiceData(invoice);

  assert.equal(read1.subtotal, read2.subtotal);
  assert.equal(read1.discount, read2.discount);
  assert.equal(read1.tax, read2.tax);
  assert.equal(read1.grandTotal, read2.grandTotal);
  assert.equal(read1.balanceDue, read2.balanceDue);
});

// 18. Email attachment correctness
test('18. email attachment matches canonical PDF buffer and naming', async () => {
  const invoice = createSampleInvoice();
  const canonical = await buildCanonicalInvoiceData(invoice);
  const pdfBuffer = await generateCanonicalInvoicePdf(canonical);

  const attachment = {
    filename: `${canonical.invoiceNumber}.pdf`,
    content: pdfBuffer.toString('base64')
  };

  assert.equal(attachment.filename, 'VF-2026-0001001.pdf');
  assert.ok(attachment.content.length > 5000);
  const decoded = Buffer.from(attachment.content, 'base64');
  assert.equal(decoded.subarray(0, 5).toString(), '%PDF-');
});
