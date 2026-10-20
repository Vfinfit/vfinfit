const { test, expect } = require('@playwright/test');
const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

for (const line of fs.readFileSync('extra.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
}

const cf = require('../../ai-agent/server/server/cashfree');

test('Test Cashfree checkout with _modal vs _self in browser', async ({ page }) => {
  // 1. Create a real Cashfree order on production
  const orderId = 'TEST_MODAL_' + Date.now();
  console.log('Creating Cashfree order:', orderId);
  const order = await cf.provider('/orders', {
    method: 'POST',
    body: JSON.stringify({
      order_id: orderId,
      order_amount: 299,
      order_currency: 'INR',
      customer_details: {
        customer_id: 'cust_test_modal',
        customer_name: 'Variz Singh',
        customer_email: 'singh.variz31@gmail.com',
        customer_phone: '9155790632'
      },
      order_meta: {
        return_url: 'https://www.vfinfit.com/client?cashfree_order_id=' + orderId
      }
    })
  });

  console.log('Order created! Session:', order.payment_session_id?.slice(0, 30));

  // 2. Open a test page hosted on production origin or local page
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Cashfree Checkout Test</title>
        <script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>
      </head>
      <body>
        <h1>Cashfree Checkout Test</h1>
        <button id="pay-modal-btn">Open Modal Checkout</button>
        <div id="status">Ready</div>
        <script>
          const cashfree = window.Cashfree({ mode: "production" });
          document.getElementById('pay-modal-btn').addEventListener('click', () => {
            document.getElementById('status').innerText = 'Opening...';
            try {
              const res = cashfree.checkout({
                paymentSessionId: "${order.payment_session_id}",
                redirectTarget: "_modal"
              });
              document.getElementById('status').innerText = 'Invoked: ' + JSON.stringify(res);
            } catch(e) {
              document.getElementById('status').innerText = 'Error: ' + e.message;
            }
          });
        </script>
      </body>
    </html>
  `);

  console.log('Clicking Open Modal Checkout button...');
  await page.locator('#pay-modal-btn').click();
  await page.waitForTimeout(4000);

  const statusText = await page.locator('#status').innerText();
  console.log('Status text after click:', statusText);

  // Check if Cashfree modal iframe or overlay appeared
  const iframes = await page.locator('iframe').count();
  console.log('Total iframes on page:', iframes);
  for (let i = 0; i < iframes; i++) {
    const src = await page.locator('iframe').nth(i).getAttribute('src');
    const id = await page.locator('iframe').nth(i).getAttribute('id');
    console.log(`Iframe ${i}: id="${id}", src="${src}"`);
  }

  // Check Cashfree modal overlay container
  const cfModal = page.locator('#cf-modal-container, .cf-modal, iframe[id*="cashfree"], iframe[name*="cashfree"]');
  console.log('Cashfree modal locator count:', await cfModal.count());
  
  // Dump all div/iframe selectors or body html snippet
  const bodyHtml = await page.evaluate(() => document.body.innerHTML);
  console.log('Body length:', bodyHtml.length);
  const elements = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('*')).map(el => ({
      tag: el.tagName,
      id: el.id,
      className: el.className,
      style: el.getAttribute('style')
    })).filter(e => e.tag === 'IFRAME' || (e.id && e.id.toLowerCase().includes('cf')) || (e.className && String(e.className).toLowerCase().includes('cf')));
  });
  const modalDetails = await page.evaluate(() => {
    const iframes = Array.from(document.querySelectorAll('iframe'));
    return iframes.map(f => ({
      src: f.src,
      name: f.name,
      parentTag: f.parentElement?.tagName,
      parentStyle: f.parentElement?.getAttribute('style'),
      parentClasses: f.parentElement?.className,
      rect: f.getBoundingClientRect()
    }));
  });
  console.log('Modal details:', JSON.stringify(modalDetails, null, 2));
  await page.screenshot({ path: 'scratch/cashfree-modal-test.png' });
});
