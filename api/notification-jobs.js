require('../ai-agent/server/server/runtime-config').loadRuntimeConfig();
const {createStore}=require('../ai-agent/server/server/store');
const {sendEmail}=require('../ai-agent/server/server/email');
const {sendWaAkg}=require('../ai-agent/server/server/wa-akg');
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy={
 ACCOUNT_VERIFIED:['Your vFINFIT account is ready','Your email is verified and your client portal is ready to use.'],
 REQUEST_RECEIVED:['We received your service request','Your application is now under CA review. We will notify you when the review decision is made.'],
 APPROVED:['Your service application was approved','Your application was approved. An invoice is ready in your portal; pay it to start processing.'],
 REJECTED:['Your service application needs attention','Your application was rejected. Sign in to review the reason and upload corrected information.'],
 DOCUMENTS_REQUIRED:['Documents are required for your application','Please sign in to upload or replace the requested documents.'],
 PROCESSING:['Your service is now processing','Payment is confirmed and our compliance team has started work on your application.'],
 COMPLETED:['Your service is complete','Your final document is available in the Delivery Vault.'],
 DELIVERED:['Your documents are ready','Your completed documents are available in the Delivery Vault.'],
 CANCELLED:['Your service application was cancelled','This application has been cancelled. Contact support if you need help.']
};
async function hydrate(store,p,eventType){
 const payload={...p};
 if(eventType==='INVOICE_ISSUED'&&payload.invoice_number){
  const rows=await store.rows(`billing_invoices?number=eq.${encodeURIComponent(payload.invoice_number)}&select=id,request_id,customer_snapshot`);
  if(rows[0]){payload.invoice_id=rows[0].id;payload.request_id=rows[0].request_id;payload.phone=payload.phone||rows[0].customer_snapshot?.phone;payload.customer_name=payload.customer_name||rows[0].customer_snapshot?.name;}
 }
 if(payload.request_id){
  const rows=await store.rows(`service_request?id=eq.${encodeURIComponent(payload.request_id)}&select=id,status,status_reason,customer:customerId(name,email,phone),service:serviceId(name)`);
  const row=rows[0];
  if(row){payload.status=payload.status||row.status;payload.status_reason=payload.status_reason||row.status_reason;payload.service_name=payload.service_name||row.service?.name;payload.customer_name=payload.customer_name||row.customer?.name;payload.phone=payload.phone||row.customer?.phone;}
 }
 return payload;
}
async function dispatch({store=createStore(),send=sendEmail}={}){
 const claimed=await store.call('/rest/v1/rpc/portal_claim_emails',{method:'POST',body:'{}'});
 const jobs=Array.isArray(claimed)?claimed:[];
 const results=[];
 for(const job of jobs){
  let p=await hydrate(store,job.payload||{},job.event_type).catch(()=>({...job.payload||{}}));
  const status=String(p.status||'').toUpperCase();
  const statusCopy=copy[status]||['Your vFINFIT service update','Sign in to your client portal for the latest details.'];
  const subject=job.event_type==='INVOICE_ISSUED'?'Your VFinFit invoice':job.event_type==='RECEIPT_ISSUED'?'Your VFinFit payment receipt':job.event_type==='REQUEST_STATUS'?statusCopy[0]:job.event_type==='PAYMENT_RECEIVED'?'Your VFinFit payment was received':job.event_type==='PAYMENT_REFUNDED'?'Your VFinFit refund was recorded':job.event_type==='PAYMENT_REQUESTED'?'Payment is required for your VFinFit service':job.event_type==='REQUEST_RECEIVED'?copy.REQUEST_RECEIVED[0]:job.event_type==='ACCOUNT_VERIFIED'?copy.ACCOUNT_VERIFIED[0]:'Your VFinFit account update';
  const action=job.event_type==='INVOICE_ISSUED'?'Pay this invoice in your portal to start processing.':job.event_type==='RECEIPT_ISSUED'?'Your payment receipt is attached.':job.event_type==='REQUEST_STATUS'?statusCopy[1]:'Sign in to your client portal for the latest details.';
  let link=(process.env.PUBLIC_SITE_URL||'https://www.vfinfit.com').replace(/\/$/,'')+'/client';
  if(job.event_type==='INVOICE_ISSUED'&&p.invoice_id&&p.request_id)link+=`?tab=customer-invoices&requestId=${encodeURIComponent(p.request_id)}&invoiceId=${encodeURIComponent(p.invoice_id)}`;
  const name=p.customer_name||p.name||'there';
  const details=[p.service_name&&['Service',p.service_name],p.request_id&&['Application reference',String(p.request_id).slice(0,8).toUpperCase()],p.status_reason&&['Review note',p.status_reason],p.amount!=null&&['Amount',`INR ${p.amount}`],p.invoice_number&&['Invoice',p.invoice_number],p.receipt_number&&['Receipt',p.receipt_number]].filter(Boolean).map(([label,value])=>`<tr><td style="padding:8px;color:#64748b">${esc(label)}</td><td style="padding:8px;font-weight:600;color:#0f172a">${esc(value)}</td></tr>`).join('');
  const html=`<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;background:#f8fafc;padding:24px"><div style="background:#071747;color:#fff;padding:22px;border-radius:10px 10px 0 0"><img src="https://www.vfinfit.com/vfinfit-logo-white.png" alt="vFINFIT" style="height:32px;max-width:150px"><h1 style="font-size:22px;margin:16px 0 4px">${esc(subject)}</h1></div><div style="background:#fff;padding:24px;border:1px solid #e2e8f0;border-top:0"><p>Hi <strong>${esc(name)}</strong>,</p><p>${esc(action)}</p>${details?`<table style="width:100%;border-collapse:collapse;background:#f8fafc;margin:18px 0">${details}</table>`:''}<p><a href="${esc(link)}" style="display:inline-block;background:#1D24AB;color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none">${job.event_type==='INVOICE_ISSUED'?'View invoice and pay':'Open client portal'}</a></p><p style="font-size:12px;color:#64748b">vFINFIT Financial Services Pvt. Ltd. · Finance Fit. Business Hit.</p></div></div>`;
  let result={ok:false,error:'Email delivery failed.'}; let whatsappResult={ok:false,skipped:true}; let attachments;
  try{
   if(['INVOICE_ISSUED','RECEIPT_ISSUED'].includes(job.event_type)){
    const invoices=await store.rows(`billing_invoices?number=eq.${encodeURIComponent(p.invoice_number)}&select=*`); if(!invoices[0])throw new Error('Invoice unavailable.');
    const receipt=job.event_type==='RECEIPT_ISSUED'?(await store.rows(`billing_receipts?number=eq.${encodeURIComponent(p.receipt_number)}&invoice_id=eq.${invoices[0].id}&select=*`))[0]:undefined; if(job.event_type==='RECEIPT_ISSUED'&&!receipt)throw new Error('Receipt unavailable.');
    const pdf=await require('../ai-agent/server/server/billing-pdf').billingPdf(invoices[0],receipt); attachments=[{filename:(receipt?.number||invoices[0].number)+'.pdf',content:pdf.toString('base64')}];
   }
   const whatsappText=`${subject}\n\n${action}${p.service_name?`\nService: ${p.service_name}`:''}${p.request_id?`\nApplication: ${String(p.request_id).slice(0,8).toUpperCase()}`:''}`;
   const [emailResult,waResult]=await Promise.allSettled([send(job.recipient,subject,html,attachments,job.id),sendWaAkg({phone:p.phone,text:whatsappText})]);
   result=emailResult.status==='fulfilled'?emailResult.value:{ok:false,error:'Email provider request failed.'}; whatsappResult=waResult.status==='fulfilled'?waResult.value:{ok:false,error:'WhatsApp provider request failed.'};
  }catch(error){result={ok:false,error:error.message||'Notification preparation failed.'};}
  const deliveryStatus=result.ok?'accepted':job.attempts>=5?'failed':'pending';
  await store.call(`/rest/v1/portal_email_outbox?id=eq.${job.id}&status=eq.sending&attempts=eq.${job.attempts}`,{method:'PATCH',body:JSON.stringify({status:deliveryStatus,provider_message_id:result.id||null,last_error:result.ok?null:result.error,accepted_at:result.ok?new Date().toISOString():null,available_at:new Date(Date.now()+Math.min(3600000,60000*2**job.attempts)).toISOString()})});
  results.push({id:job.id,status:deliveryStatus,whatsapp:whatsappResult.ok?'accepted':whatsappResult.skipped?'skipped':'failed'});
 }
 return results;
}
async function handler(req,res){
  if ((process.env.RECOVERY_LOGIN_ONLY === 'true' || (process.env.VERCEL_ENV === 'production' && process.env.RECOVERY_LOGIN_ONLY !== 'false') || (process.env.VERCEL_ENV === 'preview' && (process.env.RECOVERY_PREVIEW_READ_ONLY === 'true' || (process.env.VERCEL_GIT_COMMIT_REF === 'recovery-supabase-preview' && process.env.RECOVERY_PREVIEW_READ_ONLY !== 'false'))))) return res.status(503).json({error:'Recovery mode: external service dispatch disabled.'});
 if(!process.env.CRON_SECRET||req.headers.authorization!==`Bearer ${process.env.CRON_SECRET}`)return res.status(401).json({error:'Unauthorized'});
 if(process.env.NOTIFICATIONS_DRY_RUN==='true')return res.status(503).json({error:'Notification dispatch disabled for testing.'});
  try{
  const store=createStore();
  const reviewAdvancements=await store.call('/rest/v1/rpc/portal_advance_due_reviews',{method:'POST',body:'{}'}).catch(()=>0);
  const emailConfigured=Boolean(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM);
  const results=emailConfigured?await dispatch({store}):[];
  const deliveries=await require('../ai-agent/server/server/delivery-worker').dispatchDeliveries();
  await store.cleanupExpiredSessions();
  return res.json({results,deliveries,reviewAdvancements,...(!emailConfigured?{emailWarning:'Email provider is not configured; queued emails remain pending.'}:{})});
 }catch{return res.status(503).json({error:'Notification queue could not be processed.'});}
}
module.exports=handler;module.exports.dispatch=dispatch;
