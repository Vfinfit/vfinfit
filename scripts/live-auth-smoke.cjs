// Disposable identity only. Never reads or changes an existing account password.
const {randomBytes,randomUUID}=require('node:crypto');
const {createClient}=require('@supabase/supabase-js');
require('../ai-agent/server/server/runtime-config').loadRuntimeConfig();
const assert=require('node:assert/strict');
async function main(){
 if(!process.argv.includes('--run'))throw new Error('Use --run for the authorized live test.');
 const env=process.env,origin=new URL(env.PUBLIC_SITE_URL).origin;
 const address=env.TEST_DELIVERY_EMAIL.replace('@','+vfinfit-test-'+Date.now()+'@');
 const password=randomBytes(24).toString('base64url')+'aA1!';
 const auth=createClient(env.SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 const store=require('../ai-agent/server/server/store').createStore();let id,cookies='';
 async function call(route,body){
  const response=await fetch(origin+'/api/'+route,{method:body?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json',...(cookies?{Cookie:cookies}:{})},body:body?JSON.stringify(body):undefined,redirect:'manual'});
  const set=response.headers.getSetCookie();if(set.length)cookies=set.map(v=>v.split(';')[0]).join('; ');
  return {status:response.status,data:await response.json(),set};
 }
 try{
  const result=await auth.auth.admin.createUser({email:address,password,email_confirm:true,user_metadata:{name:'VFinFit disposable smoke test'}});
  if(result.error)throw result.error;id=result.data.user.id;
  await store.insert('user',{id,name:'VFinFit disposable smoke test',email:address,role:'CUSTOMER',status:'ACTIVE',emailVerified:true,phoneNumberVerified:false});
  await store.insert('customer',{id:randomUUID(),userId:id,name:'VFinFit disposable smoke test',email:address,referralSource:'SELF'});
  for(const [role,target] of [['CUSTOMER','/client'],['AGENT','/kiosk'],['EMPLOYEE','/employee'],['ADMIN','/admin']]){
   await store.patch('user?id=eq.'+id,{role});cookies='';
   const login=await call('auth/login',{email:address,password});assert.equal(login.status,200,role+' login failed');assert.equal(login.data.targetWorkspace,target);assert.equal(login.data.access_token,undefined);assert(login.set.some(c=>c.includes('HttpOnly')&&c.includes('Secure')));
   const me=await call('auth/me');assert.equal(me.status,200);assert.equal(me.data.user.role,role);
   const portal=await call('portal/data');assert.equal(portal.status,role==='ADMIN'?403:200,role+' portal gate');
   console.log(role+': login, cookie session and workspace gate passed');
   await call('auth/logout',{});
  }
  cookies='';const loggedOut=await call('auth/me');assert.equal(loggedOut.status,401);console.log('Logout: anonymous access denied');
 }finally{
  if(id){
   // Retain identifiable test history, but make the account unusable.
   await store.patch('user?id=eq.'+id,{status:'ARCHIVED',role:'CUSTOMER'});
   await auth.auth.admin.updateUserById(id,{ban_duration:'876000h'});
   console.log('Disposable test identity archived and disabled.');
  }
 }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
