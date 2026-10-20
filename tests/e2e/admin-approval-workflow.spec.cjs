const { test, expect } = require('@playwright/test');

test.describe('Admin Approval Workflow E2E', () => {
  test('Admin Service Requests table displays positive catalog amounts and successfully approves application with invoice', async ({ page }) => {
    // 1. Mock FinFitAuth as Admin
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: `window.FinFitAuth = {
        getVerifiedIdentity: async () => ({
          success: true,
          role: 'ADMIN',
          user: { id: '5b49370c-3763-443a-a4eb-b5ac622d7b50', name: 'VFinFit Admin', email: 'admin@finfit.in', role: 'ADMIN' },
          me: { user: { id: '5b49370c-3763-443a-a4eb-b5ac622d7b50', role: 'ADMIN' } },
          targetWorkspace: '/admin'
        }),
        getClient: () => null,
        getAccessToken: async () => 'test-admin-bearer-token',
        onAuthStateChange: () => {},
        signOut: async () => ({ success: true })
      };`
    }));

    // 2. Intercept /api/portal/data to supply test requests with catalog & invoice pricing
    let approvalTriggered = false;
    let approvedId = null;

    const sampleRequests = [
      {
        id: 'test-req-001',
        serviceId: 'srv-pan-001',
        customerId: 'cust-001',
        status: 'SUBMITTED',
        notes: 'Urgent filing',
        createdAt: new Date().toISOString(),
        service: { id: 'srv-pan-001', name: 'PAN Card Services' },
        customer: { id: 'cust-001', name: 'Variz Singh', email: 'singh.variz31@gmail.com', phone: '+91 9155790632' },
        stageNumber: 1,
        totalStages: 4,
        stageName: 'Intake Queue & CA Review',
        progressPercent: 25,
        totalAmount: 299,
        amount: 299,
        invoice: null,
        hasInvoice: false
      }
    ];

    await page.route('**/api/portal/data', route => {
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          requests: sampleRequests,
          services: [{ id: 'srv-pan-001', name: 'PAN Card Services', price: 299 }],
          customers: [{ id: 'cust-001', name: 'Variz Singh', email: 'singh.variz31@gmail.com' }],
          payments: []
        })
      });
    });

    // 3. Intercept approval endpoint
    await page.route('**/api/portal/requests/*/approve', (route, req) => {
      approvalTriggered = true;
      const url = req.url();
      approvedId = url.split('/api/portal/requests/')[1].split('/approve')[0];

      // Update sample request to approved state
      sampleRequests[0].status = 'PAYMENT_PENDING';
      sampleRequests[0].stageNumber = 2;
      sampleRequests[0].stageName = 'Approved — Payment Required';
      sampleRequests[0].progressPercent = 50;
      sampleRequests[0].hasInvoice = true;
      sampleRequests[0].invoice = {
        id: 'inv-test-999',
        number: 'VF-2026-0000099',
        total_minor: 29900
      };

      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          portalApproval: true,
          request: sampleRequests[0],
          invoice: sampleRequests[0].invoice
        })
      });
    });

    // 4. Navigate to Admin Panel
    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    // 5. Switch to Service Requests tab
    const requestsNav = page.locator('[data-tab="admin-requests"], a[href="#admin-requests"], button:has-text("Requests"), [data-section="requests"]').first();
    if (await requestsNav.isVisible()) {
      await requestsNav.click();
    }

    // 6. Verify table rows
    const table = page.locator('#admin-requests-table, #requests-table, table').first();
    await expect(table).toBeVisible();

    // Verify row has positive price (₹299), NOT ₹0
    await expect(table).toContainText('₹299');
    await expect(table).not.toContainText('₹0');

    // Verify Approve link is present for SUBMITTED request
    const approveBtn = page.locator('a.op-act-link:has-text("Approve"), a:has-text("Approve"), button:has-text("Approve")').first();
    await expect(approveBtn).toBeVisible({ timeout: 10000 });

    // 7. Click Approve
    await approveBtn.click();

    // 8. Verify the success toast appears
    // The previous bug caused: "Approval could not be completed with an invoice. Please retry."
    // Our fix MUST display: "Application approved. Invoice generated and sent to client."
    const successToast = page.locator('#toast-container .toast-success, .toast:has-text("Application approved")').first();
    await expect(successToast).toBeVisible({ timeout: 10000 });
    await expect(successToast).toContainText('Application approved. Invoice generated and sent to client.');

    // Ensure error toast is NOT displayed
    const errorToast = page.locator('#toast-container .toast-danger, div:has-text("Approval could not be completed")');
    await expect(errorToast).toHaveCount(0);

    // 9. Confirm approval endpoint was hit with correct ID
    expect(approvalTriggered).toBe(true);
    expect(approvedId).toBe('test-req-001');

    // 10. Confirm table displays updated status
    await expect(table).toContainText('Approved by CA');
    await expect(table).toContainText('₹299');
  });
});
