const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { installWebAuth } = require('../ai-agent/server/server/web-auth');
const { browserOrigin, protectCookieWrites } = require('../ai-agent/server/server/session-cookies');
const { createIdentityService } = require('../ai-agent/server/server/auth');
const env = { NODE_ENV:'production', PUBLIC_SITE_URL:'https://finfit.test' };
async function harness(t, identity = { user:{id:'u1',role:'CUSTOMER'},customer:{id:'c1',userId:'u1'} }) {
  const app=express();app.use(express.json());
  const calls=[];
  const session={access_token:'private-access',refresh_token:'private-refresh',expires_in:3600};
  installWebAuth(app,{env,identityService:{identity:async()=>identity,request:async(...args)=>{calls.push(args);return {};}},clientFactory:()=>({auth:{
    signInWithPassword:async()=>({data:{session}}),
    signInWithOtp:async args=>{calls.push(args);return {};},
    refreshSession:async args=>{calls.push(args);return {data:{session}};}
  }})});
  const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const post=(path,body={},headers={})=>fetch(`http://127.0.0.1:${server.address().port}/api/auth/${path}`,{method:'POST',headers:{origin:env.PUBLIC_SITE_URL,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
  return {post,calls};
}
test('web login sets Secure HttpOnly cookies and never returns credentials',async t=>{
  const {post}=await harness(t);const response=await post('login',{email:'client@example.test',password:'password'});
  assert.equal(response.status,200);const cookie=response.headers.get('set-cookie');
  for(const flag of ['HttpOnly','Secure','SameSite=Lax']) assert.ok(cookie.includes(flag));
  const body=await response.text();assert.ok(!body.includes('private-access'));assert.ok(!body.includes('private-refresh'));
});
test('login rejects cross-origin requests before issuing a session',async t=>{
  const {post}=await harness(t);const response=await post('login',{email:'client@example.test',password:'password'},{origin:'https://attacker.test'});
  assert.equal(response.status,403);assert.equal(response.headers.get('set-cookie'),null);
});
test('Vercel deployment host is an allowed same-deployment auth origin',()=>{
 const req={get:name=>name==='origin'?'https://preview.example.vercel.app':undefined};
 assert.equal(browserOrigin(req,{NODE_ENV:'production',VERCEL:'1',VERCEL_URL:'preview.example.vercel.app'}),true);
});
test('unprovisioned identities cannot obtain web cookies',async t=>{
  const {post}=await harness(t,{error:'Unregistered',status:403});const response=await post('login',{email:'client@example.test',password:'password'});
  assert.equal(response.status,403);assert.equal(response.headers.get('set-cookie'),null);
});
test('OTP cannot create an account and has a generic response',async t=>{
  const {post,calls}=await harness(t);const response=await post('otp',{email:'person@example.test'});
  assert.equal(response.status,200);assert.equal(calls[0].options.shouldCreateUser,false);assert.equal((await response.json()).exists,undefined);
});
test('refresh uses HttpOnly refresh token and returns no tokens',async t=>{
  const {post,calls}=await harness(t);const response=await post('refresh',{}, {cookie:'vfinfit_refresh=existing-refresh'});
  assert.equal(response.status,200);assert.equal(calls[0].refresh_token,'existing-refresh');assert.ok(!(await response.text()).includes('private-refresh'));
});
test('password update requires session, changes provider password, and clears cookies',async t=>{
  const {post,calls}=await harness(t);
  const response=await post('password',{password:'NewSecurePassword#42'},{cookie:'vfinfit_access=existing-access'});
  assert.equal(response.status,200,await response.text());
  assert.ok(calls.some(([path,options,token])=>path==='/auth/v1/user'&&options.method==='PUT'&&token==='existing-access'));
  const cookie=response.headers.get('set-cookie');
  assert.match(cookie,/vfinfit_access=;/);assert.match(cookie,/Expires=Thu, 01 Jan 1970/);
});
test('password update without recovery or login session is rejected',async t=>{
  const {post}=await harness(t);assert.equal((await post('password',{password:'NewSecurePassword#42'})).status,401);
});
test('cookie mutation with no Origin is blocked',()=>{
  const req={method:'POST',get:name=>name==='cookie'?'vfinfit_access=test':undefined};
  const res={status(n){this.code=n;return this;},json(){}};let next=false;
  protectCookieWrites(req,res,()=>{next=true;});assert.equal(res.code,403);assert.equal(next,false);
});
test('admin without MFA cannot call protected APIs',async()=>{
  const bodies=[{id:'a',email:'admin@example.test',email_confirmed_at:'2026-01-01'},[{id:'a',role:'ADMIN',email:'admin@example.test',emailVerified:true,phoneNumberVerified:false}]];
  const identity=createIdentityService({env:{SUPABASE_URL:'https://example.test',SUPABASE_SERVICE_KEY:'test'},fetchImpl:async()=>new Response(JSON.stringify(bodies.shift()))});
  let next=false;const req={path:'/api/admin/users',get:name=>name==='authorization'?'Bearer verified-by-auth':undefined};
  const res={status(n){this.code=n;return this;},json(value){this.body=value;}};
  await identity.requireClientAuth(req,res,()=>{next=true;});assert.equal(next,false);assert.equal(res.body.code,'MFA_REQUIRED');
});
