import { test, expect } from '@playwright/test';
import { openDashboardAs } from './helpers';

// Exploratory probe. Not a permanent spec — used to confirm/refute suspected bugs.

test('probe: hostile + apostrophe customer names in the directory', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.dismiss());

  await openDashboardAs(page, 'ADMIN');

  await page.evaluate(() => {
    (window as any).__xss = 0;
    (window as any).FinfitAPI.fetchCustomers = async () => ({
      success: true,
      data: [
        { id: 'c1', name: "Aisha D'Souza", email: 'a@x.com', phone: '9000000001' },
        { id: 'c2', name: `<img src=x onerror="window.__xss=1">`, email: 'b@x.com', phone: '9000000002' },
        { id: 'c3', name: 'Normal Person', email: 'c@x.com', phone: '9000000003' },
      ],
    });
  });
  await page.evaluate(() => (window as any).FinfitApp.renderAdminCustomers());
  await page.waitForTimeout(600);

  const xss = await page.evaluate(() => (window as any).__xss);
  console.log('PROBE stored-XSS-fired:', xss);

  // Does the delete button for the apostrophe name have a parseable handler?
  const handlerBroken = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button[onclick*="confirmDeleteCustomer"]'));
    const target = btns.find(b => (b.getAttribute('onclick') || '').includes("D'Souza"));
    if (!target) return 'no button rendered for the apostrophe name';
    const code = target.getAttribute('onclick')!;
    try { new Function(code); return 'parses'; } catch (e: any) { return 'SyntaxError: ' + e.message; }
  });
  console.log('PROBE apostrophe-onclick:', handlerBroken);
  console.log('PROBE pageerrors:', JSON.stringify(errors));
});

test('probe: every admin tab renders without throwing', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));

  await openDashboardAs(page, 'ADMIN');

  const tabs = ['admin-overview', 'admin-requests', 'admin-customers', 'admin-users',
    'admin-kiosks', 'admin-services', 'admin-documents', 'admin-offers', 'admin-wallet'];

  for (const t of tabs) {
    errors.length = 0;
    const r = await page.evaluate(async (tab) => {
      try {
        await (window as any).FinfitApp.loadTab(tab);
        await new Promise(res => setTimeout(res, 700));
        const c = document.getElementById('view-container')!;
        return { html: c.innerHTML.length, text: (c.innerText || '').slice(0, 110).replace(/\s+/g, ' ') };
      } catch (e: any) { return { threw: String(e.message || e) }; }
    }, t);
    console.log(`PROBE tab ${t}:`, JSON.stringify(r), errors.length ? 'ERRORS=' + JSON.stringify(errors) : '');
  }
});

test('probe: notification title is not escaped', async ({ page }) => {
  page.on('dialog', d => d.dismiss());
  await openDashboardAs(page, 'ADMIN');
  const fired = await page.evaluate(async () => {
    (window as any).__nxss = 0;
    (window as any).FinfitAPI.fetchNotifications = async () => ({
      success: true,
      data: [{ id: 'n1', title: '<img src=x onerror="window.__nxss=1">', message: 'hi', is_read: false, created_at: new Date().toISOString() }],
    });
    await (window as any).FinfitApp.openNotificationsModal();
    await new Promise(r => setTimeout(r, 500));
    return (window as any).__nxss;
  });
  console.log('PROBE notification-XSS:', fired);
});
