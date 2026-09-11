function installAdminOperations(app,{wrap,store}) {
 const allowed=req=>req.authUser?.role==='ADMIN'&&!req.isImpersonating;
 app.get('/api/portal/manage',wrap(async(req,res)=>{
  if(!allowed(req))return res.status(403).json({error:'Administrator access required.'});
  const [services,kiosks,callbacks,knowledge,offers,audit]=await Promise.all([
   store.rows('service?select=id,name,description,isActive&order=name'),store.rows('kiosk?select=*&order=city'),
   store.rows('callback_requests?select=*&order=created_at.desc'),store.rows('public_knowledge?select=*&order=updated_at.desc'),
   store.rows('billing_offers?select=*&order=code'),store.rows('portal_audit_events?select=*&order=created_at.desc')
  ]);res.json({services,kiosks,callbacks,knowledge,offers,audit});
 }));
 app.post('/api/portal/manage/:resource',wrap(async(req,res)=>{
  if(!allowed(req))return res.status(403).json({error:'Administrator access required.'});
  const resource=req.params.resource,body=req.body||{};
  if(!['service','kiosk','knowledge','offer','callback','schema'].includes(resource))return res.status(404).json({error:'Unknown resource.'});
  if(JSON.stringify(body).length>30000)return res.status(400).json({error:'This update is too large.'});
  if(resource==='schema'){
   if(!Array.isArray(body.documents)||!body.documents.length||body.documents.length>20)return res.status(400).json({error:'Add one to 20 document requirements.'});
   for(const document of body.documents){
    if(typeof document.name!=='string'||!document.name.trim()||document.name.length>120||!Array.isArray(document.fields)||!document.fields.length||document.fields.length>30)return res.status(400).json({error:'Each document needs a name and fields.'});
    for(const field of document.fields)if(typeof field.label!=='string'||!field.label.trim()||field.label.length>120||!['TEXT','NUMBER','DATE','PHONE','EMAIL','FILE','PHOTO'].includes(field.fieldType))return res.status(400).json({error:'Each field needs a label and supported type.'});
   }
  }
  const result=await store.call('/rest/v1/rpc/portal_manage_resource',{method:'POST',body:JSON.stringify({resource,payload:body,actor_id:req.authUser.id})});
  res.json({success:true,result});
 }));
}
module.exports={installAdminOperations};
