const test=require('node:test'),assert=require('node:assert/strict'),express=require('express');
const {installPortal}=require('../ai-agent/server/server/portal');
const userId='11111111-1111-4111-8111-111111111111',requestId='22222222-2222-4222-8222-222222222222',otherId='33333333-3333-4333-8333-333333333333';
async function harness(t,role,rows,call=async()=>{throw new Error('Unexpected RPC');}) {
 const app=express();app.use(express.json());const calls=[];
 app.use((req,res,next)=>{req.authUser={id:userId,role};req.client=null;req.clientId=role==='CUSTOMER'?userId:null;req.kioskId=role==='AGENT'?userId:null;next();});
 const store={rows:async query=>{calls.push(query);return rows(query);},patch:async()=>{throw new Error('Unexpected mutation');},call:async(...args)=>{calls.push(args[0]);return args[0].includes('portal_advance_due_reviews')?0:call(...args);}};
 installPortal(app,{store,wrap:fn=>async(req,res)=>{try{await fn(req,res);}catch(e){res.status(500).json({error:e.message});}}});
 const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));t.after(()=>new Promise(resolve=>server.close(resolve)));
 return {calls,request:(path,method='GET',body)=>fetch(`http://127.0.0.1:${server.address().port}/api/portal${path}`,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})};
}
test('employee data query always includes their assignment',async t=>{
 const {request,calls}=await harness(t,'EMPLOYEE',()=>[]);const response=await request('/data');assert.equal(response.status,200,await response.text());
 assert.ok(calls.find(q=>q.startsWith('service_request?')).includes('assignedToUserId=eq.'+userId));
});
test('kiosk data is allowed but scoped to assigned kiosk requests',async t=>{
 const {request,calls}=await harness(t,'AGENT',q=>q.startsWith('kiosk?')?[{id:userId}]:[]);
 const response=await request('/data');assert.equal(response.status,200,await response.text());
 const query=calls.find(q=>q.startsWith('service_request?'));
 assert.ok(query.includes('submittedByKioskId=in.('+userId+')'));
});
test('employee cannot read documents for another assignee',async t=>{
 const {request}=await harness(t,'EMPLOYEE',q=>q.startsWith('service_request?')?[{id:requestId,customerId:otherId,assignedToUserId:otherId}]:[]);
 assert.equal((await request(`/requests/${requestId}/documents`)).status,404);
});
test('client cannot read another client documents',async t=>{
 const {request}=await harness(t,'CUSTOMER',q=>q.startsWith('service_request?')?[{id:requestId,customerId:otherId}]:[]);
 assert.equal((await request(`/requests/${requestId}/documents`)).status,404);
});
test('kiosk cannot create applications for unassigned customers',async t=>{
 const {request}=await harness(t,'AGENT',()=>[]);
 assert.equal((await request('/requests','POST',{serviceId:requestId,requestId,customerId:otherId})).status,404);
});
test('customer cannot assign staff or approve documents',async t=>{
 const {request}=await harness(t,'CUSTOMER',()=>[]);
 assert.equal((await request(`/requests/${requestId}/assign`,'POST',{userId:otherId})).status,403);
 assert.equal((await request(`/requests/${requestId}/documents/${otherId}`,'PATCH',{status:'APPROVED',reason:''})).status,403);
});
test('kiosk cannot deliver final company documents',async t=>{
 const {request}=await harness(t,'AGENT',()=>[]);
 assert.equal((await request(`/requests/${requestId}/deliverables`,'POST',{})).status,403);
});
test('client profile update uses authenticated user id only',async t=>{
 let payload;
 const {request}=await harness(t,'CUSTOMER',()=>[],async(path,options)=>{payload=JSON.parse(options.body);return {success:true,user:{id:userId,name:'Updated'}};});
 const response=await request('/profile','PATCH',{name:'Updated Client',phone:'+91 9876543210',userId:otherId});
 assert.equal(response.status,200,await response.text());assert.equal(payload.actor_user_id,userId);assert.equal(payload.display_name,'Updated Client');
});
test('application creation uses the atomic lifecycle RPC and submits explicitly',async t=>{
 let payload;
 const {request}=await harness(t,'CUSTOMER',()=>[],async(path,options)=>{assert.match(path,/portal_create_request/);payload=JSON.parse(options.body);return {created:true,request:{id:requestId,status:'SUBMITTED'}};});
 const response=await request('/requests','POST',{serviceId:requestId,requestId,submit:true});
 assert.equal(response.status,201,await response.text());assert.equal(payload.p_actor_id,userId);assert.equal(payload.p_customer_id,userId);assert.equal(payload.p_submit,true);
});
test('status changes require a reason and use the reason-aware RPC',async t=>{
 let payload;
 const row={id:requestId,customerId:userId,status:'DRAFT'};
 const {request}=await harness(t,'CUSTOMER',q=>q.startsWith('service_request?')?[row]:[],async(path,options)=>{payload=JSON.parse(options.body);return {request:{...row,status:'SUBMITTED'}};});
 assert.equal((await request(`/requests/${requestId}`,'PATCH',{status:'SUBMITTED'})).status,400);
 const response=await request(`/requests/${requestId}`,'PATCH',{status:'SUBMITTED',reason:'Client confirmed submission'});
 assert.equal(response.status,200,await response.text());assert.equal(payload.p_reason,'Client confirmed submission');
});
