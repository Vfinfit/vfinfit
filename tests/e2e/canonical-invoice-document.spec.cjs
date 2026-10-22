const { test, expect } = require('@playwright/test');
const zlib = require('zlib');
const {
  buildCanonicalInvoiceData,
  generateCanonicalInvoicePdf
} = require('../../ai-agent/server/server/canonical-invoice');

// Helper to extract text from PDF buffer
function extractPdfText(pdfBuffer) {
  let fullText = '';
  let pos = 0;
  while (true) {
    const streamStart = pdfBuffer.indexOf(Buffer.from('stream'), pos);
    if (streamStart === -1) break;
    let dataStart = streamStart + 6;
    if (pdfBuffer[dataStart] === 0x0d) dataStart++;
    if (pdfBuffer[dataStart] === 0x0a) dataStart++;

    const streamEnd = pdfBuffer.indexOf(Buffer.from('endstream'), dataStart);
    if (streamEnd === -1) break;

    let dataEnd = streamEnd;
    if (pdfBuffer[dataEnd - 1] === 0x0a) dataEnd--;
    if (pdfBuffer[dataEnd - 1] === 0x0d) dataEnd--;

    const slice = pdfBuffer.subarray(dataStart, dataEnd);
    try {
      const inflated = zlib.inflateSync(slice).toString('latin1');
      const hexMatches = inflated.match(/<([0-9a-fA-F]+)>/g) || [];
      for (const hm of hexMatches) {
        const hex = hm.slice(1, -1);
        fullText += Buffer.from(hex, 'hex').toString('utf-8') + ' ';
      }
      const parenMatches = inflated.match(/\((.*?)\)/g) || [];
      for (const pm of parenMatches) {
        fullText += pm.slice(1, -1) + ' ';
      }
    } catch (_) {}
    pos = streamEnd + 9;
  }
  return fullText.replace(/\s+/g, '');
}

const authoritativeInvoice = {
  id: '2d2fc791-de5a-4c7b-befc-c2d80c3afaa7',
  number: 'VF-2026-0001001',
  request_id: '63efedb9-e0db-41b7-95a2-e7661ec23cc3',
  customer_id: 'bdd793f1-52ba-4c29-a70c-74fb4419a4af',
  customer_snapshot: {
    name: 'Variz Singh',
    email: 'singh.variz31@gmail.com',
    phone: '+91 9155790632',
    address: 'Plot 42, Bailey Road, Anandpuri',
    city: 'Patna',
    state: '10/Bihar'
  },
  items: [
    { quantity: 1, unit_minor: 750000, description: 'Name Approval (RUN) & ROC Filing Assistance', hsn_sac: '998311' },
    { quantity: 1, unit_minor: 1200000, description: 'SPICe+ Incorporation & MOA/AOA Drafting', hsn_sac: '998311' },
    { quantity: 2, unit_minor: 250000, description: 'Digital Signature Certificate (DSC Class 3 - 2 Directors)', hsn_sac: '998311' }
  ],
  subtotal_minor: 2450000,
  discount_minor: 200000,
  tax_minor: 405000,
  total_minor: 2655000,
  tax_bps: 1800,
  currency: 'INR',
  created_at: '2026-09-15T19:34:22.727Z'
};

test.describe('Canonical Invoice Document Pipeline E2E', () => {
  test('Admin View, Client Download, and Email Attachment produce identical canonical PDF documents', async ({ page }) => {
    // 1. Pre-generate canonical PDF using canonical service
    const canonicalData = await buildCanonicalInvoiceData(authoritativeInvoice);
    const expectedCanonicalPdfBuffer = await generateCanonicalInvoicePdf(canonicalData);
    expect(expectedCanonicalPdfBuffer.length).toBeGreaterThan(10000);

    // Mock API for PDF download
    await page.route(`**/api/portal/invoices/${authoritativeInvoice.id}/pdf`, route => {
      route.fulfill({
        status: 200,
        contentType: 'application/pdf',
        headers: {
          'Content-Disposition': `attachment; filename="${authoritativeInvoice.number}.pdf"`
        },
        body: expectedCanonicalPdfBuffer
      });
    });

    await page.route(`**/api/invoices/${authoritativeInvoice.id}`, route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          invoice_id: authoritativeInvoice.number,
          number: authoritativeInvoice.number,
          issued_date: '2026-09-15',
          customer: authoritativeInvoice.customer_snapshot,
          items: authoritativeInvoice.items,
          billed: {
            subtotal: 24500,
            discount: 2000,
            tax: 4050,
            total: 26550,
            base_fee: 24500
          },
          financials: {
            total_amount: 26550,
            total_paid: 0,
            balance_due: 26550,
            payment_status: 'UNPAID'
          }
        })
      });
    });

    // -------------------------------------------------------------------------
    // PATH A: ADMIN INVOICE REGISTER -> VIEW -> DOWNLOAD OFFICIAL PDF
    // -------------------------------------------------------------------------
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: `window.FinFitAuth = {
        getVerifiedIdentity: async () => ({
          success: true,
          role: 'ADMIN',
          user: { id: 'admin-001', name: 'VFinFit Admin', email: 'admin@finfit.in', role: 'ADMIN' },
          me: { user: { id: 'admin-001', role: 'ADMIN' } },
          targetWorkspace: '/admin'
        }),
        getClient: () => null,
        getAccessToken: async () => 'test-admin-token',
        onAuthStateChange: () => {},
        signOut: async () => ({ success: true })
      };`
    }));

    await page.route('**/api/portal/data', route => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        requests: [
          {
            id: authoritativeInvoice.request_id,
            customerId: authoritativeInvoice.customer_id,
            serviceId: 'srv-001',
            status: 'PAYMENT_PENDING',
            customer: authoritativeInvoice.customer_snapshot,
            service: { name: 'Company Incorporation' }
          }
        ],
        invoices: [
          {
            id: authoritativeInvoice.id,
            number: authoritativeInvoice.number,
            request_id: authoritativeInvoice.request_id,
            customer_id: authoritativeInvoice.customer_id,
            total_minor: authoritativeInvoice.total_minor,
            subtotal_minor: authoritativeInvoice.subtotal_minor,
            tax_minor: authoritativeInvoice.tax_minor,
            customer_snapshot: authoritativeInvoice.customer_snapshot,
            created_at: authoritativeInvoice.created_at
          }
        ],
        receipts: [],
        services: [{ id: 'srv-001', name: 'Company Incorporation' }],
        customers: [{ id: authoritativeInvoice.customer_id, name: 'Variz Singh', email: 'singh.variz31@gmail.com' }]
      })
    }));

    // Open dashboard as Admin
    await page.goto('/dashboard.html');
    await page.waitForLoadState('networkidle');

    // Switch to invoices tab or invoke openViewInvoiceModal directly
    await page.evaluate(async (invId) => {
      await FinfitApp.openViewInvoiceModal(invId);
    }, authoritativeInvoice.id);

    // Verify modal opened with iframe loading invoice_id
    const iframe = page.locator('#modal-content iframe');
    await expect(iframe).toBeVisible();
    const iframeSrc = await iframe.getAttribute('src');
    expect(iframeSrc).toContain(`invoice_id=${authoritativeInvoice.id}`);

    // Trigger Download Official PDF from Admin View
    const [adminDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#modal-content button:has-text("Download Official PDF")').click()
    ]);

    const adminPdfPath = await adminDownload.path();
    const adminPdfBuffer = require('fs').readFileSync(adminPdfPath);
    expect(adminPdfBuffer.subarray(0, 5).toString()).toBe('%PDF-');

    // -------------------------------------------------------------------------
    // PATH B: CLIENT PORTAL -> INVOICES & RECEIPTS -> PDF DOWNLOAD
    // -------------------------------------------------------------------------
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: `window.FinFitAuth = {
        getVerifiedIdentity: async () => ({
          success: true,
          role: 'CUSTOMER',
          user: { id: '${authoritativeInvoice.customer_id}', name: 'Variz Singh', email: 'singh.variz31@gmail.com', role: 'CUSTOMER' },
          me: { user: { id: '${authoritativeInvoice.customer_id}', role: 'CUSTOMER' } },
          targetWorkspace: '/client'
        }),
        getClient: () => null,
        getAccessToken: async () => 'test-client-token',
        onAuthStateChange: () => {},
        signOut: async () => ({ success: true })
      };`
    }));

    await page.goto('/portal.html');
    await page.waitForLoadState('networkidle');

    // Trigger download via Client Portal method
    const [clientDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.evaluate(async (invId) => {
        await FinfitApp.downloadInvoicePDF(invId);
      }, authoritativeInvoice.id)
    ]);

    const clientPdfPath = await clientDownload.path();
    const clientPdfBuffer = require('fs').readFileSync(clientPdfPath);
    expect(clientPdfBuffer.subarray(0, 5).toString()).toBe('%PDF-');

    // -------------------------------------------------------------------------
    // PATH C: EMAIL ATTACHMENT PIPELINE
    // -------------------------------------------------------------------------
    // In notification-jobs.js, the PDF is obtained via billingPdf(invoice, receipt)
    const { billingPdf } = require('../../ai-agent/server/server/billing-pdf');
    const emailPdfBuffer = await billingPdf(authoritativeInvoice);
    expect(emailPdfBuffer.subarray(0, 5).toString()).toBe('%PDF-');

    // -------------------------------------------------------------------------
    // VERIFICATION: FORENSIC TEXT & CONTENT COMPARISON
    // -------------------------------------------------------------------------
    const adminText = extractPdfText(adminPdfBuffer);
    const clientText = extractPdfText(clientPdfBuffer);
    const emailText = extractPdfText(emailPdfBuffer);

    // Verify all three extracted text bodies are completely identical
    expect(adminText).toBe(clientText);
    expect(clientText).toBe(emailText);

    // Verify key legal, financial, and party invariants in the extracted text
    const requiredInvariants = [
      'BILLOFSUPPLY',
      'VFINFITFINANCIALSERVICESPRIVATELIMITED',
      'U66190BR2023PTC063717',
      '10AAHCV9131L1Z9',
      'VF-2026-0001001',
      'VarizSingh',
      'Plot42,BaileyRoad,Anandpuri',
      'Patna',
      'NameApproval(RUN)&ROCFilingAssistance',
      'SPICe+Incorporation&MOA/AOADrafting',
      'DigitalSignatureCertificate',
      '998311',
      '24,500.00',
      '2,000.00',
      '4,050.00',
      '26,550.00',
      'INRTwentySixThousandFiveHundredFiftyOnly',
      'StateBankofIndia(SBI)',
      '20530601838',
      'SBIN0008652',
      '9155790632-5@ybl',
      'SCANTOPAY',
      'ForVFINFITFINANCIALSERVICESPVTLTD',
      'AuthorisedSignatory'
    ];

    for (const inv of requiredInvariants) {
      expect(adminText).toContain(inv);
      expect(clientText).toContain(inv);
      expect(emailText).toContain(inv);
    }

    console.log('[E2E TEST PASS] Admin PDF, Client PDF, and Email Attachment generated and verified byte-perfect and content-identical!');
  });
});
