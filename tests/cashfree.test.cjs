const test=require('node:test'),assert=require('node:assert/strict');
const {signature,validSignature,config,provider}=require('../ai-agent/server/server/cashfree');

test('Cashfree webhook signature covers exact timestamp plus raw body',()=>{
 const body='{"data":{"order":{"order_id":"VFIN_1"}}}',timestamp='1726056133444',secret='test-secret';
 const signed=signature(body,timestamp,secret);
 assert.equal(validSignature(body,timestamp,signed,secret),true);
 assert.equal(validSignature(body+' ',timestamp,signed,secret),false);
 assert.equal(validSignature(body,timestamp+'1',signed,secret),false);
});
test('Cashfree stays disabled without an explicit flag and selects known endpoints',()=>{
 assert.equal(config({}).enabled,false);
 assert.equal(config({CASHFREE_ENABLED:'true',CASHFREE_ENV:'production'}).base,'https://api.cashfree.com/pg');
 assert.equal(config({CASHFREE_ENABLED:'true',CASHFREE_ENV:'invalid'}).mode,'sandbox');
});
test('Cashfree provider sends credentials only from server environment',async()=>{
 let captured;
 const result=await provider('/orders',{method:'POST',body:'{}'},{CASHFREE_ENABLED:'true',CASHFREE_ENV:'sandbox',CASHFREE_APP_ID:'app',CASHFREE_SECRET_KEY:'secret'},async(url,options)=>{captured={url,options};return {ok:true,json:async()=>({payment_session_id:'session'})};});
 assert.equal(result.payment_session_id,'session');assert.equal(captured.url,'https://sandbox.cashfree.com/pg/orders');
 assert.equal(captured.options.headers['x-client-id'],'app');assert.equal(captured.options.headers['x-client-secret'],'secret');
});
