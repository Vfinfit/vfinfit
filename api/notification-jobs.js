require('../ai-agent/server/server/runtime-config').loadRuntimeConfig();
const {createStore}=require('../ai-agent/server/server/store');
const {sendEmail}=require('../ai-agent/server/server/email');
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function dispatch({store=createStore(),send=sendEmail}={}){
 const jobs=await store.call('/rest/v1/rpc/portal_claim_emails',{method:'POST',body:'{}'});
 const results=[];
 for(const job of jobs){
  const p=job.payload||{};
  const subject={ACCOUNT_VERIFIED:'Your vFINFIT account is verified',REQUEST_RECEIVED:'We received your service request',REQUEST_STATUS:'An update on your service request',PAYMENT_REQUESTED:'Your payment details are ready',PAYMENT_RECEIVED:'Your payment has been received',PAYMENT_REFUNDED:'Your refund record has been updated'}[job.event_type]||'Your vFINFIT account update';
  const details=Object.entries(p).map(([k,v])=>`<p><strong>${esc(k.replaceAll('_',' '))}:</strong> ${esc(v)}</p>`).join('');
  const html=`<div style="font-family:Arial,sans-serif;max-width:600px;padding:24px"><h1 style="color:#1D24AB">${esc(subject)}</h1>${details}<p>Sign in to your client portal for details.</p><a href="${esc(process.env.PUBLIC_SITE_URL||'https://www.vfinfit.com')}/dashboard.html">Open client portal</a></div>`;
  let result;
  try{result=await send(job.recipient,subject,html,undefined,job.id);}catch{result={ok:false,error:'Provider connection failed.'};}
  const status=result.ok?'accepted':job.attempts>=5?'failed':'pending';
  await store.call(`/rest/v1/portal_email_outbox?id=eq.${job.id}&status=eq.sending&attempts=eq.${job.attempts}`,{method:'PATCH',body:JSON.stringify({status,provider_message_id:result.id||null,last_error:result.ok?null:result.error,accepted_at:result.ok?new Date().toISOString():null,available_at:new Date(Date.now()+Math.min(3600000,60000*2**job.attempts)).toISOString()})});
  results.push({id:job.id,status});
 }
 return results;
}
async function handler(req,res){
 if(!process.env.CRON_SECRET||req.headers.authorization!==`Bearer ${process.env.CRON_SECRET}`)return res.status(401).json({error:'Unauthorized'});
 if(process.env.NOTIFICATIONS_DRY_RUN==='true')return res.status(503).json({error:'Notification dispatch disabled for testing.'});
 try{
  const emailConfigured=Boolean(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM);
  const results=emailConfigured?await dispatch():[];
  const deliveries=await require('../ai-agent/server/server/delivery-worker').dispatchDeliveries();
  return res.json({results,deliveries,...(!emailConfigured?{emailWarning:'Email provider is not configured; queued emails remain pending.'}:{})});
 }catch{return res.status(503).json({error:'Notification queue could not be processed.'});}
}
module.exports=handler;module.exports.dispatch=dispatch;
