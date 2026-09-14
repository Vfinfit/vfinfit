const {test,expect}=require('@playwright/test');
test('new website exposes complete client account entry points',async({page})=>{
 await page.goto('/new?signup=1');
 await expect(page.getByRole('heading',{name:/create your client account/i})).toBeVisible();
 await expect(page.locator('form').getByRole('button',{name:/create account/i})).toBeVisible();
 const dialog=page.getByRole('dialog');await dialog.getByRole('button',{name:'Sign in',exact:true}).click();
 await expect(dialog.getByRole('button',{name:/continue with google/i})).toBeVisible();
 await expect(dialog.getByRole('button',{name:/forgot password/i})).toBeVisible();
 await dialog.getByRole('button',{name:/sign in with an email code/i}).click();
 await expect(dialog.getByRole('button',{name:/send sign-in code/i})).toBeVisible();
});
test('subscription plans preserve billing choice in the consultation flow',async({page})=>{
 await page.goto('/#pricing');
 await expect(page.getByRole('heading',{name:/choose the support/i})).toBeVisible();
 await expect(page.locator('.subscription-card')).toHaveCount(3);
 await expect(page.locator('.subscription-card').filter({hasText:'Growth'})).toContainText('₹2,999');
 await page.getByRole('button',{name:/annual save 20%/i}).click();
 const growth=page.locator('.subscription-card').filter({hasText:'Growth'});
 await expect(growth).toContainText('₹2,399');
 await growth.getByRole('button',{name:/discuss this plan/i}).click();
 await expect(page.getByRole('dialog').locator('select[name="topic"]')).toHaveValue('Growth subscription — annual billing');
});
test('role routes use their canonical shells and unauthenticated destinations',async({page,request})=>{
 const clientShell=await (await request.get('/client')).text();expect(clientShell).toMatch(/dashboard-main\.js|js\/app\.js/);
 const adminShell=await (await request.get('/admin')).text();expect(adminShell).toMatch(/portal-main\.jsx/);
 await page.goto('/client');await expect(page).toHaveURL(/\/\?login=client/);await expect(page.getByRole('heading',{name:/client portal/i})).toBeVisible();
 await page.goto('/admin');await expect(page).toHaveURL(/\/\?login=admin/);await expect(page.getByRole('heading',{name:/admin portal/i})).toBeVisible();
 await page.goto('/kiosk');await expect(page).toHaveURL(/\/\?login=kiosk/);await expect(page.getByRole('heading',{name:/kiosk portal/i})).toBeVisible();
 await page.goto('/employee');await expect(page).toHaveURL(/\/\?login=employee/);await expect(page.getByRole('heading',{name:/employee portal/i})).toBeVisible();
 await expect(page.getByRole('button',{name:/continue with google/i})).toHaveCount(0);
});
test('protected API fails closed and public assistant keeps a catalog fallback',async({request})=>{
 const denied=await request.get('/api/portal/data');expect(denied.status()).toBe(401);
 const assistant=await request.post('/api/public/assistant',{data:{message:'Help me choose a GST service'}});
 expect(assistant.status()).toBe(200);const body=await assistant.json();expect(body.reply).toBeTruthy();expect(['openai','service-catalog']).toContain(body.provider);
});
