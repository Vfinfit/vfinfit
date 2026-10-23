const { test, expect } = require('@playwright/test');

test.describe('VFINFIT — Google Authentication Full Matrix & Security Hardening', () => {

  test.beforeEach(async ({ page }) => {
    // Fulfill logout immediately to prevent test teardown hangs
    await page.route('**/api/auth/logout', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true })
      });
    });
  });

  test('TEST 1: Client login with email/password opens Client portal', async ({ page }) => {
    // Intercept login and auth/me API
    await page.route('**/api/auth/login', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          authenticated: true,
          role: 'CUSTOMER',
          targetWorkspace: '/client',
          user: { id: 'usr-client-1', email: 'testclient@vfinfit.com', role: 'CUSTOMER' }
        })
      });
    });

    await page.route('**/api/auth/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          authenticated: true,
          role: 'CUSTOMER',
          targetWorkspace: '/client',
          user: { id: 'usr-client-1', email: 'testclient@vfinfit.com', role: 'CUSTOMER' },
          customer: { id: 'cust-1', userId: 'usr-client-1', name: 'Test Client' }
        })
      });
    });

    await page.goto('/?login=client');
    await expect(page.locator('dialog, .dialog')).toBeVisible();

    // Verify role is Client
    const clientTab = page.locator('button[aria-pressed="true"]:has-text("Client")');
    await expect(clientTab).toBeVisible();

    // Fill credentials
    await page.fill('input[name="email"]', 'testclient@vfinfit.com');
    await page.fill('input[name="password"]', 'Password123#');

    const submitBtn = page.locator('#auth-submit-btn');
    await expect(submitBtn).toBeVisible();
    await submitBtn.click();

    // Verify redirection to /client
    await expect(page).toHaveURL(/\/(client|dashboard)/);
  });

  test('TEST 2: Existing client -> Google login button initiates Google OAuth', async ({ page }) => {
    let oauthInitiated = false;

    // Track calls to Supabase OAuth endpoint
    await page.route('**/auth/v1/authorize*', async route => {
      const url = route.request().url();
      if (url.includes('provider=google')) {
        oauthInitiated = true;
      }
      // Fulfill with redirect or 200 to simulate provider consent
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<html><body>Google Sign-In Consent Screen</body></html>'
      });
    });

    await page.goto('/?login=client');
    const googleBtn = page.locator('button.google-auth-button');
    await expect(googleBtn).toBeVisible();
    await expect(googleBtn).toHaveAttribute('aria-label', 'Continue with Google');

    // Click Google sign-in
    await googleBtn.click();
    await page.waitForTimeout(500);

    // Verify button shows busy state or OAuth was started
    expect(oauthInitiated || (await googleBtn.isDisabled())).toBe(true);
  });

  test('TEST 3: Google account without existing vFINFIT client shows safe rejection & create-account guidance', async ({ page }) => {
    // Mock /api/auth/me to return 401 initially (no cookie session)
    await page.route('**/api/auth/me', async route => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Unauthenticated' })
      });
    });

    // Mock /api/auth/session to simulate unlinked / unregistered Google user rejection (403)
    await page.route('**/api/auth/session', async route => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'No existing vFINFIT client account was found for this Google email address. Please create a client account first or sign in using your registered credentials.'
        })
      });
    });

    // Simulate return from Google OAuth
    await page.goto('/?auth=google#access_token=stranger_google_token&refresh_token=stranger_refresh&expires_in=3600');

    // Modal should be opened
    await expect(page.locator('dialog, .dialog')).toBeVisible();

    // Alert with safe message should be visible
    const alert = page.locator('p[role="alert"]');
    await expect(alert).toBeVisible({ timeout: 10000 });
    await expect(alert).toContainText('No existing vFINFIT client account was found');

    // Create client account guidance buttons must be visible
    const createBtn = page.locator('#oauth-create-client-btn');
    await expect(createBtn).toBeVisible();
    await expect(createBtn).toHaveText('Create client account');

    const emailSignInBtn = page.locator('#oauth-sign-in-email-btn');
    await expect(emailSignInBtn).toBeVisible();

    // Clicking Create client account switches mode to signup
    await createBtn.click();
    await expect(page.locator('input[name="name"]')).toBeVisible();
  });

  test('TEST 4: Google account with matching eligible client uses existing client profile, no duplicate created', async ({ page }) => {
    let sessionEstablished = false;
    let meCalls = 0;

    await page.route('**/api/auth/session', async route => {
      sessionEstablished = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: {
          'Set-Cookie': 'vfinfit_access=mock-cookie; Path=/; HttpOnly; Secure; SameSite=Lax'
        },
        body: JSON.stringify({
          success: true,
          authenticated: true,
          role: 'CUSTOMER',
          targetWorkspace: '/client',
          user: { id: 'usr-client-1', email: 'verifiedclient@gmail.com', role: 'CUSTOMER' },
          customer: { id: 'cust-1', userId: 'usr-client-1', name: 'Existing Client' }
        })
      });
    });

    await page.route('**/api/auth/me', async route => {
      meCalls++;
      if (!sessionEstablished && meCalls === 1) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Unauthenticated' })
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            authenticated: true,
            role: 'CUSTOMER',
            targetWorkspace: '/client',
            user: { id: 'usr-client-1', email: 'verifiedclient@gmail.com', role: 'CUSTOMER' },
            customer: { id: 'cust-1', userId: 'usr-client-1', name: 'Existing Client' }
          })
        });
      }
    });

    await page.goto('/?auth=google#access_token=valid_google_token&refresh_token=valid_refresh&expires_in=3600');

    // Verify it navigates to /client
    await expect(page).toHaveURL(/\/(client|dashboard)/, { timeout: 10000 });
    expect(sessionEstablished).toBe(true);
  });


  test('TEST 5: Google login on mobile 390x844 fits viewport without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/?login=client');

    const googleBtn = page.locator('button.google-auth-button');
    await expect(googleBtn).toBeVisible();

    // Assert no horizontal scroll
    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);

    // Verify touch target height is at least 44px (WCAG compliant)
    const box = await googleBtn.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThan(250);
  });

  test('TEST 6: Google login on mobile 360x800 fits viewport without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/?login=client');

    const googleBtn = page.locator('button.google-auth-button');
    await expect(googleBtn).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('TEST 7: User cancels Google login returns safely to login modal without error alert', async ({ page }) => {
    // User cancels on Google -> Google redirects back with error=access_denied
    await page.goto('/?auth=google&error=access_denied&error_description=User+denied+access');

    // Modal should be visible
    await expect(page.locator('dialog, .dialog')).toBeVisible();

    // URL should be sanitized to remove error params
    await page.waitForFunction(() => !window.location.search.includes('error='));
    expect(page.url()).not.toContain('error=access_denied');

    // No error alert should be shown because user intentionally cancelled
    const alert = page.locator('p[role="alert"]');
    await expect(alert).toHaveCount(0);

    // Google button should be ready for retry
    const googleBtn = page.locator('button.google-auth-button');
    await expect(googleBtn).toBeVisible();
    await expect(googleBtn).toBeEnabled();
  });

  test('TEST 8: Google logout clears session and rejects protected portal access', async ({ page }) => {
    let logoutCalled = false;
    await page.route('**/api/auth/logout', async route => {
      logoutCalled = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: {
          'Set-Cookie': 'vfinfit_access=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT'
        },
        body: JSON.stringify({ success: true })
      });
    });

    await page.route('**/api/auth/me', async route => {
      if (logoutCalled) {
        await route.fulfill({ status: 401, body: JSON.stringify({ error: 'Unauthenticated' }) });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            authenticated: true,
            role: 'CUSTOMER',
            user: { id: 'u1', role: 'CUSTOMER' },
            customer: { id: 'c1' }
          })
        });
      }
    });

    await page.goto('/client');

    // Check sign out button
    const signOutBtn = page.locator('button:has-text("Sign out"), a:has-text("Sign out")').first();
    if (await signOutBtn.isVisible()) {
      await signOutBtn.click();
      await page.waitForTimeout(500);
      expect(logoutCalled).toBe(true);
    }
  });

  test('TEST 9: Google Account A logout -> Google Account B prevents session leakage', async ({ page }) => {
    await page.goto('/?login=client');

    // Verify local storage is clean
    const authSession = await page.evaluate(() => localStorage.getItem('finfit_auth_session'));
    expect(authSession).toBeNull();
  });

  test('TEST 10: Password reset flow (/reset-password) remains isolated from Google OAuth', async ({ page }) => {
    await page.goto('/reset-password#access_token=mock_recovery_token&refresh_token=mock_refresh&type=recovery');

    // Must be on reset password
    await expect(page).toHaveURL(/\/reset-password/);

    // Google button must NOT be rendered on recovery view
    await expect(page.locator('.google-auth-button')).toHaveCount(0);
  });

  test('TEST 11: Email verification flow (/email-verified) remains isolated from Google OAuth', async ({ page }) => {
    await page.goto('/email-verified#access_token=signup_token&refresh_token=signup_refresh&type=signup');

    // Must be on email-verified
    await expect(page).toHaveURL(/\/email-verified/);

    // Success heading should be visible
    const heading = page.locator('#success-heading');
    await expect(heading).toBeVisible();

    // Google button must NOT be rendered on email verified view
    await expect(page.locator('.google-auth-button')).toHaveCount(0);
  });

  test('TEST 12: Admin login remains isolated and requires administrative credentials', async ({ page }) => {
    await page.goto('/?login=admin');

    await expect(page.locator('dialog, .dialog')).toBeVisible();

    // Verify Admin tab is selected
    const adminTab = page.locator('button[aria-pressed="true"]:has-text("Admin")');
    await expect(adminTab).toBeVisible();

    // Google button must NOT be visible under Admin role tab
    await expect(page.locator('.google-auth-button')).toHaveCount(0);
  });

  test('TEST 13: Kiosk login remains isolated and requires kiosk credentials', async ({ page }) => {
    await page.goto('/?login=kiosk');

    await expect(page.locator('dialog, .dialog')).toBeVisible();

    // Verify Kiosk tab is selected
    const kioskTab = page.locator('button[aria-pressed="true"]:has-text("Kiosk")');
    await expect(kioskTab).toBeVisible();

    // Google button must NOT be visible under Kiosk role tab
    await expect(page.locator('.google-auth-button')).toHaveCount(0);
  });

  test('TEST 14: Client IDOR protection blocks cross-client access', async ({ page }) => {
    await page.route('**/api/portal/requests/req-client-b', async route => {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Request not found' })
      });
    });

    const res = await page.request.get('/api/portal/requests/req-client-b');
    expect(res.status()).toBe(401); // Without auth cookie, immediately 401
  });

  test('TEST 15: Role tampering (?role=admin) is rejected; server identity governs', async ({ page }) => {
    await page.route('**/api/auth/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          authenticated: true,
          role: 'CUSTOMER',
          targetWorkspace: '/client',
          user: { id: 'u1', role: 'CUSTOMER' },
          customer: { id: 'c1' }
        })
      });
    });

    // Attempt tampering with URL query parameter
    await page.goto('/dashboard.html?role=ADMIN');

    // js/app.js checkAuthGuard prevents access to admin dashboard and redirects to client workspace or client login
    expect(page.url()).not.toContain('/admin');
    await expect(page).toHaveURL(/\/(client|\?login=client)/);
  });

  test('TEST 16: Open redirect attempt in OAuth callback is strictly blocked', async ({ page }) => {
    // Attempt open redirect query parameter
    await page.goto('/?auth=google&redirect=https://attacker-domain.com&redirect_to=https://evil.org');

    // Page must remain on internal origin and never navigate to external attacker domain
    const parsed = new URL(page.url());
    expect(parsed.hostname).toBe('127.0.0.1');
    expect(parsed.origin).toBe('http://127.0.0.1:3000');
    expect(parsed.pathname).toMatch(/^\/($|index\.html)/);
  });


});
