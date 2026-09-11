const { createHmac, timingSafeEqual } = require('node:crypto');
const { createStore } = require('./store');
function verifyWebhook(payload, headers, secret, now = Date.now()) {
  const id=headers['svix-id'], timestamp=headers['svix-timestamp'], signatures=headers['svix-signature'];
  if(!secret?.startsWith('whsec_') || typeof payload!=='string' || typeof id!=='string' || !/^\d+$/.test(timestamp||'') || typeof signatures!=='string') throw new Error('Invalid webhook');
  if(Math.abs(now/1000-Number(timestamp))>300) throw new Error('Expired webhook');
  const expected=createHmac('sha256',Buffer.from(secret.slice(6),'base64')).update(`${id}.${timestamp}.${payload}`).digest();
  const valid=signatures.split(' ').some(part=>{
    if(!part.startsWith('v1,'))return false;
    const supplied=Buffer.from(part.slice(3),'base64');
    return supplied.length===expected.length&&timingSafeEqual(supplied,expected);
  });
  if(!valid) throw new Error('Invalid webhook');
  return JSON.parse(payload);
}
function emailWebhook({store=createStore(),env=process.env}={}) {
  return async(req,res)=>{
    if(!env.RESEND_WEBHOOK_SECRET)return res.status(503).json({error:'Webhook is not configured.'});
    let event;
    try {event=verifyWebhook(req.rawBody?.toString('utf8'),req.headers,env.RESEND_WEBHOOK_SECRET);} catch {return res.status(400).json({error:'Invalid webhook.'});}
    const status={'email.delivered':'delivered','email.bounced':'bounced','email.complained':'complained','email.failed':'failed'}[event.type];
    if(!status)return res.json({received:true});
    if(typeof event.data?.email_id!=='string'||event.data.email_id.length>100)return res.status(400).json({error:'Invalid email event.'});
    try {
      await store.call('/rest/v1/rpc/portal_email_event',{method:'POST',body:JSON.stringify({event_id:req.headers['svix-id'],message_id:event.data.email_id,event_status:status})});
      return res.json({received:true});
    } catch {return res.status(503).json({error:'Delivery event could not be recorded. Retry later.'});}
  };
}
module.exports={verifyWebhook,emailWebhook};
