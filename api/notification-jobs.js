require('../ai-agent/server/server/runtime-config').loadRuntimeConfig();
const {createStore}=require('../ai-agent/server/server/store');
const {sendEmail}=require('../ai-agent/server/server/email');
const {sendWaAkg}=require('../ai-agent/server/server/wa-akg');
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function dispatch({store=createStore(),send=sendEmail}={}){
 const jobs=await store.call('/rest/v1/rpc/portal_claim_emails',{method:'POST',body:'{}'});
 const results=[];
 for(const job of jobs){
  const p=job.payload||{};
  if(job.event_type==='INVOICE_ISSUED'&&p.invoice_number){
   const rows=await store.rows(`billing_invoices?number=eq.${encodeURIComponent(p.invoice_number)}&select=id,request_id`);
   if(rows[0]){p.invoice_id=rows[0].id;p.request_id=rows[0].request_id;}
  }
    const requestStatus=String(p.status||'').toUpperCase();
  const statusSubject={APPROVED:'Your service application was approved',REJECTED:'Your service application was rejected',PAYMENT_PENDING:'Payment is required to continue your service',PROCESSING:'Your service is now processing',COMPLETED:'Your service is complete',DELIVERED:'Your documents are ready'}[requestStatus];
  const subject={INVOICE_ISSUED:'Your VFinFit invoice',RECEIPT_ISSUED:'Your VFinFit payment receipt',ACCOUNT_VERIFIED:'Your vFINFIT account is verified',REQUEST_RECEIVED:'We received your service request',REQUEST_STATUS:statusSubject||'An update on your service request',PAYMENT_REQUESTED:'Your payment details are ready',PAYMENT_RECEIVED:'Your payment has been received',PAYMENT_REFUNDED:'Your refund record has been updated'}[job.event_type]||'Your vFINFIT account update';
  const details=Object.entries(p).map(([k,v])=>`<p><strong>${esc(k.replaceAll('_',' '))}:</strong> ${esc(v)}</p>`).join('');
  let link=(process.env.PUBLIC_SITE_URL||'https://www.vfinfit.com').replace(/\/$/,'')+'/client';
  if(job.event_type==='INVOICE_ISSUED'&&p.invoice_id&&p.request_id)link+=`?tab=customer-invoices&requestId=${encodeURIComponent(p.request_id)}&invoiceId=${encodeURIComponent(p.invoice_id)}`;
  const action=job.event_type==='INVOICE_ISSUED'?'Your application is approved. Please pay this invoice to start CA review.':job.event_type==='REQUEST_STATUS'&&requestStatus==='REJECTED'?'Please sign in to review the reason and contact support if you need help.':job.event_type==='REQUEST_STATUS'&&['COMPLETED','DELIVERED'].includes(requestStatus)?'Your completed documents are available in the Delivery Vault.':'Sign in to your client portal for details.';
  const html=`<div style="font-family:Arial,sans-serif;max-width:600px;padding:24px"><h1 style="color:#1D24AB">${esc(subject)}</h1>${details}<p>${esc(action)}</p><a href="${esc(link)}">${job.event_type==='INVOICE_ISSUED'?'View invoice and pay':'Open client portal'}</a></div>`;
  let result;
  let whatsappResult={ok:false,skipped:true};
  try{
   let attachments;
   if(['INVOICE_ISSUED','RECEIPT_ISSUED'].includes(job.event_type)){
    const invoices=await store.rows(`billing_invoices?number=eq.${encodeURIComponent(p.invoice_number)}&select=*`);
    if(!invoices[0])throw new Error('Invoice unavailable.');
    const receipt=job.event_type==='RECEIPT_ISSUED'?(await store.rows(`billing_receipts?number=eq.${encodeURIComponent(p.receipt_number)}&invoice_id=eq.${invoices[0].id}&select=*`))[0]:undefined;
    if(job.event_type==='RECEIPT_ISSUED'&&!receipt)throw new Error('Receipt unavailable.');
    const pdf=await require('../ai-agent/server/server/billing-pdf').billingPdf(invoices[0],receipt);
    attachments=[{filename:(receipt?.number||invoices[0].number)+'.pdf',content:pdf.toString('base64')}];
   }
    const whatsappText = `${subject}\n\n${Object.entries(p).map(([k,v])=>`${k.replaceAll('_',' ')}: ${v}`).join('\n')}\n\n${action}`;
    let phone=p.phone;
    if(!phone&&p.invoice_id){const invoice=(await store.rows(`billing_invoices?id=eq.${encodeURIComponent(p.invoice_id)}&select=customer_snapshot`))[0];phone=invoice?.customer_snapshot?.phone;}
    if(!phone&&p.request_id){const request=(await store.rows(`service_request?id=eq.${encodeURIComponent(p.request_id)}&select=customer:customerId(phone)`))[0];phone=request?.customer?.phone;}
    [result,whatsappResult]=await Promise.all([send(job.recipient,subject,html,attachments,job.id),sendWaAkg({phone,text:whatsappText})]);
  }catch{result={ok:false,error:'Notification preparation or provider connection failed.'};}
  const status=result.ok?'accepted':job.attempts>=5?'failed':'pending';
  await store.call(`/rest/v1/portal_email_outbox?id=eq.${job.id}&status=eq.sending&attempts=eq.${job.attempts}`,{method:'PATCH',body:JSON.stringify({status,provider_message_id:result.id||null,last_error:result.ok?null:result.error,accepted_at:result.ok?new Date().toISOString():null,available_at:new Date(Date.now()+Math.min(3600000,60000*2**job.attempts)).toISOString()})});
  results.push({id:job.id,status,whatsapp:whatsappResult.ok?'accepted':whatsappResult.skipped?'skipped':'failed'});
 }
 return results;
}
async function handler(req,res){
 if(!process.env.CRON_SECRET||req.headers.authorization!==`Bearer ${process.env.CRON_SECRET}`)return res.status(401).json({error:'Unauthorized'});
 if(process.env.NOTIFICATIONS_DRY_RUN==='true')return res.status(503).json({error:'Notification dispatch disabled for testing.'});
  try{
  const store=createStore();
  const reviewAdvancements=await store.call('/rest/v1/rpc/portal_advance_due_reviews',{method:'POST',body:'{}'});
  const emailConfigured=Boolean(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM);
  const results=emailConfigured?await dispatch({store}):[];
  const deliveries=await require('../ai-agent/server/server/delivery-worker').dispatchDeliveries();
  await store.cleanupExpiredSessions();
  return res.json({results,deliveries,reviewAdvancements,...(!emailConfigured?{emailWarning:'Email provider is not configured; queued emails remain pending.'}:{})});
 }catch{return res.status(503).json({error:'Notification queue could not be processed.'});}
}
module.exports=handler;module.exports.dispatch=dispatch;
