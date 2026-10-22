const { randomUUID } = require('node:crypto');
function minor(value) {
  const text=String(value ?? '0');
  if(!/^\d{1,9}(\.\d{1,2})?$/.test(text))throw new Error('Use a positive amount with at most two decimal places.');
  return Math.round(Number(text)*100);
}
function invoiceTotals(body) {
  if(!Array.isArray(body.items)||!body.items.length||body.items.length>50)throw new Error('Add between one and 50 invoice items.');
  const items=body.items.map(item=>{
    if(typeof item.description!=='string'||!item.description.trim()||item.description.length>200||!Number.isInteger(Number(item.quantity))||Number(item.quantity)<1||Number(item.quantity)>10000)throw new Error('Enter an item description and a whole-number quantity.');
    return {description:item.description.trim(),quantity:Number(item.quantity),unit_minor:minor(item.unitPrice)};
  });
  const subtotal=items.reduce((sum,item)=>sum+item.quantity*item.unit_minor,0), discount=minor(body.discount);
  const taxBps=minor(body.taxPercent);
  if(discount>subtotal||taxBps>10000)throw new Error('Discount or tax rate is out of range.');
  const tax=Math.round((subtotal-discount)*taxBps/10000),total=subtotal-discount+tax;
  if(!Number.isSafeInteger(total)||total<=0||total>10000000000)throw new Error('Invoice total is out of range.');
  return {items,subtotal_minor:subtotal,discount_minor:discount,tax_minor:tax,total_minor:total,tax_bps:taxBps};
}
function installBilling(app,{wrap,store,ownRequest}) {
  require('./cashfree').installRoutes(app,{wrap,store,ownRequest});
  async function portalNotice(eventKey,request,eventType,title,body){
    const customer=await store.rows(`customer?id=eq.${encodeURIComponent(request.customerId)}&select=userId&limit=1`);
    if(!customer[0]?.userId)return;
    await store.call('/rest/v1/portal_notifications?on_conflict=event_key',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify({event_key:eventKey,recipient_user_id:customer[0].userId,event_type:eventType,title,body,request_id:request.id})});
  }
  const base='/api/portal/requests/:id/billing';
  const handleInvoicePdfDownload = wrap(async (req, res) => {
    const invoiceId = String(req.params.invoiceId || req.params.id || '');
    let invoices = await store.rows(`billing_invoices?id=eq.${encodeURIComponent(invoiceId)}&select=*`);
    if (!invoices[0]) {
      invoices = await store.rows(`billing_invoices?number=eq.${encodeURIComponent(invoiceId)}&select=*`);
    }
    if (!invoices[0]) return res.status(404).json({ error: 'Invoice not found.' });
    const invoice = invoices[0];
    if (req.authUser && req.authUser.role === 'CUSTOMER') {
      const isOwner = (invoice.customer_snapshot?.email && invoice.customer_snapshot.email.toLowerCase() === req.authUser.email.toLowerCase()) ||
        invoice.customer_id === req.authUser.id || invoice.actor_id === req.authUser.id;
      if (!isOwner) {
        const request = await ownRequest(req, invoice.request_id);
        if (!request) return res.status(403).json({ error: 'Access denied.' });
      }
    }
    const receipts = await store.rows(`billing_receipts?invoice_id=eq.${encodeURIComponent(invoice.id)}&select=*&order=created_at.asc`).catch(() => []);
    invoice.receipts = receipts;
    const pdf = await require('./billing-pdf').billingPdf(invoice);
    res.set('Content-Type', 'application/pdf');
    res.set('Content-Disposition', 'attachment; filename="' + invoice.number.replace(/[^A-Za-z0-9-]/g, '') + '.pdf"');
    res.send(pdf);
  });

  app.get('/api/portal/invoices/:invoiceId/pdf', handleInvoicePdfDownload);
  app.get('/api/invoices/:invoiceId/pdf', handleInvoicePdfDownload);

  app.get(base+'/:invoiceId/pdf',wrap(async(req,res)=>{
    const request=await ownRequest(req,req.params.id);
    if(!request)return res.status(404).json({error:'Application not found.'});
    const invoices=await store.rows(`billing_invoices?id=eq.${encodeURIComponent(req.params.invoiceId)}&request_id=eq.${request.id}&select=*`);
    if(!invoices[0])return res.status(404).json({error:'Invoice not found.'});
    const receipts=await store.rows(`billing_receipts?invoice_id=eq.${encodeURIComponent(invoices[0].id)}&select=*&order=created_at.asc`).catch(() => []);
    invoices[0].receipts = receipts;
    const pdf=await require('./billing-pdf').billingPdf(invoices[0]);
    res.set('Content-Type','application/pdf');res.set('Content-Disposition','attachment; filename="'+invoices[0].number.replace(/[^A-Za-z0-9-]/g,'')+'.pdf"');res.send(pdf);
  }));
  app.get(base+'/:invoiceId/receipts/:receiptId/pdf',wrap(async(req,res)=>{
    const request=await ownRequest(req,req.params.id);
    if(!request)return res.status(404).json({error:'Application not found.'});
    const invoices=await store.rows(`billing_invoices?id=eq.${encodeURIComponent(req.params.invoiceId)}&request_id=eq.${request.id}&select=*`);
    if(!invoices[0])return res.status(404).json({error:'Invoice not found.'});
    const receipts=await store.rows(`billing_receipts?id=eq.${encodeURIComponent(req.params.receiptId)}&invoice_id=eq.${invoices[0].id}&select=*`);
    if(!receipts[0])return res.status(404).json({error:'Receipt not found.'});
    const pdf=await require('./billing-pdf').billingPdf(invoices[0],receipts[0]);
    res.set('Content-Type','application/pdf');res.set('Content-Disposition','attachment; filename="'+receipts[0].number.replace(/[^A-Za-z0-9-]/g,'')+'.pdf"');res.send(pdf);
  }));
  app.get(base,wrap(async(req,res)=>{
    const request=await ownRequest(req,req.params.id);
    if(!request)return res.status(404).json({error:'Application not found.'});
    const invoices=await store.rows(`billing_invoices?request_id=eq.${request.id}&select=*&order=created_at.desc`);
    const receipts=[];
    for(const invoice of invoices)receipts.push(...await store.rows(`billing_receipts?invoice_id=eq.${invoice.id}&select=*&order=created_at`));
    const vpa=process.env.UPI_PAYEE_VPA || '9155790632-5@ybl', payee=process.env.UPI_PAYEE_NAME || 'VFinFit Financial Services';
    res.json({cashfree_enabled:process.env.CASHFREE_ENABLED==='true',invoices:await Promise.all(invoices.map(async invoice=>{
      const balance=invoice.total_minor-receipts.filter(r=>r.invoice_id===invoice.id).reduce((sum,r)=>sum+Number(r.amount_minor),0);
      const params=new URLSearchParams({pa:vpa||'',pn:payee||'VFinFit',am:(balance/100).toFixed(2),cu:'INR',tn:invoice.number,tr:invoice.id});
      const uri=vpa&&payee&&balance>0?'upi://pay?'+params.toString():null;
      return {...invoice,balance_minor:balance,payment_uri:uri,payment_qr:uri?await require('qrcode').toDataURL(uri,{width:240,margin:2}):null};
    })),receipts});
  }));
  app.post(base,wrap(async(req,res)=>{
    if(req.authUser.role!=='ADMIN')return res.status(403).json({error:'Administrator access is required to issue invoices.'});
    const request=await ownRequest(req,req.params.id);
    if(!request)return res.status(404).json({error:'Application not found.'});
    const values={...req.body};
    if(values.couponCode){
      const code=String(values.couponCode).trim().toUpperCase();
      if(!/^[A-Z0-9_-]{2,30}$/.test(code))return res.status(400).json({error:'Invalid coupon code.'});
      const offers=await store.rows(`billing_offers?code=eq.${encodeURIComponent(code)}&active=eq.true&select=*`);
      if(!offers[0]||(offers[0].expires_at&&new Date(offers[0].expires_at)<=new Date()))return res.status(400).json({error:'Coupon is unavailable or expired.'});
      if(Number(values.discount||0)!==0)return res.status(400).json({error:'Use either a coupon or a manual discount.'});
      values.discount=(offers[0].discount_minor/100).toFixed(2);values.couponCode=code;
    }
    let totals;try{totals=invoiceTotals(values);totals.coupon_code=values.couponCode||null;}catch(e){return res.status(400).json({error:e.message});}
    if(!/^[a-f0-9-]{36}$/i.test(req.body?.id||''))return res.status(400).json({error:'Invoice identifier is required.'});
    const result=await store.call('/rest/v1/rpc/portal_issue_invoice',{method:'POST',body:JSON.stringify({invoice_id:req.body.id,request_id:request.id,actor_id:req.authUser.id,details:totals})});
    await portalNotice('INVOICE_ISSUED:'+result.id,request,'INVOICE_ISSUED','Invoice issued',`Invoice ${result.number} is ready in your portal.`);
    res.status(201).json(result);
  }));
  app.post(base+'/:invoiceId/reconcile',wrap(async(req,res)=>{
    if(req.authUser.role!=='ADMIN')return res.status(403).json({error:'Only an administrator can reconcile payments.'});
    const request=await ownRequest(req,req.params.id);
    if(!request)return res.status(404).json({error:'Application not found.'});
    let amount;try{amount=minor(req.body?.amount);}catch(e){return res.status(400).json({error:e.message});}
    if(!amount||typeof req.body.reference!=='string'||req.body.reference.trim().length<4||req.body.reference.length>150||!['UPI','BANK_TRANSFER','CASH'].includes(req.body.method))return res.status(400).json({error:'Provide the confirmed amount, method and bank or cash reconciliation reference.'});
    const result=await store.call('/rest/v1/rpc/portal_reconcile_invoice',{method:'POST',body:JSON.stringify({invoice_id:req.params.invoiceId,request_id:request.id,actor_id:req.authUser.id,amount_minor:amount,payment_method:req.body.method,payment_reference:req.body.reference.trim()})});
    await portalNotice('RECEIPT_ISSUED:'+result.id,request,'RECEIPT_ISSUED','Payment receipt issued',`Receipt ${result.number} is ready in your portal.`);
    res.json(result);
  }));
  app.post(base+'/:invoiceId/notify',wrap(async(req,res)=>{
    if(!['ADMIN','AGENT','EMPLOYEE'].includes(req.authUser.role))return res.status(403).json({error:'Staff access required.'});
    const request=await ownRequest(req,req.params.id);
    if(!request)return res.status(404).json({error:'Application not found.'});
    const rows=await store.rows(`billing_invoices?id=eq.${encodeURIComponent(req.params.invoiceId)}&request_id=eq.${request.id}&select=*`);
    if(!rows[0])return res.status(404).json({error:'Invoice not found.'});
    const invoice=rows[0];
    let event='INVOICE_ISSUED',payload={invoice_number:invoice.number,amount:(invoice.total_minor/100).toFixed(2),currency:'INR'};
    let receipt;
    if(req.body?.kind==='receipt'){
      const receipts=await store.rows(`billing_receipts?invoice_id=eq.${invoice.id}&select=*&order=created_at.desc`);
      if(!receipts.length)return res.status(409).json({error:'No confirmed payment receipt exists for this invoice.'});
      receipt=receipts[0];event='RECEIPT_ISSUED';payload={...payload,receipt_number:receipt.number,receipt_id:receipt.id,amount:(receipt.amount_minor/100).toFixed(2)};
    }
    payload.invoice_id=invoice.id;
    if(req.body?.channel==='whatsapp'){
      const phone=String(invoice.customer_snapshot.phone||'').replace(/\D/g,'');
      if(!/^(91)?[6-9]\d{9}$/.test(phone))return res.status(400).json({error:'A valid customer mobile number is required.'});
      const template=receipt?process.env.WHATSAPP_RECEIPT_TEMPLATE_NAME:process.env.WHATSAPP_INVOICE_TEMPLATE_NAME;
      if(!template)return res.status(503).json({error:`WhatsApp ${receipt?'receipt':'invoice'} template is not configured.`});
      await store.call('/rest/v1/portal_delivery_outbox',{method:'POST',body:JSON.stringify({event_key:(receipt?'RECEIPT:'+receipt.id:'INVOICE:'+invoice.id)+':'+randomUUID(),channel:'whatsapp',payload:{kind:receipt?'receipt':'invoice',invoice_id:invoice.id,receipt_id:receipt?.id||null,to:phone.length===10?'91'+phone:phone}})});
    }else await store.call('/rest/v1/portal_email_outbox',{method:'POST',body:JSON.stringify({event_key:event+':REMINDER:'+invoice.id+':'+randomUUID(),event_type:event,recipient:invoice.customer_snapshot.email,payload})});
    res.json({success:true,status:'queued'});
  }));
}
module.exports={installBilling,invoiceTotals,minor};
