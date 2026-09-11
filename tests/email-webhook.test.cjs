const test=require('node:test'),assert=require('node:assert/strict');
const {verifyWebhook,emailWebhook}=require('../ai-agent/server/server/email-webhook');
// Published independent Svix test vector; this is not an application credential.
const secret='whsec_plJ3nmyCDGBKInavdOK15jsl';
const payload='{"event_type":"ping","data":{"success":true}}';
const headers={'svix-id':'msg_loFOjxBNrRLzqYUf','svix-timestamp':'1731705121','svix-signature':'v1,rAvfW3dJ/X/qxhsaXPOyyCGmRKsaKWcsNccKXlIktD0='};
test('webhook verifies published Svix signature vector',()=>{assert.equal(verifyWebhook(payload,headers,secret,1731705121000).data.success,true);});
test('modified webhook payload is rejected',()=>{assert.throws(()=>verifyWebhook(payload+' ',headers,secret,1731705121000));});
test('expired and future webhook timestamps are rejected',()=>{assert.throws(()=>verifyWebhook(payload,headers,secret,1731705521000));assert.throws(()=>verifyWebhook(payload,headers,secret,1731704721000));});
test('unverified webhook never writes to database',async()=>{let called=false;const handler=emailWebhook({env:{RESEND_WEBHOOK_SECRET:secret},store:{call:async()=>{called=true;}}});const res={status(n){this.code=n;return this;},json(){}};await handler({headers,rawBody:Buffer.from(payload)},res);assert.equal(res.code,400);assert.equal(called,false);});
