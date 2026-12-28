const { randomUUID } = require('node:crypto');
const { createStore } = require('./store');
const { paymentSummary } = require('./portal-finance');
const { sendEmail } = require('./email');
const {scanFile}=require('./file-security');
const states = ['DRAFT','SUBMITTED','PENDING','IN_REVIEW','DOCUMENTS_REQUIRED','PROCESSING','PAYMENT_PENDING','COMPLETED','DELIVERED','REJECTED','CANCELLED'];
const uuid = value => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value || '');
const esc = value => String(value || '').replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));

function computeWorkflowStage(status) {
  const norm = String(status || 'PENDING').toUpperCase();
  switch (norm) {
    case 'COMPLETED':
    case 'DELIVERED':
      return { stageNumber: 4, totalStages: 4, stageName: 'Complete & Delivered', progressPercent: 100, isTerminal: true };
    case 'PROCESSING':
    case 'IN_PROGRESS':
      return { stageNumber: 3, totalStages: 4, stageName: 'Statutory Processing & Filing', progressPercent: 75, isTerminal: false };
    case 'PAYMENT_PENDING':
    case 'APPROVED':
      return { stageNumber: 2, totalStages: 4, stageName: 'Approved — Payment Required', progressPercent: 50, isTerminal: false };
    case 'DOCUMENTS_REQUIRED':
      return { stageNumber: 1, totalStages: 4, stageName: 'Additional Documents Required', progressPercent: 25, isActionRequired: true, isTerminal: false };
    case 'IN_REVIEW':
      return { stageNumber: 1, totalStages: 4, stageName: 'Formal CA Review In Progress', progressPercent: 35, isTerminal: false };
    case 'REJECTED':
      return { stageNumber: 1, totalStages: 4, stageName: 'Application Denied', progressPercent: 25, isTerminal: true };
    case 'CANCELLED':
      return { stageNumber: 1, totalStages: 4, stageName: 'Cancelled', progressPercent: 0, isTerminal: true };
    case 'DRAFT':
      return { stageNumber: 1, totalStages: 4, stageName: 'Draft Intake', progressPercent: 15, isTerminal: false };
    case 'SUBMITTED':
    case 'PENDING':
    default:
      return { stageNumber: 1, totalStages: 4, stageName: 'Intake Queue & CA Review', progressPercent: 25, isTerminal: false };
  }
}

function installPortal(app, { wrap, store = createStore() }) {
  async function flushNotifications() {
    if (process.env.NOTIFICATIONS_DRY_RUN === 'true' || (process.env.RECOVERY_LOGIN_ONLY === 'true' || (process.env.VERCEL_ENV === 'production' && process.env.RECOVERY_LOGIN_ONLY !== 'false') || (process.env.VERCEL_ENV === 'preview' && (process.env.RECOVERY_PREVIEW_READ_ONLY === 'true' || (process.env.VERCEL_GIT_COMMIT_REF === 'recovery-supabase-preview' && process.env.RECOVERY_PREVIEW_READ_ONLY !== 'false')))) || !process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return;
    try {
      const worker = require('../../../api/notification-jobs');
      if (worker?.dispatch) await worker.dispatch({ store });
    } catch (error) {
      console.warn('[portal] notification dispatch failed:', error.message);
    }
  }
  const admin = req => req.authUser?.role === 'ADMIN';
  const permitted=(req,name)=>admin(req)||req.authUser?.role==='EMPLOYEE'&&req.employeeProfile?.active&&req.employeeProfile.permissions?.[name]===true;
  async function ownRequest(req, id) {
    if (!uuid(id)) return null;
    const records = await store.rows(`service_request?id=eq.${id}&select=*`);
    const row = records[0];
    if (!row) return null;
    if (admin(req) || row.customerId === req.clientId) return row;
    if (req.authUser.role === 'EMPLOYEE' && row.assignedToUserId === req.authUser.id) return row;
    // Agents only see requests submitted by a kiosk they own.
    if (req.authUser.role === 'AGENT' && row.submittedByKioskId) {
      const kiosks = await store.rows(`kiosk?id=eq.${row.submittedByKioskId}&agentId=eq.${req.authUser.id}&select=id`);
      if (kiosks.length) return row;
    }
    return null;
  }
  app.get('/api/portal/notifications', wrap(async (req,res)=>{
    if(!admin(req))return res.status(403).json({error:'Administrator access required.'});
    const [emails,deliveries]=await Promise.all([
      store.rows('portal_email_outbox?select=id,event_type,status,attempts,last_error,created_at&order=created_at.desc,id'),
      store.rows('portal_delivery_outbox?select=id,channel,status,attempts,last_error,created_at&order=created_at.desc,id')
    ]);
    res.json({emails,deliveries});
  }));
  app.get('/api/portal/data', wrap(async (req, res) => {
    // Non-blocking background advancement of due reviews with 10-minute cooldown
    const now = Date.now();
    if (!(process.env.RECOVERY_LOGIN_ONLY === 'true' || (process.env.VERCEL_ENV === 'production' && process.env.RECOVERY_LOGIN_ONLY !== 'false') || (process.env.VERCEL_ENV === 'preview' && (process.env.RECOVERY_PREVIEW_READ_ONLY === 'true' || (process.env.VERCEL_GIT_COMMIT_REF === 'recovery-supabase-preview' && process.env.RECOVERY_PREVIEW_READ_ONLY !== 'false')))) && (!global._lastAdvanceDueReview || now - global._lastAdvanceDueReview > 600000)) {
      global._lastAdvanceDueReview = now;
      store.call('/rest/v1/rpc/portal_advance_due_reviews', { method: 'POST', body: '{}' }).catch(() => null);
    }

    let scope;
    if (admin(req)) scope = '';
    else if (req.authUser.role === 'CUSTOMER' && req.clientId) scope = `&customerId=eq.${req.clientId}`;
    else if (req.authUser.role === 'EMPLOYEE') scope = `&assignedToUserId=eq.${req.authUser.id}`;
    else if (req.authUser.role === 'AGENT') {
      const kiosks = await store.rows(`kiosk?agentId=eq.${req.authUser.id}&select=id`);
      scope = kiosks.length ? `&submittedByKioskId=in.(${kiosks.map(k=>k.id).join(',')})` : '&id=eq.00000000-0000-0000-0000-000000000000';
    } else return res.status(403).json({error:'No account is linked to this portal.'});

    const paymentScope = admin(req) ? '' : req.authUser.role === 'CUSTOMER' ? `&customerId=eq.${req.clientId}` : null;

    const isAdmin = admin(req);
    // Parallel Batch 1: Execute primary independent queries concurrently
    const [
      rawRequests,
      servicesRaw,
      customersRaw,
      notifications,
      paymentsDirect,
      adminInvoicesRaw,
      adminDeliverablesRaw,
      adminReceiptsRaw
    ] = await Promise.all([
      store.rows('service_request?select=*,service:serviceId(id,name),customer:customerId(id,name,email,phone)&order=createdAt.desc,id.asc' + scope),
      store.rows('service?select=id,name,description,isActive,category,displayOrder,service_pricing(basePrice,isActive)&isActive=eq.true&order=displayOrder,id'),
      isAdmin ? store.rows('customer?select=id,userId,name,email,phone,referralSource,createdAt,user:userId(id,name,email,phone)&order=name,id') : req.authUser.role === 'AGENT' && req.kioskId ? store.rows(`customer?referredByKioskId=eq.${req.kioskId}&select=id,userId,name,email,phone,referralSource,createdAt,user:userId(id,name,email,phone)&order=name,id`) : Promise.resolve([]),
      store.rows(`portal_notifications?recipient_user_id=eq.${encodeURIComponent(req.authUser.id)}&select=id,event_type,title,body,request_id,read_at,created_at&order=created_at.desc`),
      paymentScope !== null ? store.rows('payment?select=*&order=createdAt.desc,id.asc' + paymentScope) : Promise.resolve(null),
      isAdmin ? store.rows('billing_invoices?select=id,number,request_id,customer_id,items,subtotal_minor,discount_minor,tax_minor,total_minor,coupon_code,customer_snapshot,created_at&order=created_at.desc') : Promise.resolve(null),
      isAdmin ? store.rows('service_deliverable?select=id,serviceRequestId,label,fileName,fileSize,createdAt&order=createdAt.desc') : Promise.resolve(null),
      isAdmin ? store.rows('billing_receipts?select=id,number,invoice_id,amount_minor,method,reference,created_at&order=created_at.desc') : Promise.resolve(null)
    ]);

    let requests = rawRequests.map(r => ({ ...r, ...computeWorkflowStage(r.status), workflow: computeWorkflowStage(r.status) }));
    if(req.isExtension)return res.json({requests});

    const services = servicesRaw.filter(service => service.category !== 'INTERNAL' && !String(service.description || '').startsWith('DUMMY_SEED')).map(service => {
      const pricing = (service.service_pricing || []).find(row => row.isActive) || service.service_pricing?.[0];
      const { service_pricing, ...clean } = service;
      return { ...clean, price: pricing?.basePrice == null ? null : Number(pricing.basePrice) };
    });
    let customers = customersRaw || [];

    // Parallel Batch 2: Dependent queries (payments if scoped by request, deliverables, invoices if non-admin)
    let paymentsPromise;
    if (paymentsDirect !== null) {
      paymentsPromise = Promise.resolve(paymentsDirect);
    } else if (requests.length) {
      const pBatches = [];
      for (let i = 0; i < requests.length; i += 50) {
        pBatches.push(store.rows(`payment?select=*&serviceRequestId=in.(${requests.slice(i, i + 50).map(r => r.id).join(',')})&order=createdAt.desc,id.asc`));
      }
      paymentsPromise = Promise.all(pBatches).then(batches => batches.flat());
    } else {
      paymentsPromise = Promise.resolve([]);
    }

    let deliverablesPromise;
    if (adminDeliverablesRaw !== null) {
      deliverablesPromise = Promise.resolve(adminDeliverablesRaw);
    } else if (requests.length) {
      const dBatches = [];
      for (let i = 0; i < requests.length; i += 50) {
        dBatches.push(store.rows(`service_deliverable?serviceRequestId=in.(${requests.slice(i, i + 50).map(r => r.id).join(',')})&select=id,serviceRequestId,label,fileName,fileSize,createdAt&order=createdAt.desc`));
      }
      deliverablesPromise = Promise.all(dBatches).then(batches => batches.flat());
    } else {
      deliverablesPromise = Promise.resolve([]);
    }

    let invoicesPromise;
    if (adminInvoicesRaw !== null) {
      invoicesPromise = Promise.resolve(adminInvoicesRaw);
    } else if (requests.length) {
      const iBatches = [];
      for (let i = 0; i < requests.length; i += 50) {
        iBatches.push(store.rows(`billing_invoices?request_id=in.(${requests.slice(i, i + 50).map(r => r.id).join(',')})&select=id,number,request_id,customer_id,items,subtotal_minor,discount_minor,tax_minor,total_minor,coupon_code,customer_snapshot,created_at&order=created_at.desc`));
      }
      invoicesPromise = Promise.all(iBatches).then(batches => batches.flat());
    } else {
      invoicesPromise = Promise.resolve([]);
    }

    let [payments, deliverables, invoices] = await Promise.all([
      paymentsPromise,
      deliverablesPromise,
      invoicesPromise
    ]);

    payments = payments.map(({id,serviceRequestId,customerId,baseAmount,taxAmount,discountAmount,totalAmount,currency,method,status,taxBreakdown,paidAt,refundAmount,createdAt})=>({id,serviceRequestId,customerId,baseAmount,taxAmount,discountAmount,totalAmount,currency,method,status,taxBreakdown,paidAt,refundAmount,createdAt}));

    // Parallel Batch 3: Receipts across invoices
    let receipts = [];
    if (adminReceiptsRaw !== null) {
      receipts = adminReceiptsRaw;
    } else if (invoices.length) {
      const rBatches = [];
      for (let i = 0; i < invoices.length; i += 50) {
        rBatches.push(store.rows(`billing_receipts?invoice_id=in.(${invoices.slice(i, i + 50).map(inv => inv.id).join(',')})&select=id,number,invoice_id,amount_minor,method,reference,created_at&order=created_at.desc`));
      }
      const resolvedBatches = await Promise.all(rBatches);
      receipts = resolvedBatches.flat();
    }

    const receiptsByInvoice = receipts.reduce((acc, r) => {
      acc[r.invoice_id] = (acc[r.invoice_id] || 0) + Number(r.amount_minor);
      return acc;
    }, {});
    invoices = invoices.map(inv => ({
      ...inv,
      paid_minor: receiptsByInvoice[inv.id] || 0,
      balance_minor: Math.max(0, Number(inv.total_minor) - (receiptsByInvoice[inv.id] || 0))
    }));
    const totalInvoiced = invoices.reduce((sum, inv) => sum + Number(inv.total_minor), 0);
    const totalPaid = receipts.reduce((sum, r) => sum + Number(r.amount_minor), 0);
    const billingSummary = { totalInvoiced: totalInvoiced / 100, totalPaid: totalPaid / 100, totalOutstanding: Math.max(0, totalInvoiced - totalPaid) / 100, currency: 'INR' };
    
    // Enrich requests with invoice amounts or catalog base prices so amounts are never ₹0
    const invoiceByRequest = invoices.reduce((acc, inv) => {
      if (!acc[inv.request_id]) acc[inv.request_id] = inv;
      return acc;
    }, {});
    const servicePriceMap = services.reduce((acc, s) => {
      acc[s.id] = s.price;
      return acc;
    }, {});
    requests = requests.map(r => {
      const inv = invoiceByRequest[r.id];
      const catalogPrice = Number(servicePriceMap[r.serviceId] || 0);
      const invoiceAmount = inv ? Number(inv.total_minor) / 100 : 0;
      const totalAmount = invoiceAmount || catalogPrice;
      return {
        ...r,
        serviceName: r.service?.name || r.serviceName || null,
        customerName: r.customer?.name || r.customerName || null,
        invoice: inv || null,
        hasInvoice: !!inv,
        invoiceNumber: inv?.number || null,
        totalAmount,
        amount: totalAmount
      };
    });

    const requestsByCustomer = requests.reduce((acc, r) => {
      if (r.customerId) acc[r.customerId] = (acc[r.customerId] || 0) + 1;
      return acc;
    }, {});
    const invoicesByCustomer = invoices.reduce((acc, inv) => {
      const custId = inv.customer_id;
      if (custId) {
        acc[custId] = (acc[custId] || 0) + Number(inv.total_minor || 0);
      } else if (inv.request_id) {
        const req = requests.find(r => r.id === inv.request_id);
        if (req && req.customerId) {
          acc[req.customerId] = (acc[req.customerId] || 0) + Number(inv.total_minor || 0);
        }
      }
      return acc;
    }, {});
    customers = (customersRaw || []).map(c => {
      const name = c.name || c.user?.name || 'Unnamed customer';
      const email = c.email || c.user?.email || null;
      const phone = c.phone || c.user?.phone || null;
      const requestCount = requestsByCustomer[c.id] || 0;
      const totalBilledMinor = invoicesByCustomer[c.id] || 0;
      const totalBilled = totalBilledMinor / 100;
      return {
        ...c,
        name,
        email,
        phone,
        requestCount,
        totalBilled,
        totalSpent: totalBilled
      };
    });

    if(req.authUser.role==='CUSTOMER'){
      const completed=new Set(requests.filter(row=>row.status==='COMPLETED').map(row=>row.id));
      deliverables=deliverables.filter(file=>completed.has(file.serviceRequestId));
    }
    res.json({ user:req.authUser, employeeProfile:req.employeeProfile, customer:(req.client && req.client.id) ? req.client : null, requests,payments,services,customers,deliverables,notifications,invoices,receipts,summary:paymentSummary(payments),billingSummary,updatedAt:new Date().toISOString() });
  }));
  app.patch('/api/portal/profile', wrap(async(req,res)=>{
    if(req.authUser.role!=='CUSTOMER'||!req.clientId)return res.status(403).json({error:'Client portal access required.'});
    const name=String(req.body?.name||'').trim(),phone=String(req.body?.phone||'').trim();
    if(name.length<2||name.length>120||phone.length>25||phone&&!/^[0-9+() -]{7,25}$/.test(phone))return res.status(400).json({error:'Enter a valid name and phone number.'});
    const result=await store.call('/rest/v1/rpc/portal_update_client_profile',{method:'POST',body:JSON.stringify({actor_user_id:req.authUser.id,display_name:name,phone_number:phone})});
    res.json(result);
  }));
  app.post('/api/portal/requests', wrap(async(req,res)=>{
    const {serviceId,notes='',requestId,customerId,submit=false}=req.body||{};
    const target=admin(req)||req.authUser.role==='AGENT'?customerId:req.clientId;
    if (!uuid(serviceId)||!uuid(target)||!uuid(requestId)||typeof notes!=='string'||notes.length>3000) return res.status(400).json({error:'Select a service and customer, and enter a valid request.'});
    if (!admin(req)&&!['CUSTOMER','AGENT'].includes(req.authUser.role)) return res.status(403).json({error:'You cannot create applications.'});
    if (req.authUser.role==='AGENT') {
      if (!req.kioskId) return res.status(403).json({error:'No kiosk is assigned to your account.'});
      const owned = await store.rows(`customer?id=eq.${target}&referredByKioskId=eq.${req.kioskId}&select=id`);
      if (!owned.length) return res.status(404).json({error:'Assigned customer not found.'});
    }
    const result=await store.call('/rest/v1/rpc/portal_create_request',{method:'POST',body:JSON.stringify({p_request_id:requestId,p_service_id:serviceId,p_customer_id:target,p_actor_id:req.authUser.id,p_notes:notes.trim(),p_submit:submit===true})});
    flushNotifications().catch(e => console.warn('[portal] async flush error:', e.message));
    res.status(result.created===false?200:201).json({success:true,...result});
  }));
  app.post('/api/portal/requests/:id/approve',wrap(async(req,res)=>{
    if(!admin(req))return res.status(403).json({error:'Administrator access required.'});
    const row=await ownRequest(req,req.params.id);
    if(!row)return res.status(404).json({error:'Application not found.'});
    // Authoritative Customer Identity Resolution
    // Verify client customer exists and is properly linked
    let clientCustomer = null;
    if (row.customerId) {
      const existing = await store.rows(`customer?id=eq.${encodeURIComponent(row.customerId)}&select=id,userId,name,email,phone,referralSource`);
      if (existing.length > 0) {
        clientCustomer = existing[0];
      }
    }

    const safePatch = async (query, value) => {
      if (typeof store.patch === 'function') return store.patch(query, value);
      if (typeof store.call === 'function') return store.call('/rest/v1/' + query, { method: 'PATCH', body: JSON.stringify(value) });
    };

    // If customer record was not found by row.customerId, check if client already has a customer record
    if (!clientCustomer) {
      const clientEmail = (row.customerEmail || row.customer?.email || '').trim().toLowerCase();
      if (clientEmail) {
        const byEmail = await store.rows(`customer?email=ilike.${encodeURIComponent(clientEmail)}&select=id,userId,name,email,phone,referralSource&order=createdAt.desc&limit=1`);
        if (byEmail.length > 0) {
          clientCustomer = byEmail[0];
          await safePatch(`service_request?id=eq.${encodeURIComponent(row.id)}`, { customerId: clientCustomer.id, updatedAt: new Date().toISOString() });
          row.customerId = clientCustomer.id;
        }
      }
    }

    // If client customer still doesn't exist, provision one atomically
    if (!clientCustomer) {
      const newCustId = randomUUID();
      const clientName = (row.customerName || row.customer?.name || 'Client').trim();
      const clientEmail = (row.customerEmail || row.customer?.email || null);
      const clientPhone = (row.customerPhone || row.customer?.phone || null);
      
      let linkedUserId = null;
      if (clientEmail) {
        const users = await store.rows(`user?email=ilike.${encodeURIComponent(clientEmail)}&select=id,name,phone`);
        if (users.length > 0) {
          linkedUserId = users[0].id;
        }
      }

      const created = await store.call('/rest/v1/customer', {
        method: 'POST',
        headers: { 'Prefer': 'return=representation' },
        body: JSON.stringify({
          id: newCustId,
          userId: linkedUserId,
          name: clientName,
          email: clientEmail,
          phone: clientPhone,
          referralSource: 'SELF',
          updatedAt: new Date().toISOString()
        })
      });
      clientCustomer = Array.isArray(created) ? created[0] : (created || { id: newCustId, userId: linkedUserId, name: clientName, email: clientEmail, phone: clientPhone });
      await safePatch(`service_request?id=eq.${encodeURIComponent(row.id)}`, { customerId: clientCustomer.id, updatedAt: new Date().toISOString() });
      row.customerId = clientCustomer.id;
    } else if (!clientCustomer.userId && clientCustomer.email) {
      // Customer exists but userId is not linked — link to public.user if one exists
      const users = await store.rows(`user?email=ilike.${encodeURIComponent(clientCustomer.email)}&select=id,name,phone`);
      if (users.length > 0) {
        await safePatch(`customer?id=eq.${encodeURIComponent(clientCustomer.id)}`, {
          userId: users[0].id,
          name: clientCustomer.name || users[0].name,
          phone: clientCustomer.phone || users[0].phone,
          updatedAt: new Date().toISOString()
        });
        clientCustomer.userId = users[0].id;
      }
    }

    let result;
    try {
      result=await store.call('/rest/v1/rpc/portal_approve_request',{method:'POST',body:JSON.stringify({p_request_id:row.id,p_actor_id:req.authUser.id})});
    } catch (approvalError) {
      result = null;
    }

    let invoice = result?.invoice || (await store.rows(`billing_invoices?request_id=eq.${encodeURIComponent(row.id)}&select=*&order=created_at.desc`))[0];
    const service = (await store.rows(`service?id=eq.${encodeURIComponent(row.serviceId)}&select=id,name`))[0];
    const pricing = (await store.rows(`service_pricing?serviceId=eq.${encodeURIComponent(row.serviceId)}&isActive=eq.true&select=basePrice,createdAt&order=createdAt.desc`))[0];
    const amount = Math.round(Number(pricing?.basePrice||0)*100);

    if (!invoice) {
      if (!service || !Number.isSafeInteger(amount) || amount <= 0) {
        return res.status(409).json({error:'This service has no active price configured. Configure pricing before approval.'});
      }
      invoice = await store.call('/rest/v1/rpc/portal_issue_invoice', {
        method: 'POST',
        body: JSON.stringify({
          invoice_id: randomUUID(),
          request_id: row.id,
          actor_id: req.authUser.id,
          details: {
            items: [{ description: service.name, quantity: 1, unit_minor: amount }],
            subtotal_minor: amount,
            discount_minor: 0,
            tax_minor: 0,
            total_minor: amount,
            tax_bps: 0,
            coupon_code: null
          }
        })
      });
    }

    // Authoritative transition to PAYMENT_PENDING with audit trail
    try {
      await store.call('/rest/v1/rpc/portal_update_request', {
        method: 'POST',
        body: JSON.stringify({
          p_request_id: row.id,
          p_new_status: 'PAYMENT_PENDING',
          p_actor_id: req.authUser.id,
          p_reason: 'Application approved by administrator; invoice generated automatically'
        })
      });
    } catch (updErr) {
      await store.patch(`service_request?id=eq.${encodeURIComponent(row.id)}`, {
        status: 'PAYMENT_PENDING',
        status_reason: 'Application approved by administrator; invoice generated automatically',
        updatedAt: new Date().toISOString()
      });
      await store.call('/rest/v1/application_history', {
        method: 'POST',
        headers: { 'Prefer': 'return=representation' },
        body: JSON.stringify({
          request_id: row.id,
          actor_id: req.authUser.id,
          previous_status: row.status,
          new_status: 'PAYMENT_PENDING',
          reason: 'Application approved by administrator; invoice generated automatically'
        })
      }).catch(() => null);
    }

    // Ensure client notification is recorded in portal_notifications if customer has linked user
    if (clientCustomer?.userId) {
      await store.call('/rest/v1/portal_notifications', {
        method: 'POST',
        headers: { 'Prefer': 'resolution=ignore-duplicates' },
        body: JSON.stringify({
          event_key: `APPLICATION_APPROVED:${row.id}:${invoice?.id || 'inv'}`,
          recipient_user_id: clientCustomer.userId,
          event_type: 'APPLICATION_APPROVED',
          title: 'Application approved',
          body: `Your application is approved. Invoice ${invoice?.number || ''} is ready for payment.`,
          request_id: row.id
        })
      }).catch(() => null);
    }

    const current = (await store.rows(`service_request?id=eq.${encodeURIComponent(row.id)}&select=*,service:serviceId(id,name),customer:customerId(id,name,email,phone)`))[0];
    const invoiceAmount = invoice ? Number(invoice.total_minor) / 100 : (amount / 100);
    const baseRequest = (result && result.request) ? result.request : (result && result.id) ? result : {};
    const approvedRequest = {
      ...baseRequest,
      ...(current || row),
      status: 'PAYMENT_PENDING',
      ...computeWorkflowStage('PAYMENT_PENDING'),
      workflow: computeWorkflowStage('PAYMENT_PENDING'),
      totalAmount: invoiceAmount,
      amount: invoiceAmount,
      invoice: invoice || null,
      hasInvoice: true
    };
    if (baseRequest.approved_at) approvedRequest.approved_at = baseRequest.approved_at;
    await flushNotifications();
    res.json({success:true,portalApproval:true,request:approvedRequest,invoice});
  }));
  app.get('/api/portal/requests/:id', wrap(async (req, res) => {
    if (!uuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid request UUID. Authoritative database UUID required.' });
    }
    const row = await ownRequest(req, req.params.id);
    if (!row) {
      return res.status(404).json({ error: 'Service request not found.' });
    }

    const [services, pricingRows, customerRows, invoices, documents, deliverables, requirements, history] = await Promise.all([
      store.rows(`service?id=eq.${encodeURIComponent(row.serviceId)}&select=id,name,description,category,displayOrder`),
      store.rows(`service_pricing?serviceId=eq.${encodeURIComponent(row.serviceId)}&isActive=eq.true&select=basePrice,currency,label&order=createdAt.desc`),
      store.rows(`customer?id=eq.${encodeURIComponent(row.customerId)}&select=id,userId,name,email,phone,referralSource`),
      store.rows(`billing_invoices?request_id=eq.${encodeURIComponent(row.id)}&select=id,number,request_id,customer_id,items,subtotal_minor,discount_minor,tax_minor,total_minor,coupon_code,customer_snapshot,created_at&order=created_at.desc`),
      store.rows(`service_request_document?serviceRequestId=eq.${encodeURIComponent(row.id)}&select=*,type:documentTypeId(id,name,fields:document_field(*)),values:document_field_value(*)`),
      store.rows(`service_deliverable?serviceRequestId=eq.${encodeURIComponent(row.id)}&select=id,label,fileName,fileSize,createdAt,mimeType&order=createdAt.desc`),
      row.document_schema || store.rows(`service_document?serviceId=eq.${encodeURIComponent(row.serviceId)}&select=*,type:documentTypeId(id,name,fields:document_field(*))`),
      store.rows(`application_history?request_id=eq.${encodeURIComponent(row.id)}&select=*&order=created_at.desc`)
    ]);

    let receipts = [];
    if (invoices.length) {
      try {
        receipts = await store.rows(`billing_receipts?invoice_id=in.(${invoices.map(i => i.id).join(',')})&select=id,number,invoice_id,amount_minor,method,reference,created_at&order=created_at.desc`);
      } catch (_) {}
    }

    const service = services[0] || null;
    const pricing = pricingRows[0] || null;
    const customer = customerRows[0] || null;
    const catalogPrice = Number(pricing?.basePrice || 0);
    const latestInvoice = invoices[0] || null;
    const invoiceAmount = latestInvoice ? Number(latestInvoice.total_minor) / 100 : 0;
    const totalAmount = invoiceAmount || catalogPrice;
    const workflow = computeWorkflowStage(row.status);

    let safeDocs = documents;
    let safeDeliverables = deliverables;
    if (req.authUser.role === 'CUSTOMER') {
      safeDocs = documents.map(d => ({ ...d, values: (d.values || []).map(({ fileUrl, ...v }) => v) }));
      if (!['COMPLETED', 'DELIVERED'].includes(row.status)) {
        safeDeliverables = [];
      }
    }

    const detailedRequest = {
      ...row,
      reference: `REQ-${row.id.slice(0, 8)}`,
      displayReference: `#REQ-${row.id.slice(0, 8)}`,
      serviceId: row.serviceId,
      serviceName: service?.name || 'Service Application',
      service: service ? { ...service, price: catalogPrice } : null,
      customerId: row.customerId,
      customerName: customer?.name || '',
      customerEmail: customer?.email || '',
      customerPhone: customer?.phone || '',
      customer: customer || null,
      amount: totalAmount,
      totalAmount,
      catalogPrice,
      invoiceAmount,
      hasInvoice: !!latestInvoice,
      invoice: latestInvoice || null,
      invoices,
      receipts,
      documents: safeDocs,
      deliverables: safeDeliverables,
      requirements,
      history,
      workflow,
      stageNumber: workflow.stageNumber,
      totalStages: workflow.totalStages,
      stageName: workflow.stageName,
      progressPercent: workflow.progressPercent,
      isActionRequired: workflow.isActionRequired || false,
      isTerminal: workflow.isTerminal || false
    };

    res.json({ success: true, request: detailedRequest, data: detailedRequest });
  }));
  app.patch('/api/portal/requests/:id',wrap(async(req,res)=>{
    if(!permitted(req,'updateStatus')&&!['CUSTOMER','AGENT'].includes(req.authUser.role))return res.status(403).json({error:'You do not have permission to change application status.'});
    const row=await ownRequest(req,req.params.id);
    if(!row)return res.status(404).json({error:'Request not found.'});
    const reason=String(req.body?.reason||'').trim();
    if(!states.includes(req.body.status)||reason.length<3||reason.length>1000)return res.status(400).json({error:'Select a valid status and enter a clear reason.'});
    // The migration RPC updates the request and queues its notification in one transaction.
    const result=await store.call('/rest/v1/rpc/portal_update_request',{method:'POST',body:JSON.stringify({p_request_id:row.id,p_new_status:req.body.status,p_actor_id:req.authUser.id,p_reason:reason})});
    await flushNotifications();
    res.json({success:true,...result});
  }));
  app.get('/api/portal/requests/:id/documents',wrap(async(req,res)=>{
    const row=await ownRequest(req,req.params.id);
    if(!row)return res.status(404).json({error:'Request not found.'});
    const [documents,deliverables,requirements,history]=await Promise.all([
      store.rows(`service_request_document?serviceRequestId=eq.${row.id}&select=*,type:documentTypeId(id,name,fields:document_field(*)),values:document_field_value(*)`),
      store.rows(`service_deliverable?serviceRequestId=eq.${row.id}&select=id,label,fileName,fileSize,createdAt`),
      row.document_schema || store.rows(`service_document?serviceId=eq.${row.serviceId}&select=*,type:documentTypeId(id,name,fields:document_field(*))`),
      store.rows(`document_submission_history?request_id=eq.${row.id}&select=*&order=created_at.desc`)
    ]);
    // Storage paths are never public download permissions.
    res.json({documents:documents.map(d=>({...d,values:d.values.map(({fileUrl,...v})=>v)})),deliverables:req.authUser.role==='CUSTOMER'&&!['COMPLETED','DELIVERED'].includes(row.status)?[]:deliverables,requirements,history:history.map(h=>({...h,field_values:h.field_values.map(({fileUrl,...v})=>v)}))});
  }));
  app.post('/api/portal/requests/:id/documents',wrap(async(req,res)=>{
    const row=await ownRequest(req,req.params.id);
    if(!row)return res.status(404).json({error:'Request not found.'});
    if(['COMPLETED','DELIVERED','CANCELLED','REJECTED'].includes(row.status))return res.status(409).json({error:'This request is closed. Contact support to reopen it.'});
    const {documentTypeId,values}=req.body||{};
    if(!uuid(documentTypeId)||!Array.isArray(values)||values.length>30)return res.status(400).json({error:'Invalid document submission.'});
    const requirements=row.document_schema ? row.document_schema.filter(d=>d.documentTypeId===documentTypeId) : await store.rows(`service_document?serviceId=eq.${row.serviceId}&documentTypeId=eq.${documentTypeId}&select=documentTypeId`);
    if(!requirements.length)return res.status(400).json({error:'This document is not required by the service.'});
    const fields=requirements[0]?.type?.fields || await store.rows(`document_field?documentTypeId=eq.${documentTypeId}&select=*`);
    const normalized=[];
    for(const field of fields){
      const value=values.find(v=>v.fieldId===field.id)||{};
      const isFile=['FILE','PHOTO'].includes(field.fieldType);
      if(field.required && (isFile?!value.data:!String(value.textValue||'').trim()))return res.status(400).json({error:`${field.label} is required.`});
      if(isFile && value.data){
        if(!['application/pdf','image/jpeg','image/png'].includes(value.mimeType)||(field.allowedMimeTypes?.length&&!field.allowedMimeTypes.includes(value.mimeType)))return res.status(400).json({error:'Upload a supported PDF, JPG or PNG file.'});
        const buffer=Buffer.from(value.data,'base64');
        const max=Math.min(3,field.maxFileSizeMb||3)*1024*1024;
        if(!buffer.length||buffer.length>max)return res.status(400).json({error:'File exceeds the allowed size (maximum 3 MB).'});
        const fileName=String(value.fileName||'document').slice(0,120);
        let scanStatus;try{scanStatus=await scanFile(buffer,value.mimeType,fileName);}catch(error){return res.status(400).json({error:error.message});}
        normalized.push({fieldId:field.id,buffer,mimeType:value.mimeType,fileName,scanStatus});
      }else if(!isFile){
        const textValue=String(value.textValue||'').trim();
        if(textValue.length>Math.min(field.maxLength||5000,5000)||(textValue && field.minLength && textValue.length<field.minLength))return res.status(400).json({error:`Check the length of ${field.label}.`});
        normalized.push({fieldId:field.id,textValue});
      }
    }
    // Existing approved submissions cannot be overwritten without review.
    const existing=await store.rows(`service_request_document?serviceRequestId=eq.${row.id}&documentTypeId=eq.${documentTypeId}&select=id,status`);
    if(existing.some(d=>d.status==='APPROVED'))return res.status(409).json({error:'An approved document cannot be replaced. Contact support.'});
    const uploadId=randomUUID();
    const uploaded=[];
    try{
      for(const value of normalized)if(value.buffer){
        const key=`${row.customerId}/${row.id}/${uploadId}/${value.fieldId}`;
        await store.call('/storage/v1/object/documents/'+key,{method:'POST',headers:{'Content-Type':value.mimeType,'x-upsert':'false'},body:value.buffer});
        uploaded.push(key);value.fileUrl=key;value.fileSize=value.buffer.length;delete value.buffer;
      }
      var result=await store.call('/rest/v1/rpc/portal_submit_document',{method:'POST',body:JSON.stringify({request_id:row.id,document_type_id:documentTypeId,field_values:normalized})});
    }catch(error){await Promise.allSettled(uploaded.map(key=>store.call('/storage/v1/object/documents/'+key,{method:'DELETE'})));throw error;}
    res.status(201).json({success:true,...result});
  }));
  app.get('/api/portal/requests/:id/files/:fileId',wrap(async(req,res)=>{
    const row=await ownRequest(req,req.params.id);
    if(!row||!uuid(req.params.fileId))return res.status(404).json({error:'File not found.'});
    let files=await store.rows(`service_deliverable?id=eq.${req.params.fileId}&serviceRequestId=eq.${row.id}&select=fileUrl,fileName`);
    if(files.length&&req.authUser.role==='CUSTOMER'&&!['COMPLETED','DELIVERED'].includes(row.status))return res.status(404).json({error:'File not found.'});
    if(!files.length){
      const docs=await store.rows(`service_request_document?serviceRequestId=eq.${row.id}&select=id`);
      for(const doc of docs){files=await store.rows(`document_field_value?id=eq.${req.params.fileId}&serviceRequestDocumentId=eq.${doc.id}&select=fileUrl,fileName`);if(files.length)break;}
    }
    if(!files.length){
      const versions=await store.rows(`document_submission_history?request_id=eq.${row.id}&select=field_values`);
      const previous=versions.flatMap(v=>v.field_values||[]).find(v=>v.id===req.params.fileId);
      if(previous)files=[previous];
    }
    if(!files[0]?.fileUrl)return res.status(404).json({error:'File not found.'});
    let path=files[0].fileUrl;
    if(/^https?:/i.test(path)){
      const parsed=new URL(path);const origin=new URL(process.env.SUPABASE_URL).origin;
      if(parsed.origin!==origin)return res.status(409).json({error:'This file uses a legacy storage provider. Contact support for access.'});
      const marker='/documents/';if(!parsed.pathname.includes(marker))return res.status(400).json({error:'Invalid storage path.'});path=parsed.pathname.split(marker)[1];
    }
    if(path.includes('..')||path.includes('?'))return res.status(400).json({error:'Invalid storage path.'});
    const signed=await store.call('/storage/v1/object/sign/documents/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',body:JSON.stringify({expiresIn:60})});
    const url=signed.signedURL||signed.signedUrl;
    if(!url)throw new Error('Could not create a download link.');
    res.json({url:new URL(url.startsWith('/object/')?'/storage/v1'+url:url,process.env.SUPABASE_URL).href});
  }));
  app.post('/api/portal/customers',wrap(async(req,res)=>{
    if(!admin(req)&&!(req.authUser.role==='AGENT'&&req.kioskId))return res.status(403).json({error:'Assigned kiosk or administrator access required.'});
    const {name,email,phone}=req.body||{};
    if(typeof name!=='string'||name.trim().length<2||name.length>120||!/^\S+@\S+\.\S+$/.test(email||''))return res.status(400).json({error:'Enter a name and valid email.'});
    const rows=await store.insert('customer',{name:name.trim(),email:email.trim().toLowerCase(),phone:String(phone||'').slice(0,25),referralSource:req.authUser.role==='AGENT'?'AGENT':'SELF',referredByKioskId:req.authUser.role==='AGENT'?req.kioskId:null});
    res.status(201).json({success:true,customer:rows[0]});
  }));
  app.post('/api/portal/notifications/:id/retry',wrap(async(req,res)=>{
    if(!admin(req)||req.isImpersonating)return res.status(403).json({error:'Administrator access required.'});
    if(!uuid(req.params.id))return res.status(400).json({error:'Invalid notification.'});
    const channel=req.body?.queue==='delivery'?'portal_delivery_outbox':'portal_email_outbox';
    const providerGuard=channel==='portal_email_outbox'?'&provider_message_id=is.null':'&provider_id=is.null';
    const rows=await store.call(`/rest/v1/${channel}?id=eq.${req.params.id}&status=eq.failed${providerGuard}`,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({status:'pending',attempts:0,last_error:null,available_at:new Date().toISOString(),claimed_at:null})});
    if(!rows?.length)return res.status(409).json({error:'Only failed messages that were not accepted by the provider can be retried.'});
    res.json({success:true,status:'pending'});
  }));
  app.patch('/api/portal/notifications/:id/read',wrap(async(req,res)=>{
    if(!uuid(req.params.id))return res.status(400).json({error:'Invalid notification.'});
    const rows=await store.call(`/rest/v1/portal_notifications?id=eq.${req.params.id}&recipient_user_id=eq.${encodeURIComponent(req.authUser.id)}`,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({read_at:new Date().toISOString()})});
    if(!rows?.length)return res.status(404).json({error:'Notification not found.'});
    res.json({success:true});
  }));
  app.post('/api/portal/notifications/mark-all-read',wrap(async(req,res)=>{
    await store.call(`/rest/v1/portal_notifications?recipient_user_id=eq.${encodeURIComponent(req.authUser.id)}&read_at=is.null`,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({read_at:new Date().toISOString()})}).catch(()=>null);
    res.json({success:true});
  }));
  require('./billing').installBilling(app,{wrap,store,ownRequest});
  require('./admin-operations').installAdminOperations(app,{wrap,store});
  require('./admin-assistant').installAdminAssistant(app,{wrap,store});
  app.get('/api/portal/requests/:id/history',wrap(async(req,res)=>{
    const row=await ownRequest(req,req.params.id);
    if(!row)return res.status(404).json({error:'Request not found.'});
    res.json(await store.rows(`application_history?request_id=eq.${row.id}&select=*&order=created_at.desc`));
  }));
  app.patch('/api/portal/requests/:id/documents/:documentId',wrap(async(req,res)=>{
    if(!permitted(req,'reviewDocuments'))return res.status(403).json({error:'Document review permission is required.'});
    const row=await ownRequest(req,req.params.id);
    if(!row||!uuid(req.params.documentId))return res.status(404).json({error:'Document not found.'});
    const {status,reason}=req.body||{};
    if(!['APPROVED','REJECTED'].includes(status)||typeof reason!=='string'||reason.length>2000||(status==='REJECTED'&&!reason.trim()))return res.status(400).json({error:'Choose a review decision and provide a reason for rejection.'});
    const result=await store.patch(`service_request_document?id=eq.${req.params.documentId}&serviceRequestId=eq.${row.id}`,{status,reviewNote:reason.trim(),reviewedBy:req.authUser.id,reviewedAt:new Date().toISOString()});
    if(!result.length)return res.status(404).json({error:'Document not found.'});
    res.json({success:true,document:result[0]});
  }));
  app.post('/api/portal/requests/:id/deliverables',wrap(async(req,res)=>{
    if(!permitted(req,'deliverDocuments'))return res.status(403).json({error:'Final document delivery permission is required.'});
    const row=await ownRequest(req,req.params.id);
    if(!row)return res.status(404).json({error:'Application not found.'});
    if(row.status!=='PROCESSING')return res.status(409).json({error:'Documents must be processing before final delivery.'});
    const {data,mimeType,fileName,label}=req.body||{};
    if(typeof data!=='string'||data.length>4200000||typeof fileName!=='string'||!fileName.trim()||fileName.length>120||typeof label!=='string'||label.length>200)return res.status(400).json({error:'Select a file and enter a short label.'});
    const buffer=Buffer.from(data,'base64');
    if(!buffer.length||buffer.length>3*1024*1024)return res.status(400).json({error:'Upload a PDF, PNG or JPG up to 3 MB.'});
    let scanStatus;try{scanStatus=await scanFile(buffer,mimeType,fileName);}catch(error){return res.status(400).json({error:error.message});}
    const key=`${row.customerId}/${row.id}/delivered/${randomUUID()}`;
    let result;
    try{
      await store.call('/storage/v1/object/documents/'+key,{method:'POST',headers:{'Content-Type':mimeType,'x-upsert':'false'},body:buffer});
      result=await store.insert('service_deliverable',{serviceRequestId:row.id,uploadedBy:req.authUser.id,fileUrl:key,fileName,fileSize:buffer.length,mimeType,label,scan_status:scanStatus});
      // The database migration performs this transition atomically. This
      // fallback keeps already-running production schemas consistent too.
      await store.patch(`service_request?id=eq.${encodeURIComponent(row.id)}&status=eq.PROCESSING`,{status:'COMPLETED',status_reason:'Final document delivered to client vault'});
    }catch(error){if(result?.[0]?.id)await store.call('/rest/v1/service_deliverable?id=eq.'+encodeURIComponent(result[0].id),{method:'DELETE'}).catch(()=>null);await store.call('/storage/v1/object/documents/'+key,{method:'DELETE'}).catch(()=>null);throw error;}
    await flushNotifications();
    res.status(201).json({success:true,id:result[0].id});
  }));
  app.post('/api/portal/requests/:id/assign',wrap(async(req,res)=>{
    if(!admin(req))return res.status(403).json({error:'Administrator access required.'});
    const row=await ownRequest(req,req.params.id);
    if(!row||!uuid(req.body?.userId))return res.status(400).json({error:'Select an application and employee.'});
    const staff=await store.rows(`user?id=eq.${req.body.userId}&role=eq.EMPLOYEE&status=eq.ACTIVE&select=id`);
    if(!staff.length)return res.status(400).json({error:'Select an active employee.'});
    const result=await store.patch(`service_request?id=eq.${row.id}`,{assignedToUserId:req.body.userId});
    res.json({success:true,request:result[0]});
  }));
}
module.exports={installPortal};
