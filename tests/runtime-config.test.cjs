const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loadRuntimeConfig}=require('../ai-agent/server/server/runtime-config');
test('hosted runtime maps supplied business settings without loading local secrets',()=>{
 const env={VERCEL:'1',PRODUCTION_URL:'https://example.test',BUSINESS_UPI_ID:'company@bank',BUSINESS_UPI_PAYEE_NAME:'Company'};
 loadRuntimeConfig({env});
 assert.equal(env.PUBLIC_SITE_URL,'https://example.test');assert.equal(env.UPI_PAYEE_VPA,'company@bank');assert.equal(env.UPI_PAYEE_NAME,'Company');assert.equal(env.RESEND_API_KEY,undefined);
});
test('explicit canonical settings take precedence over aliases',()=>{
 const env={NODE_ENV:'production',PUBLIC_SITE_URL:'https://canonical.test',PRODUCTION_URL:'https://alias.test'};
 loadRuntimeConfig({env});assert.equal(env.PUBLIC_SITE_URL,'https://canonical.test');
});
