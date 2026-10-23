function installAdminOperations(app,{wrap,store}) {
 const allowed=req=>req.authUser?.role==='ADMIN'&&!req.isImpersonating;
 app.get('/api/portal/manage',wrap(async(req,res)=>{
  if(!allowed(req))return res.status(403).json({error:'Administrator access required.'});
  const [services,kiosks,callbacks,knowledge,offers,audit,employeeProfiles,reconciliations,customers]=await Promise.all([
   store.rows('service?select=id,name,description,isActive,category,displayOrder,service_pricing(id,basePrice,isActive)&order=displayOrder,name'),store.rows('kiosk?select=*&order=city'),
   store.rows('callback_requests?select=*&order=created_at.desc'),store.rows('public_knowledge?select=*&order=updated_at.desc'),
   store.rows('billing_offers?select=*&order=code'),store.rows('portal_audit_events?select=*&order=created_at.desc'),
   store.rows('employee_profiles?select=*&order=team,user_id'),store.rows('portal_account_reconciliation?status=eq.PENDING&select=*&order=created_at'),
   store.rows('customer?select=id,name,email,userId&order=name')
  ]);res.json({services,kiosks,callbacks,knowledge,offers,audit,employeeProfiles,reconciliations,customers});
 }));
 app.post('/api/portal/manage/:resource',wrap(async(req,res)=>{
  if(!allowed(req))return res.status(403).json({error:'Administrator access required.'});
  const resource=req.params.resource,body=req.body||{};
  if(!['service','kiosk','knowledge','offer','callback','schema','employee','reconciliation'].includes(resource))return res.status(404).json({error:'Unknown resource.'});
  if(JSON.stringify(body).length>30000)return res.status(400).json({error:'This update is too large.'});
  if(resource==='schema'){
   if(!Array.isArray(body.documents)||!body.documents.length||body.documents.length>20)return res.status(400).json({error:'Add one to 20 document requirements.'});
   for(const document of body.documents){
    if(typeof document.name!=='string'||!document.name.trim()||document.name.length>120||!Array.isArray(document.fields)||!document.fields.length||document.fields.length>30)return res.status(400).json({error:'Each document needs a name and fields.'});
    for(const field of document.fields)if(typeof field.label!=='string'||!field.label.trim()||field.label.length>120||!['TEXT','NUMBER','DATE','PHONE','EMAIL','FILE','PHOTO'].includes(field.fieldType))return res.status(400).json({error:'Each field needs a label and supported type.'});
   }
  }
  let endpoint='/rest/v1/rpc/portal_manage_resource',payload={resource,payload:body,actor_id:req.authUser.id};
  if(resource==='service'){
   if(body.basePrice!==undefined&&!/^\d{1,9}(\.\d{1,2})?$/.test(String(body.basePrice)))return res.status(400).json({error:'Enter a valid non-negative base price.'});
   endpoint='/rest/v1/rpc/portal_manage_service';payload={p_payload:body,p_actor_id:req.authUser.id};
  }else if(resource==='employee'){
   const allowed=['reviewDocuments','updateStatus','deliverDocuments'];
   if(typeof body.userId!=='string'||typeof body.team!=='string'||body.team.trim().length<2)return res.status(400).json({error:'Select an employee and enter their team.'});
   const permissions=Object.fromEntries(allowed.map(key=>[key,body.permissions?.[key]===true]));
   endpoint='/rest/v1/rpc/portal_update_employee_profile';payload={p_user_id:body.userId,p_profile:{team:body.team,skills:Array.isArray(body.skills)?body.skills:String(body.skills||'').split(',').map(x=>x.trim()).filter(Boolean),permissions,assignmentRules:body.assignmentRules||{},active:body.active!==false},p_actor_id:req.authUser.id};
  }else if(resource==='reconciliation'){
   if(typeof body.id!=='string'||typeof body.customerId!=='string')return res.status(400).json({error:'Select a reconciliation and customer.'});
   endpoint='/rest/v1/rpc/portal_resolve_reconciliation';payload={p_reconciliation_id:body.id,p_customer_id:body.customerId,p_actor_id:req.authUser.id};
  }
  const result=await store.call(endpoint,{method:'POST',body:JSON.stringify(payload)});
  res.json({success:true,result});
 }));

  // Authoritative Admin Service Pricing Update Endpoint (P0)
  app.patch([
    '/api/admin/services/:serviceId/price',
    '/api/admin/services/:id/price',
    '/api/portal/services/:serviceId/price',
    '/api/portal/services/:id/price'
  ], wrap(async (req, res) => {
    // 1. Strict Administrator Authorization Check (Reject Client, Kiosk, Employee, Unauthenticated, or Impersonating)
    if (!allowed(req)) {
      return res.status(403).json({ error: 'Administrator access required.' });
    }

    const serviceId = req.params.serviceId || req.params.id;
    if (!serviceId || typeof serviceId !== 'string' || serviceId.trim().length === 0 || serviceId.length > 128) {
      return res.status(400).json({ error: 'Valid service ID is required.' });
    }

    // 2. Server-side Fee Validation: positive, finite, numeric INR, max 2 decimals, max 10,000,000
    const rawPrice = req.body?.price;
    if (rawPrice === undefined || rawPrice === null || rawPrice === '') {
      return res.status(400).json({ error: 'Fee is required.' });
    }
    const strPrice = String(rawPrice).trim();
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(strPrice)) {
      return res.status(400).json({ error: 'Fee must be a valid positive number in INR with up to 2 decimal places.' });
    }
    const numPrice = Number(strPrice);
    if (!Number.isFinite(numPrice) || isNaN(numPrice) || numPrice <= 0 || numPrice > 10000000) {
      return res.status(400).json({ error: 'Fee must be a positive amount up to ₹1,00,00,000.' });
    }
    const normalizedPrice = Math.round(numPrice * 100) / 100;

    // 3. Reason for Change Validation
    const rawReason = req.body?.reason;
    if (typeof rawReason !== 'string' || rawReason.trim().length < 2 || rawReason.trim().length > 500) {
      return res.status(400).json({ error: 'Please provide a reason for the fee change (2–500 characters).' });
    }
    const reason = rawReason.trim();

    // 4. Verify Service Existence
    const services = await store.rows(`service?id=eq.${encodeURIComponent(serviceId)}&select=id,name,description,isActive,category,displayOrder&limit=1`);
    const service = services?.[0];
    if (!service) {
      return res.status(404).json({ error: 'Service not found.' });
    }

    // 5. Read Current Active Pricing
    const pricingRows = await store.rows(`service_pricing?serviceId=eq.${encodeURIComponent(serviceId)}&isActive=eq.true&order=createdAt.desc&limit=1`);
    const currentActive = pricingRows?.[0];
    const oldPrice = currentActive?.basePrice != null ? Number(currentActive.basePrice) : null;

    // 6. Idempotency Check: Identical price update returns success without duplicate records
    if (oldPrice !== null && oldPrice === normalizedPrice) {
      return res.status(200).json({
        success: true,
        service: { ...service, price: normalizedPrice, oldPrice },
        message: 'Service fee updated successfully.'
      });
    }

    // 7. Deactivate Current Active Pricing & Insert New Active Pricing Row
    const nowIso = new Date().toISOString();
    if (currentActive) {
      await store.patch(`service_pricing?serviceId=eq.${encodeURIComponent(serviceId)}&isActive=eq.true`, {
        isActive: false,
        validTo: nowIso
      });
    }
    await store.insert('service_pricing', {
      serviceId,
      basePrice: normalizedPrice,
      currency: 'INR',
      label: 'Standard',
      isActive: true,
      validFrom: nowIso
    });

    // Update service timestamp
    await store.patch(`service?id=eq.${encodeURIComponent(serviceId)}`, {
      updatedAt: nowIso
    });

    // 8. Record Immutable Administrative Audit Event
    await store.call('/rest/v1/portal_audit_events', {
      method: 'POST',
      body: JSON.stringify({
        actor_id: req.authUser.id,
        resource: 'SERVICE_PRICE_UPDATED',
        entity_id: serviceId,
        before_value: {
          serviceId,
          name: service.name,
          basePrice: oldPrice,
          pricingId: currentActive?.id || null
        },
        after_value: {
          serviceId,
          name: service.name,
          oldPrice,
          newPrice: normalizedPrice,
          changed_by_user_id: req.authUser.id,
          reason,
          timestamp: nowIso
        }
      })
    }).catch(err => {
      console.warn('[admin-operations] Failed to write portal_audit_event:', err.message);
    });

    return res.status(200).json({
      success: true,
      service: {
        ...service,
        price: normalizedPrice,
        oldPrice,
        reason
      },
      message: 'Service fee updated successfully.'
    });
  }));
}
module.exports={installAdminOperations};
