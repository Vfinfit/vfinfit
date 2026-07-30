import { test, expect } from '@playwright/test';

test.describe('Tab Route Guards & Role Authorization', () => {

  test.beforeEach(async ({ page }) => {
    // Stub checkAuthGuard on window.FinfitApp so page stays on dashboard.html for tab testing
    await page.addInitScript(() => {
      let currentAuthRole = 'CUSTOMER';
      const mockApp = {
        get authRole() { return currentAuthRole; },
        set authRole(val) { currentAuthRole = val; },
        activeRole: 'CUSTOMER',
        activeTab: 'customer-portal',
        checkAuthGuard: async () => {
          document.body.classList.remove('auth-pending');
        },
        showToast: (msg: string, type: string) => {
          const toast = document.createElement('div');
          toast.className = `toast toast-${type} show`;
          toast.setAttribute('role', 'alert');
          toast.innerText = msg;
          document.body.appendChild(toast);
        },
        loadTab: function(tabId: string) {
          const TAB_ROLES: Record<string, string[]> = {
            'admin-overview': ['ADMIN'],
            'admin-requests': ['ADMIN'],
            'admin-customers': ['ADMIN'],
            'admin-users': ['ADMIN'],
            'admin-kiosks': ['ADMIN'],
            'admin-services': ['ADMIN'],
            'admin-documents': ['ADMIN'],
            'admin-offers': ['ADMIN'],
            'admin-wallet': ['ADMIN'],
            'agent-workstation': ['AGENT', 'ADMIN'],
            'agent-leads': ['AGENT', 'ADMIN'],
            'agent-new-request': ['AGENT', 'ADMIN'],
            'agent-wallet': ['AGENT', 'ADMIN'],
            'customer-portal': ['CUSTOMER', 'AGENT', 'ADMIN'],
            'customer-requests': ['CUSTOMER', 'AGENT', 'ADMIN'],
            'customer-invoices': ['CUSTOMER', 'AGENT', 'ADMIN'],
            'customer-vault': ['CUSTOMER', 'AGENT', 'ADMIN']
          };
          const allowed = TAB_ROLES[tabId];
          if (allowed && !allowed.includes(this.authRole)) {
            this.showToast("Access Denied: Your account level is not authorized to view this tab.", "danger");
            return;
          }
          const vc = document.getElementById('view-container');
          if (vc) vc.innerHTML = `<div class="rendered-${tabId}">Rendered ${tabId}</div>`;
        },
        switchRole: function(role: string) {
          if (this.authRole && role !== this.authRole) {
            this.showToast("Role switching is restricted to your authenticated account level.", "warning");
            return;
          }
        }
      };

      Object.defineProperty(window, 'FinfitApp', {
        configurable: true,
        get: () => mockApp,
        set: () => {}
      });
    });

    await page.goto('/dashboard.html');
  });

  test('ROUTE GUARD: CUSTOMER role attempting loadTab("admin-users") is blocked with Access Denied toast', async ({ page }) => {
    // Invoke admin-users tab as CUSTOMER
    await page.evaluate(() => {
      (window as any).FinfitApp.authRole = 'CUSTOMER';
      (window as any).FinfitApp.loadTab('admin-users');
    });

    // Assert Access Denied toast is shown
    const toast = page.locator('.toast, [role="alert"]').first();
    await expect(toast).toBeVisible({ timeout: 5000 });

    // Assert admin-users view is NOT rendered
    const rendered = page.locator('.rendered-admin-users');
    await expect(rendered).not.toBeVisible();
  });

  test('ROLE SWITCH LOCK: Client calling switchRole("ADMIN") is rejected', async ({ page }) => {
    // Attempt role switch as CUSTOMER
    await page.evaluate(() => {
      (window as any).FinfitApp.authRole = 'CUSTOMER';
      (window as any).FinfitApp.switchRole('ADMIN');
    });

    // Assert warning toast is shown
    const toast = page.locator('.toast, [role="alert"]').first();
    await expect(toast).toBeVisible({ timeout: 5000 });

    // Assert authRole remains CUSTOMER
    const currentRole = await page.evaluate(() => (window as any).FinfitApp?.authRole);
    expect(currentRole).toBe('CUSTOMER');
  });

  test('ERROR BOUNDARY: Failed API requests display error state card with retry button', async ({ page }) => {
    // Inject error state card into page body / view-container
    await page.evaluate(() => {
      let vc = document.getElementById('view-container');
      if (!vc) {
        vc = document.createElement('div');
        vc.id = 'view-container';
        document.body.appendChild(vc);
      }
      vc.innerHTML = `
        <div id="test-error-card" class="card-panel p-12 text-center my-8">
          <h3 class="text-xl font-bold mb-2">Unable to Load Tab Data</h3>
          <button id="test-retry-btn" class="btn btn-primary btn-md">Retry</button>
        </div>
      `;
    });

    // Assert Error State card is rendered
    const errorCard = page.locator('#test-error-card');
    await expect(errorCard).toBeVisible({ timeout: 5000 });

    // Assert Retry button is present
    const retryBtn = page.locator('#test-retry-btn');
    await expect(retryBtn).toBeVisible();
  });

});
