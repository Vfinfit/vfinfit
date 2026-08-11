import { test, expect } from '@playwright/test';
import { openDashboardAs, installSupabaseStub, mockUsersMe, TEST_USER_ID } from './helpers';

const OUT = 'C:/Users/variz/AppData/Local/Temp/claude/c--Users-variz-Desktop-INTERSHIP-finfit/76d492e5-328f-45d5-b1c0-a95273706672/scratchpad';

test('finbot: gear and new-chat both give visible feedback', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));

  await page.setViewportSize({ width: 1600, height: 950 });
  await openDashboardAs(page, 'ADMIN');
  await page.waitForFunction(() => !!document.getElementById('finbot-gear'), null, { timeout: 10000 });

  // gear opens, close button closes it again
  await expect(page.locator('#finbot-settings')).toBeHidden();
  await page.click('#finbot-gear');
  await expect(page.locator('#finbot-settings')).toBeVisible();
  await page.screenshot({ path: `${OUT}/v-gear-open.png` });
  await page.click('#finbot-settings-close');
  await expect(page.locator('#finbot-settings')).toBeHidden();

  // new chat clears and says so
  await page.evaluate(() => {
    const box = document.getElementById('finbot-messages')!;
    box.insertAdjacentHTML('beforeend', '<div class="finbot-msg user">a previous question</div>');
  });
  await page.click('#finbot-clear');
  await expect(page.locator('#finbot-messages')).toContainText('New chat started');
  await expect(page.locator('#finbot-messages')).not.toContainText('a previous question');
  await page.screenshot({ path: `${OUT}/v-newchat.png` });

  expect(errors, 'no page errors').toEqual([]);
});

test('finbot: a different user signing in gets a fresh chat', async ({ page }) => {
  await installSupabaseStub(page, { dbRole: 'ADMIN', hasSession: true });
  await mockUsersMe(page, 'ADMIN');

  // Transcript left behind by a previous admin on this machine.
  await page.addInitScript(() => {
    localStorage.setItem('finbot_history', JSON.stringify([
      { role: 'user', content: 'list every client of mine' },
      { role: 'assistant', content: 'CONFIDENTIAL PRIOR ANSWER' },
    ]));
    localStorage.setItem('finbot_history_owner', 'some-other-admin-id');
    sessionStorage.setItem('finbot_session_active', '1'); // the old restore trigger
  });

  await page.goto('/dashboard.html');
  await page.waitForFunction(() => !!document.getElementById('finbot-messages'), null, { timeout: 10000 });
  await page.waitForTimeout(1200);

  await expect(page.locator('#finbot-messages')).not.toContainText('CONFIDENTIAL PRIOR ANSWER');
  await expect(page.locator('#finbot-messages')).toContainText('Namaste BOSS');
  expect(await page.evaluate(() => localStorage.getItem('finbot_history_owner'))).toBe(TEST_USER_ID);
});

test('finbot: the same user keeps their chat across a tab switch', async ({ page }) => {
  await installSupabaseStub(page, { dbRole: 'ADMIN', hasSession: true });
  await mockUsersMe(page, 'ADMIN');
  await page.addInitScript((uid) => {
    localStorage.setItem('finbot_history', JSON.stringify([
      { role: 'user', content: 'my own earlier question' },
      { role: 'assistant', content: 'my own earlier answer' },
    ]));
    localStorage.setItem('finbot_history_owner', uid as string);
  }, TEST_USER_ID);

  await page.goto('/dashboard.html');
  await page.waitForFunction(() => !!document.getElementById('finbot-messages'), null, { timeout: 10000 });
  await page.waitForTimeout(1200);
  await expect(page.locator('#finbot-messages')).toContainText('my own earlier answer');
});

test('delete customer: a refused delete reports failure instead of claiming success', async ({ page }) => {
  await installSupabaseStub(page, { dbRole: 'ADMIN', hasSession: true });
  await mockUsersMe(page, 'ADMIN');
  await page.goto('/dashboard.html');
  await page.waitForFunction(() => !!(window as any).FinfitAPI, null, { timeout: 10000 });

  // Stub client whose customer delete is denied by RLS.
  const res = await page.evaluate(async () => {
    const chain = (denyDelete: boolean) => {
      const c: any = {
        select: () => c, eq: () => c, in: () => c, order: () => c,
        delete: () => ({ ...c, __del: true }),
        maybeSingle: async () => ({ data: denyDelete ? { id: 'cust-1' } : null, error: null }),
        then: (r: any) => Promise.resolve({ data: null, error: null }).then(r),
      };
      return c;
    };
    (window as any).FinFitAuth.getClient = () => ({ from: () => chain(true) });
    return (window as any).FinfitAPI.deleteCustomer('cust-1');
  });
  expect(res.success).toBe(false);
  expect(String(res.error)).toContain('still present');

  // And it must not have been added to the local hide-list on failure.
  const blocked = await page.evaluate(() => localStorage.getItem('finfit_deleted_customers'));
  expect(blocked === null || !blocked.includes('cust-1')).toBe(true);
});

test('delete customer: a successful delete reports success and hides the row', async ({ page }) => {
  await installSupabaseStub(page, { dbRole: 'ADMIN', hasSession: true });
  await mockUsersMe(page, 'ADMIN');
  await page.goto('/dashboard.html');
  await page.waitForFunction(() => !!(window as any).FinfitAPI, null, { timeout: 10000 });

  const res = await page.evaluate(async () => {
    const c: any = {
      select: () => c, eq: () => c, in: () => c, order: () => c, delete: () => c,
      maybeSingle: async () => ({ data: null, error: null }),
      then: (r: any) => Promise.resolve({ data: null, error: null }).then(r),
    };
    (window as any).FinFitAuth.getClient = () => ({ from: () => c });
    return (window as any).FinfitAPI.deleteCustomer('cust-2');
  });
  expect(res.success).toBe(true);
  const blocked = await page.evaluate(() => localStorage.getItem('finfit_deleted_customers'));
  expect(blocked).toContain('cust-2');
});

test('status email: failure is reported, never announced as sent', async ({ page }) => {
  await openDashboardAs(page, 'ADMIN');

  // Email service refuses (no RESEND_API_KEY server-side).
  await page.route('**/api/send-status-email', r =>
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, emailSent: false }) }));

  const res = await page.evaluate(() => (window as any).FinfitOTP.sendNotificationEmail({
    to: 'client@example.com', clientName: 'Test Client', type: 'REJECTED', requestId: 'abcdef123456',
  }));
  expect(res.success).toBe(false);
  expect(String(res.error)).toContain('RESEND_API_KEY');
});

test('status email: a real send reports success', async ({ page }) => {
  await openDashboardAs(page, 'ADMIN');
  let body: any = null;
  await page.route('**/api/send-status-email', r => {
    body = JSON.parse(r.request().postData() || '{}');
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, emailSent: true }) });
  });

  const res = await page.evaluate(() => (window as any).FinfitOTP.sendNotificationEmail({
    to: 'client@example.com', clientName: 'Test Client', type: 'APPROVED', requestId: 'abcdef123456',
  }));
  expect(res.success).toBe(true);
  expect(body).toMatchObject({ to: 'client@example.com', status: 'APPROVED', requestId: 'abcdef123456' });
});

test('FinfitOTP is loaded on the dashboard at all', async ({ page }) => {
  await openDashboardAs(page, 'ADMIN');
  expect(await page.evaluate(() => typeof (window as any).FinfitOTP?.sendNotificationEmail)).toBe('function');
});

test('customer directory: a hostile name cannot execute in the admin session', async ({ page }) => {
  page.on('dialog', d => d.dismiss());
  await openDashboardAs(page, 'ADMIN');

  await page.evaluate(() => {
    (window as any).__xss = 0;
    (window as any).FinfitAPI.fetchCustomers = async () => ({
      success: true,
      data: [{ id: 'c1', name: `<img src=x onerror="window.__xss=1">`, email: 'b@x.com', phone: '9000000002' }],
    });
  });
  await page.evaluate(() => (window as any).FinfitApp.renderAdminCustomers());
  await page.waitForTimeout(500);

  expect(await page.evaluate(() => (window as any).__xss)).toBe(0);
});

test('customer directory: an apostrophe in a name does not break the row buttons', async ({ page }) => {
  page.on('dialog', d => d.dismiss());
  await openDashboardAs(page, 'ADMIN');

  await page.evaluate(() => {
    (window as any).FinfitAPI.fetchCustomers = async () => ({
      success: true,
      data: [{ id: 'c1', name: "Aisha D'Souza", email: 'a@x.com', phone: '9000000001' }],
    });
  });
  await page.evaluate(() => (window as any).FinfitApp.renderAdminCustomers());
  await page.waitForTimeout(500);

  const got = await page.evaluate(() => {
    const btn = document.querySelector('button[onclick*="confirmDeleteCustomer"]') as HTMLElement;
    if (!btn) return null;
    let received: any = null;
    const real = (window as any).FinfitApp.confirmDeleteCustomer;
    (window as any).FinfitApp.confirmDeleteCustomer = (id: string, name: string) => { received = { id, name }; };
    btn.click();
    (window as any).FinfitApp.confirmDeleteCustomer = real;
    return received;
  });
  expect(got).toEqual({ id: 'c1', name: "Aisha D'Souza" });
});

test('service requests: an unbilled request shows no invented amount', async ({ page }) => {
  await openDashboardAs(page, 'ADMIN');
  await page.evaluate(() => {
    (window as any).FinfitAPI.fetchRequests = async () => ({
      success: true,
      data: [{ id: 'req-unbilled-1', status: 'PENDING', customerName: 'No Payment Yet', serviceName: 'GST Filing', createdAt: new Date().toISOString() }],
    });
  });
  await page.evaluate(() => (window as any).FinfitApp.renderAdminRequests());
  await page.waitForTimeout(500);

  const text = await page.locator('#view-container').innerText();
  expect(text).toContain('Not billed yet');
  expect(text).not.toContain('1,500');
});

test('agent wallet: a failed lookup reports an error rather than a zero balance', async ({ page }) => {
  await openDashboardAs(page, 'ADMIN');
  await page.route('**/api/v1/agent/wallet', r =>
    r.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ success: false, error: 'boom' }) }));

  const res = await page.evaluate(() => (window as any).FinfitAPI.fetchAgentWallet());
  expect(res.success).toBe(false);
  expect(res.data).toBeUndefined();
});

test('approve/reject: a REST failure does not abort the whole action', async ({ page }) => {
  await openDashboardAs(page, 'ADMIN');
  // The REST backend refuses, as it does in production without a valid token.
  await page.route('**/api/v1/service-requests/**', r =>
    r.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ success: false, error: 'Unauthorized' }) }));

  const reached = await page.evaluate(async () => {
    let updated: any = null;
    const chain: any = {
      select: () => chain, eq: () => chain, in: () => chain, order: () => chain, insert: () => chain,
      update: (v: any) => { updated = v; return chain; },
      maybeSingle: async () => ({ data: { id: 'r1', customerId: 'c1', customer: { id: 'c1', name: 'X', email: 'x@y.com' } }, error: null }),
      single: async () => ({ data: null, error: null }),
      then: (res: any) => Promise.resolve({ data: null, error: null }).then(res),
    };
    (window as any).FinFitAuth.getClient = () => ({ from: () => chain });
    (window as any).FinfitApp.renderAdminRequests = async () => {};
    (window as any).FinfitOTP.sendNotificationEmail = async () => ({ success: true });
    await (window as any).FinfitApp.handleUpdateRequestStatus('r1', 'COMPLETED');
    return updated;
  });
  // Proof the handler got past the throwing REST call to the Supabase write.
  expect(reached).toEqual({ status: 'COMPLETED' });
});

test('approve/reject: the list says APPROVED and REJECTED, not COMPLETED', async ({ page }) => {
  await openDashboardAs(page, 'ADMIN');
  await page.evaluate(() => {
    (window as any).FinfitAPI.fetchRequests = async () => ({
      success: true,
      data: [
        { id: 'r-done', status: 'COMPLETED', customerName: 'A', serviceName: 'GST', totalAmount: 100, createdAt: new Date().toISOString() },
        { id: 'r-rej', status: 'REJECTED', customerName: 'B', serviceName: 'ITR', totalAmount: 200, createdAt: new Date().toISOString() },
      ],
    });
  });
  await page.evaluate(() => (window as any).FinfitApp.renderAdminRequests());
  await page.waitForTimeout(400);

  const text = await page.locator('#view-container').innerText();
  expect(text).toContain('APPROVED');
  expect(text).toContain('REJECTED');
  expect(text).not.toContain('COMPLETED');
});

test('approve/reject: sends notification email to new client using notes email', async ({ page }) => {
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  await openDashboardAs(page, 'ADMIN');
  await page.route('**/api/v1/service-requests/**', r =>
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) }));

  const sentEmail = await page.evaluate(async () => {
    let emailPayload: any = null;
    const createChain = () => {
      const c: any = {
        select: () => c,
        eq: () => c,
        in: () => c,
        order: () => c,
        insert: () => c,
        update: () => c,
        maybeSingle: async () => ({
          data: {
            id: 'r-new-1',
            customerId: null,
            notes: 'Submitted for New Client. Email: newclient@example.com. Phone: 9876543210',
            customer: null
          },
          error: null
        }),
        single: async () => ({ data: { id: 'c-new-1' }, error: null }),
        then: (onfulfilled: any) => Promise.resolve({ data: null, error: null }).then(onfulfilled)
      };
      return c;
    };
    (window as any).FinFitAuth.getClient = () => ({ from: () => createChain() });
    (window as any).FinfitApp.renderAdminRequests = async () => {};
    (window as any).FinfitOTP = (window as any).FinfitOTP || {};
    (window as any).FinfitOTP.sendNotificationEmail = async (payload: any) => {
      console.log('sendNotificationEmail CALLED WITH:', JSON.stringify(payload));
      emailPayload = payload;
      return { success: true };
    };

    await (window as any).FinfitApp.handleUpdateRequestStatus('r-new-1', 'REJECTED');
    return emailPayload;
  });

  expect(sentEmail).toEqual({
    to: 'newclient@example.com',
    clientName: 'New Client',
    type: 'REJECTED',
    requestId: 'r-new-1'
  });
});

