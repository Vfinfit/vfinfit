const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(fetchImpl){const storage=new Map([['finfit_auth_session','{"authenticated":true,"role":"ADMIN"}']]);let signedOut=false,oauthOptions=null;const client={auth:{getSession:async()=>({data:{session:{access_token:'valid-token'}}}),signInWithPassword:async()=>({data:{session:{access_token:'valid-token'}}}),signInWithOAuth:async options=>{oauthOptions=options;return {data:{},error:null};},signOut:async()=>{signedOut=true;return {};}}};const context={localStorage:{removeItem:k=>storage.delete(k),setItem:(k,v)=>storage.set(k,v)},fetch:fetchImpl,AbortSignal,location:{origin:'https://example.test'}};vm.createContext(context);vm.runInContext(fs.readFileSync('js/auth-core.js','utf8'),context);return {api:context.createFinFitAuth(()=>client),storage,signedOut:()=>signedOut,oauthOptions:()=>oauthOptions};}
test('client never trusts cached admin role if backend fails',async()=>{const t=setup(async()=>{throw new Error('offline');});const r=await t.api.signIn({email:'client@example.test',password:'password'});assert.equal(r.success,false);assert.equal(t.storage.has('finfit_auth_session'),false);});
test('backend role selects destination regardless of login tab hint',async()=>{const t=setup(async()=>new Response(JSON.stringify({user:{id:'u1',role:'ADMIN'},customer:null})));const r=await t.api.signIn({email:'admin@example.test',password:'password',roleHint:'CUSTOMER'});assert.equal(r.success,true);assert.equal(r.targetWorkspace,'/admin');assert.ok(![...t.storage.values()].some(v=>v.includes('valid-token')));});
test('verified customer is cached only after backend mapping matches',async()=>{const t=setup(async()=>new Response(JSON.stringify({user:{id:'u1',role:'CUSTOMER'},customer:{id:'c1',userId:'u1'}})));const r=await t.api.signIn({email:'client@example.test',password:'password'});assert.equal(r.success,true);assert.equal(r.user.customer_id,'c1');});
test('administrator MFA requirement is preserved from backend identity',async()=>{const t=setup(async()=>new Response(JSON.stringify({mfaRequired:true,user:{id:'u1',role:'ADMIN'},customer:null})));const r=await t.api.getVerifiedIdentity();assert.equal(r.success,true);assert.equal(r.mfaRequired,true);});
test('administrator MFA setup and verification use protected cookie endpoints',async()=>{
  const calls=[];
  const t=setup(async(url,options={})=>{
    calls.push({url,options});
    if(url.endsWith('/api/auth/mfa/setup'))return new Response(JSON.stringify({factorId:'factor-1',secret:'ABC123',qrCode:'data:image/svg+xml,test'}));
    return new Response(JSON.stringify({success:true,mfaRequired:false,user:{id:'u1',role:'ADMIN'},customer:null}));
  });
  const enrollment=await t.api.setupAdminMfa();
  assert.equal(enrollment.success,true);assert.equal(enrollment.factorId,'factor-1');
  const verified=await t.api.verifyAdminMfa('factor-1',' 123456 ');
  assert.equal(verified.success,true);
  assert.equal(calls[0].url,'/api/auth/mfa/setup');
  assert.equal(calls[1].url,'/api/auth/mfa/verify');
  assert.deepEqual(JSON.parse(calls[1].options.body),{factorId:'factor-1',code:'123456'});
});
test('ownership mismatch fails despite a valid provider token',async()=>{const t=setup(async()=>new Response(JSON.stringify({user:{id:'u1',role:'CUSTOMER'},customer:{id:'c2',userId:'u2'}})));assert.equal((await t.api.getVerifiedIdentity()).success,false);});
test('Google sign-in returns to the unified client callback',async()=>{const t=setup(async()=>new Response('{}'));const r=await t.api.signInWithGoogle();assert.equal(r.success,true);assert.equal(t.oauthOptions().provider,'google');assert.equal(t.oauthOptions().options.redirectTo,'https://example.test/?auth=google');});
test('Google callback rejects non-client roles and clears the provider session',async()=>{const t=setup(async req=>new Response(JSON.stringify(req.endsWith('/api/auth/logout')?{success:true}:{user:{id:'u1',role:'EMPLOYEE'},customer:null})));const r=await t.api.validateGoogleSession();assert.equal(r.success,false);assert.equal(r.eligible,false);assert.match(r.error,/only for client/i);assert.equal(t.signedOut(),true);});
test('dashboard boot does not pre-render a cached or demo identity',()=>{const source=fs.readFileSync('js/app.js','utf8');const init=source.slice(source.indexOf('init() {'),source.indexOf('bindGlobalEvents()',source.indexOf('init() {')));assert.ok(!init.includes('preHydrateSession'));const start=source.indexOf('async checkAuthGuard()');const guard=source.slice(start,source.indexOf('renderAuthFailure(message)',start));assert.ok(!guard.includes('active_token'));assert.ok(guard.includes('getVerifiedIdentity'));});
