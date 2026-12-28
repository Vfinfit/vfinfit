const { test } = require('node:test');
const assert = require('node:assert/strict');
const { serviceHealth } = require('../ai-agent/server/server/service-health');
const { installWebAuth } = require('../ai-agent/server/server/web-auth');
const env = {
  SUPABASE_URL: 'https://' + 'a'.repeat(20) + '.supabase.co/',
  SUPABASE_ANON_KEY: 'public-fixture', SUPABASE_SECRET_KEY: 'server-fixture'
};

test('readiness checks the configured project and the portal without returning keys or data', async () => {
  let time = 0;
  const calls = [];
  const check = serviceHealth(env, async (url, options) => {
    calls.push([url,options.method,options.headers.apikey,options.redirect]);
    if (time) throw new Error('offline');
    if (options.method === 'HEAD') return new Response(null, {headers:{'content-range':'*/*'}});
    return Response.json({ external: { email: true } });
  }, () => time);
  const first = await Promise.all([check(),check()]);
  assert.deepEqual(first[0], {auth:true, portal:true, project:'a'.repeat(20)});
  assert.deepEqual(calls, [
    [env.SUPABASE_URL+'auth/v1/settings','GET','public-fixture','error'],
    [env.SUPABASE_URL+'rest/v1/user?select=id&limit=0','HEAD','server-fixture','error']
  ]);
  time=31000;
  assert.deepEqual(await check(), {auth:false,portal:false,project:'a'.repeat(20)});
});

test('never send server credentials to an unrecognized host or accept an HTML fallback', async () => {
  let calls = 0;
  const unexpected = async () => {calls++;return new Response('HTML');};
  const bad = await serviceHealth({...env,SUPABASE_URL:env.SUPABASE_URL+'other'},unexpected)();
  assert.equal(calls,0);
  assert.equal(bad.project,null);
  const html = await serviceHealth(env,unexpected)();
  assert.equal(html.auth || html.portal,false);
});

test('provider outages do not become bad passwords, false OTP confirmations or cleared cookies', async () => {
  const handlers = {};
  const register = (path,handler) => { handlers[path] = handler; };
  let error = {status:0,name:'AuthRetryableFetchError',message:'network detail'};
  const action = async () => ({error});
  installWebAuth({post:register,get:register}, {env, identityService:{},clientFactory:()=>({auth:{
    signInWithPassword:action,signInWithOtp:action,verifyOtp:action,refreshSession:action
  }})});
  async function call(path) {
    const req = {body:{email:'test@example.test',password:'unused',token:'123456'},headers:{},
      get: key => ({origin:'http://localhost:3000',cookie:'vfinfit_refresh=fixture'})[key]};
    const res = {statusCode:200,cleared:false,set(){},status(n){this.statusCode=n;return this;},
      json(body){this.body=body;},clearCookie(){this.cleared=true;}};
    await handlers['/api/auth/'+path](req,res);
    return res;
  }
  for (const path of ['login','otp','verify-otp','refresh']) {
    const res = await call(path);
    assert.equal(res.statusCode,503,path);
    assert.equal(res.cleared,false);
    assert.doesNotMatch(res.body.error,/network detail/);
  }
  error={status:400};
  assert.equal((await call('login')).statusCode,401);
  assert.equal((await call('refresh')).cleared,true);
  error={status:429};
  assert.equal((await call('login')).statusCode,429);
});
