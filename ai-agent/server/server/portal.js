const { randomUUID } = require('node:crypto');
const { createStore } = require('./store');
const { paymentSummary } = require('./portal-finance');
const { sendEmail } = require('./email');
const states = ['PENDING','IN_REVIEW','DOCUMENTS_REQUIRED','PROCESSING','COMPLETED','REJECTED','CANCELLED'];
const uuid = value => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value || '');
const esc = value => String(value || '').replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));

function installPortal(app, { wrap, store = createStore() }) {
  const admin = req => req.authUser?.role === 'ADMIN';
  async function ownRequest(req, id) {
    if (!uuid(id)) return null;
    const records = await store.rows(`service_request?id=eq.${id}&select=*`);
    const row = records[0];
    if (!row) return null;
    if (admin(req) || row.customerId === req.clientId) return row;
    // Agents only see requests submitted by a kiosk they own.
    if (req.authUser.role === 'AGENT' && row.submittedByKioskId) {
      const kiosks = await store.rows(`kiosk?id=eq.${row.submittedByKioskId}&agentId=eq.${req.authUser.id}&select=id`);
      if (kiosks.length) return row;
    }
    return null;
  }
  app.get('/api/portal/notifications', wrap(async (req,res)=>{
    if(!admin(req))return res.status(403).json({error:'Administrator access required.'});
    res.json(await store.rows('portal_email_outbox?select=id,event_type,status,attempts,last_error,created_at&order=created_at.desc,id'));
  }));
  app.get('/api/portal/data', wrap(async (req, res) => {
    let scope;
    if (admin(req)) scope = '';
    else if (req.authUser.role === 'CUSTOMER' && req.clientId) scope = `&customerId=eq.${req.clientId}`;
    else if (req.authUser.role === 'AGENT') {
      const kiosks = await store.rows(`kiosk?agentId=eq.${req.authUser.id}&select=id`);
      scope = kiosks.length ? `&submittedByKioskId=in.(${kiosks.map(k=>k.id).join(',')})` : '&id=eq.00000000-0000-0000-0000-000000000000';
    } else return res.status(403).json({error:'No account is linked to this portal.'});
    const requests = await store.rows('service_request?select=*,service:serviceId(id,name),customer:customerId(id,name,email)&order=createdAt.desc,id.asc' + scope);
    let paymentScope = admin(req) ? '' : req.authUser.role === 'CUSTOMER' ? `&customerId=eq.${req.clientId}` : null;
    let payments = [];
    if (paymentScope !== null) payments = await store.rows('payment?select=*&order=createdAt.desc,id.asc'+paymentScope);
    else for (let i=0;i<requests.length;i+=50) payments.push(...await store.rows(`payment?select=*&serviceRequestId=in.(${requests.slice(i,i+50).map(r=>r.id).join(',')})&order=createdAt.desc,id.asc`));
    // Do not expose gateway payloads, signatures or third-party metadata.
    payments = payments.map(({id,serviceRequestId,customerId,baseAmount,taxAmount,discountAmount,totalAmount,currency,method,status,taxBreakdown,paidAt,refundAmount,createdAt})=>({id,serviceRequestId,customerId,baseAmount,taxAmount,discountAmount,totalAmount,currency,method,status,taxBreakdown,paidAt,refundAmount,createdAt}));
    const services = await store.rows('service?select=id,name,description&isActive=eq.true&order=name,id');
    const customers = admin(req) ? await store.rows('customer?select=id,name,email,phone&order=name,id') : [];
    res.json({ user:req.authUser, customer:req.client, requests,payments,services,customers,summary:paymentSummary(payments),updatedAt:new Date().toISOString() });
  }));
  app.post('/api/portal/requests', wrap(async(req,res)=>{
    const {serviceId,notes='',requestId,customerId}=req.body||{};
    const target=admin(req)?customerId:req.clientId;
    if (!uuid(serviceId)||!uuid(target)||!uuid(requestId)||typeof notes!=='string'||notes.length>3000) return res.status(400).json({error:'Select a service and customer, and enter a valid request.'});
    if (!admin(req)&&req.authUser.role!=='CUSTOMER') return res.status(403).json({error:'Use the assigned kiosk request workflow.'});
    const exists=await store.rows(`service_request?id=eq.${requestId}&select=*`);
    if(exists.length){ if(exists[0].customerId!==target||exists[0].serviceId!==serviceId) return res.status(409).json({error:'Request identifier already used.'}); return res.json({success:true,request:exists[0]}); }
    const service=await store.rows(`service?id=eq.${serviceId}&isActive=eq.true&select=id`);
    if(!service.length)return res.status(400).json({error:'This service is no longer available.'});
    const rows=await store.insert('service_request',{id:requestId,serviceId,customerId:target,notes:notes.trim(),status:'PENDING'});
    res.status(201).json({success:true,request:rows[0]});
  }));
  app.patch('/api/portal/requests/:id',wrap(async(req,res)=>{
    if(!admin(req))return res.status(403).json({error:'Administrator access required.'});
    const row=await ownRequest(req,req.params.id);
    if(!row)return res.status(404).json({error:'Request not found.'});
    if(!states.includes(req.body.status))return res.status(400).json({error:'Select a valid request status.'});
    // The migration RPC updates the request and queues its notification in one transaction.
    const result=await store.call('/rest/v1/rpc/portal_update_request',{method:'POST',body:JSON.stringify({request_id:row.id,new_status:req.body.status,actor_id:req.authUser.id})});
    res.json({success:true,...result});
  }));
  app.get('/api/portal/requests/:id/documents',wrap(async(req,res)=>{
    const row=await ownRequest(req,req.params.id);
    if(!row)return res.status(404).json({error:'Request not found.'});
    const [documents,deliverables,requirements]=await Promise.all([
      store.rows(`service_request_document?serviceRequestId=eq.${row.id}&select=*,type:documentTypeId(id,name,fields:document_field(*)),values:document_field_value(*)`),
      store.rows(`service_deliverable?serviceRequestId=eq.${row.id}&select=id,label,fileName,fileSize,createdAt`),
      store.rows(`service_document?serviceId=eq.${row.serviceId}&select=*,type:documentTypeId(id,name,fields:document_field(*))`)
    ]);
    // Storage paths are never public download permissions.
    res.json({documents:documents.map(d=>({...d,values:d.values.map(({fileUrl,...v})=>v)})),deliverables,requirements});
  }));
  app.post('/api/portal/requests/:id/documents',wrap(async(req,res)=>{
    const row=await ownRequest(req,req.params.id);
    if(!row)return res.status(404).json({error:'Request not found.'});
    if(['COMPLETED','CANCELLED','REJECTED'].includes(row.status))return res.status(409).json({error:'This request is closed. Contact support to reopen it.'});
    const {documentTypeId,values}=req.body||{};
    if(!uuid(documentTypeId)||!Array.isArray(values)||values.length>30)return res.status(400).json({error:'Invalid document submission.'});
    const requirements=await store.rows(`service_document?serviceId=eq.${row.serviceId}&documentTypeId=eq.${documentTypeId}&select=documentTypeId`);
    if(!requirements.length)return res.status(400).json({error:'This document is not required by the service.'});
    const fields=await store.rows(`document_field?documentTypeId=eq.${documentTypeId}&select=*`);
    const normalized=[];
    for(const field of fields){
      const value=values.find(v=>v.fieldId===field.id)||{};
      const isFile=['FILE','PHOTO'].includes(field.fieldType);
      if(field.required && (isFile?!value.data:!String(value.textValue||'').trim()))return res.status(400).json({error:`${field.label} is required.`});
      if(isFile && value.data){
        if(!['application/pdf','image/jpeg','image/png'].includes(value.mimeType)||(field.allowedMimeTypes?.length&&!field.allowedMimeTypes.includes(value.mimeType)))return res.status(400).json({error:'Upload a supported PDF, JPG or PNG file.'});
        const buffer=Buffer.from(value.data,'base64');
        const max=Math.min(3,field.maxFileSizeMb||3)*1024*1024;
        if(!buffer.length||buffer.length>max)return res.status(400).json({error:'File exceeds the allowed size (maximum 3 MB).'});
        const signature=value.mimeType==='application/pdf'?buffer.subarray(0,5).toString()==='%PDF-':value.mimeType==='image/png'?buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):buffer[0]===255&&buffer[1]===216&&buffer[2]===255;
        if(!signature)return res.status(400).json({error:'The file content does not match its type.'});
        normalized.push({fieldId:field.id,buffer,mimeType:value.mimeType,fileName:String(value.fileName||'document').slice(0,120)});
      }else if(!isFile){
        const textValue=String(value.textValue||'').trim();
        if(textValue.length>Math.min(field.maxLength||5000,5000)||(textValue && field.minLength && textValue.length<field.minLength))return res.status(400).json({error:`Check the length of ${field.label}.`});
        normalized.push({fieldId:field.id,textValue});
      }
    }
    // Existing approved submissions cannot be overwritten without review.
    const existing=await store.rows(`service_request_document?serviceRequestId=eq.${row.id}&documentTypeId=eq.${documentTypeId}&select=id,status`);
    if(existing.some(d=>d.status==='APPROVED'))return res.status(409).json({error:'An approved document cannot be replaced. Contact support.'});
    const uploadId=randomUUID();
    for(const value of normalized)if(value.buffer){
      const key=`${row.customerId}/${row.id}/${uploadId}/${value.fieldId}`;
      await store.call('/storage/v1/object/documents/'+key,{method:'POST',headers:{'Content-Type':value.mimeType,'x-upsert':'false'},body:value.buffer});
      value.fileUrl=key;value.fileSize=value.buffer.length;delete value.buffer;
    }
    const result=await store.call('/rest/v1/rpc/portal_submit_document',{method:'POST',body:JSON.stringify({request_id:row.id,document_type_id:documentTypeId,field_values:normalized})});
    res.status(201).json({success:true,...result});
  }));
  app.get('/api/portal/requests/:id/files/:fileId',wrap(async(req,res)=>{
    const row=await ownRequest(req,req.params.id);
    if(!row||!uuid(req.params.fileId))return res.status(404).json({error:'File not found.'});
    let files=await store.rows(`service_deliverable?id=eq.${req.params.fileId}&serviceRequestId=eq.${row.id}&select=fileUrl,fileName`);
    if(!files.length){
      const docs=await store.rows(`service_request_document?serviceRequestId=eq.${row.id}&select=id`);
      for(const doc of docs){files=await store.rows(`document_field_value?id=eq.${req.params.fileId}&serviceRequestDocumentId=eq.${doc.id}&select=fileUrl,fileName`);if(files.length)break;}
    }
    if(!files[0]?.fileUrl)return res.status(404).json({error:'File not found.'});
    let path=files[0].fileUrl;
    if(/^https?:/i.test(path)){
      const parsed=new URL(path);const origin=new URL(process.env.SUPABASE_URL).origin;
      if(parsed.origin!==origin)return res.status(409).json({error:'This file uses a legacy storage provider. Contact support for access.'});
      const marker='/documents/';if(!parsed.pathname.includes(marker))return res.status(400).json({error:'Invalid storage path.'});path=parsed.pathname.split(marker)[1];
    }
    if(path.includes('..')||path.includes('?'))return res.status(400).json({error:'Invalid storage path.'});
    const signed=await store.call('/storage/v1/object/sign/documents/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',body:JSON.stringify({expiresIn:60})});
    const url=signed.signedURL||signed.signedUrl;
    if(!url)throw new Error('Could not create a download link.');
    res.json({url:new URL(url.startsWith('/object/')?'/storage/v1'+url:url,process.env.SUPABASE_URL).href});
  }));
  app.post('/api/portal/customers',wrap(async(req,res)=>{
    if(!admin(req))return res.status(403).json({error:'Administrator access required.'});
    const {name,email,phone}=req.body||{};
    if(typeof name!=='string'||name.trim().length<2||name.length>120||!/^\S+@\S+\.\S+$/.test(email||''))return res.status(400).json({error:'Enter a name and valid email.'});
    const rows=await store.insert('customer',{name:name.trim(),email:email.trim().toLowerCase(),phone:String(phone||'').slice(0,25),referralSource:'SELF'});
    res.status(201).json({success:true,customer:rows[0]});
  }));
}
module.exports={installPortal};
