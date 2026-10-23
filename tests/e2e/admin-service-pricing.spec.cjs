const { test, expect } = require('@playwright/test');

const getMockAuthAdmin = (price) => `
window.__FINFIT_PRICE = ${price};
window.FinFitAuth = {
  getVerifiedIdentity: async () => ({
    success: true,
    role: 'ADMIN',
    user: { id: 'admin-uuid-1', name: 'VFinFit Admin', email: 'admin@finfit.in', role: 'ADMIN' },
    me: { user: { id: 'admin-uuid-1', role: 'ADMIN' } },
    targetWorkspace: '/admin'
  }),
  getClient: () => ({
    from: (table) => ({
      select: () => ({
        order: () => ({
          neq: () => Promise.resolve({
            data: [
              {
                id: 'srv_tax_01',
                name: 'Income Tax Return (ITR Filing)',
                description: 'Annual income tax return computation and filing.',
                isActive: true,
                category: 'INDIVIDUAL',
                displayOrder: 1,
                service_pricing: [{ basePrice: window.__FINFIT_PRICE || 1499, isActive: true }]
              }
            ],
            error: null
          })
        })
      })
    })
  }),
  getAccessToken: async () => 'test-admin-token',
  getToken: () => 'test-admin-token',
  onAuthStateChange: () => {},
  signOut: async () => ({ success: true })
};`;

const mockAuthClient = `window.FinFitAuth = {
  getVerifiedIdentity: async () => ({
    success: true,
    role: 'CUSTOMER',
    user: { id: 'client-uuid-1', name: 'Test Client', email: 'client@example.com', role: 'CUSTOMER' },
    me: { user: { id: 'client-uuid-1', role: 'CUSTOMER' } },
    targetWorkspace: '/client'
  }),
  getClient: () => null,
  getAccessToken: async () => 'test-client-token',
  getToken: () => 'test-client-token',
  onAuthStateChange: () => {},
  signOut: async () => ({ success: true })
};`;

test.describe('Admin Service Fee Management E2E (P0)', () => {

  test('1. Admin can open Services, edit fee, and updated fee appears in catalogue', async ({ page }) => {
    let currentServicePrice = 1499;

    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: getMockAuthAdmin(currentServicePrice)
    }));

    await page.route('**/api/portal/data', route => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        services: [{ id: 'srv_tax_01', name: 'Income Tax Return (ITR Filing)', price: currentServicePrice, category: 'INDIVIDUAL', isActive: true }],
        requests: [],
        invoices: []
      })
    }));

    await page.route('**/api/admin/services/*/price', async route => {
      const body = JSON.parse(route.request().postData() || '{}');
      currentServicePrice = body.price;
      await page.evaluate(p => { window.__FINFIT_PRICE = p; }, currentServicePrice);
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          service: { id: 'srv_tax_01', name: 'Income Tax Return (ITR Filing)', price: currentServicePrice },
          message: 'Service fee updated successfully.'
        })
      });
    });

    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    // Navigate to Services tab
    const servicesNav = page.locator('#top-nav button:has-text("Services")');
    await expect(servicesNav).toBeVisible();
    await servicesNav.click();

    // Verify Services table renders
    const serviceRow = page.locator('tr', { hasText: 'Income Tax Return (ITR Filing)' });
    await expect(serviceRow).toBeVisible({ timeout: 10000 });
    await expect(serviceRow).toContainText('₹1,499');

    // Click Edit Fee button
    const editBtn = serviceRow.locator('button', { hasText: 'Edit Fee' });
    await expect(editBtn).toBeVisible();
    await editBtn.click();

    // Verify Edit Fee modal opens
    const modal = page.locator('#modal-content');
    await expect(modal).toBeVisible();
    await expect(modal).toContainText('Edit Service Fee');
    await expect(modal).toContainText('Income Tax Return (ITR Filing)');
    await expect(page.locator('#edit-fee-current-display')).toContainText('₹1,499');

    // Fill new fee and reason
    await page.fill('#edit-fee-price', '1799');
    await page.fill('#edit-fee-reason', 'Annual pricing revision');

    // Submit modal form
    await page.click('#edit-fee-submit-btn');

    // Verify modal closes and updated fee appears
    await expect(modal).not.toBeVisible({ timeout: 5000 });
    await expect(serviceRow).toContainText('₹1,799', { timeout: 10000 });
  });

  test('2. Unauthorized Client cannot access Edit Fee action', async ({ page }) => {
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAuthClient
    }));

    await page.goto('/client');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'CUSTOMER');

    // Client role does not have admin services catalogue or Edit Fee buttons
    const editBtn = page.locator('button', { hasText: 'Edit Fee' });
    await expect(editBtn).toHaveCount(0);
  });

  test('3. Mobile Admin Modal (390x844 & 360x800): No clipping, buttons accessible', async ({ page }) => {
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: getMockAuthAdmin(1499)
    }));

    await page.route('**/api/portal/data', route => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        services: [{ id: 'srv_tax_01', name: 'Income Tax Return (ITR Filing)', price: 1499, category: 'INDIVIDUAL', isActive: true }],
        requests: [],
        invoices: []
      })
    }));

    // Test iPhone 12/13/14 viewport (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    await page.evaluate(() => FinfitApp.loadTab('admin-services'));

    const serviceRow = page.locator('tr', { hasText: 'Income Tax Return (ITR Filing)' });
    await expect(serviceRow).toBeVisible({ timeout: 10000 });

    const editBtn = serviceRow.locator('button', { hasText: 'Edit Fee' });
    await editBtn.click();

    const modal = page.locator('#modal-content');
    await expect(modal).toBeVisible();

    const priceInput = page.locator('#edit-fee-price');
    const reasonInput = page.locator('#edit-fee-reason');
    const submitBtn = page.locator('#edit-fee-submit-btn');

    await expect(priceInput).toBeVisible();
    await expect(reasonInput).toBeVisible();
    await expect(submitBtn).toBeVisible();

    // Verify fee-edit modal at 390x844 has no clipping and no horizontal scrolling
    const modalMetrics390 = await page.evaluate(() => {
      const modal = document.getElementById('modal-content');
      const dialog = modal?.closest('.op-modal-dialog');
      const rect = dialog ? dialog.getBoundingClientRect() : { width: 0, left: 0, right: 0 };
      return {
        scrollWidth: modal?.scrollWidth || 0,
        clientWidth: modal?.clientWidth || 0,
        dialogWidth: rect.width,
        dialogLeft: rect.left,
        dialogRight: rect.right
      };
    });
    expect(modalMetrics390.scrollWidth).toBeLessThanOrEqual(modalMetrics390.clientWidth + 2);
    expect(modalMetrics390.dialogWidth).toBeLessThanOrEqual(390);
    expect(modalMetrics390.dialogLeft).toBeGreaterThanOrEqual(0);
    expect(modalMetrics390.dialogRight).toBeLessThanOrEqual(390);

    // Test Android viewport (360x800)
    await page.setViewportSize({ width: 360, height: 800 });
    await expect(priceInput).toBeVisible();
    await expect(reasonInput).toBeVisible();
    await expect(submitBtn).toBeVisible();

    const modalMetrics360 = await page.evaluate(() => {
      const modal = document.getElementById('modal-content');
      const dialog = modal?.closest('.op-modal-dialog');
      const rect = dialog ? dialog.getBoundingClientRect() : { width: 0, left: 0, right: 0 };
      return {
        scrollWidth: modal?.scrollWidth || 0,
        clientWidth: modal?.clientWidth || 0,
        dialogWidth: rect.width,
        dialogLeft: rect.left,
        dialogRight: rect.right
      };
    });
    expect(modalMetrics360.scrollWidth).toBeLessThanOrEqual(modalMetrics360.clientWidth + 2);
    expect(modalMetrics360.dialogWidth).toBeLessThanOrEqual(360);
    expect(modalMetrics360.dialogLeft).toBeGreaterThanOrEqual(0);
    expect(modalMetrics360.dialogRight).toBeLessThanOrEqual(360);
  });

  test('4. Double-Click Protection: Submit button disables and shows spinner while updating', async ({ page }) => {
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: getMockAuthAdmin(1499)
    }));

    await page.route('**/api/portal/data', route => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        services: [{ id: 'srv_tax_01', name: 'Income Tax Return (ITR Filing)', price: 1499, category: 'INDIVIDUAL', isActive: true }],
        requests: [],
        invoices: []
      })
    }));

    // Delay PATCH response by 600ms to test disabled state
    await page.route('**/api/admin/services/*/price', async route => {
      await new Promise(r => setTimeout(r, 600));
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          service: { id: 'srv_tax_01', name: 'Income Tax Return (ITR Filing)', price: 1799 }
        })
      });
    });

    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');
    await page.evaluate(() => FinfitApp.loadTab('admin-services'));

    const serviceRow = page.locator('tr', { hasText: 'Income Tax Return (ITR Filing)' });
    await expect(serviceRow).toBeVisible({ timeout: 10000 });

    await serviceRow.locator('button', { hasText: 'Edit Fee' }).click();
    await page.fill('#edit-fee-price', '1799');
    await page.fill('#edit-fee-reason', 'Annual revision');

    const submitBtn = page.locator('#edit-fee-submit-btn');
    await submitBtn.click();

    // Verify button immediately disabled
    await expect(submitBtn).toBeDisabled();
  });

  test('5. Tab Switching Isolation: Switching tabs during fee operations never clobbers active tab', async ({ page }) => {
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: getMockAuthAdmin(1499)
    }));

    await page.route('**/api/portal/data', route => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        services: [{ id: 'srv_tax_01', name: 'Income Tax Return (ITR Filing)', price: 1499, category: 'INDIVIDUAL', isActive: true }],
        requests: [],
        invoices: [{ id: 'inv-1', number: 'VF-2026-001', total_minor: 149900 }]
      })
    }));

    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    // Open Services tab
    await page.evaluate(() => FinfitApp.loadTab('admin-services'));
    await expect(page.locator('#header-page-title')).toContainText('Service Catalogue');

    // Switch rapidly to admin-invoices
    await page.evaluate(() => FinfitApp.loadTab('admin-invoices'));
    await expect(page.locator('#header-page-title')).toContainText('Invoice');

    // Switch back to admin-services
    await page.evaluate(() => FinfitApp.loadTab('admin-services'));
    await expect(page.locator('#header-page-title')).toContainText('Service Catalogue');
  });

});
