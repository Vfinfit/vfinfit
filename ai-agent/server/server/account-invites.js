function installInvites(app,{identityService,recordAudit}) {
  const handler=async(req,res)=>{
    if(req.authUser.role!=='ADMIN'||req.isImpersonating)return res.status(403).json({error:'Administrator access required.'});
    const {name,email,phone,role,assignment={},profile={}}=req.body||{};
    if(typeof name!=='string'||name.trim().length<2||name.length>120||typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email)||email.length>254||!['CUSTOMER','AGENT','EMPLOYEE','ADMIN'].includes(role))return res.status(400).json({error:'Enter a name, email and valid account role.'});
    if(role==='AGENT'&&(typeof assignment.city!=='string'||!assignment.city.trim()||typeof assignment.address!=='string'||!assignment.address.trim()))return res.status(400).json({error:'Kiosk accounts require a city and branch address.'});
    const allowedPermissions=['reviewDocuments','updateStatus','deliverDocuments'];
    if(role==='EMPLOYEE'&&(typeof profile.team!=='string'||profile.team.trim().length<2||profile.team.length>120))return res.status(400).json({error:'Employee accounts require a team.'});
    let createdId=null;
    try {
      const address=email.trim().toLowerCase();
      const existing=await identityService.request(`/rest/v1/user?email=eq.${encodeURIComponent(address)}&select=id&limit=1`);
      if(existing.length)return res.status(409).json({error:'This account already exists. Use its account controls.'});
      const destination = String(process.env.PUBLIC_SITE_URL || '').split(',')[0].replace(/\/+$/, '') + '/reset-password';
      if (!destination.startsWith('https://') && process.env.NODE_ENV === 'production') return res.status(503).json({error:'The account callback URL is not configured.'});
      const invitation=await identityService.request('/auth/v1/invite?redirect_to='+encodeURIComponent(destination),{method:'POST',body:JSON.stringify({email:address,data:{name:name.trim()}})});
      const auth=invitation.user||invitation;
      if(!auth.id)throw new Error('Invitation did not return an identity.');
      createdId=auth.id;
      await identityService.request('/rest/v1/rpc/portal_complete_invitation',{method:'POST',body:JSON.stringify({actor_id:req.authUser.id,account:{id:auth.id,name:name.trim(),email:address,phone:String(phone||'').slice(0,25)||null,role}})});
      if(role==='AGENT')await identityService.request('/rest/v1/kiosk',{method:'POST',body:JSON.stringify({id:require('node:crypto').randomUUID(),agentId:auth.id,city:assignment.city.trim().slice(0,120),address:assignment.address.trim().slice(0,500),latitude:String(assignment.latitude||''),longitude:String(assignment.longitude||''),updatedAt:new Date().toISOString()})});
      if(role==='EMPLOYEE'){
        const permissions=Object.fromEntries(allowedPermissions.map(key=>[key,profile.permissions?.[key]!==false]));
        const skills=Array.isArray(profile.skills)?profile.skills:String(profile.skills||'').split(',');
        await identityService.request('/rest/v1/employee_profiles',{method:'POST',body:JSON.stringify({user_id:auth.id,team:profile.team.trim(),skills:skills.map(value=>String(value).trim()).filter(Boolean).slice(0,30),permissions,assignment_rules:profile.assignmentRules&&typeof profile.assignmentRules==='object'?profile.assignmentRules:{},active:true})});
      }
      await recordAudit({actorId:req.authUser.id,action:'ACCOUNT_ASSIGNMENT_CREATED',entityId:auth.id,details:{role,assignment:role==='AGENT'?{city:assignment.city,address:assignment.address}:role==='EMPLOYEE'?{team:profile.team,skills:profile.skills,permissions:profile.permissions}:null}});
      res.status(201).json({success:true,user:{id:auth.id,email:address,role}});
    } catch {
      if(createdId){
        await identityService.request('/rest/v1/user?id=eq.'+encodeURIComponent(createdId),{method:'DELETE'}).catch(()=>null);
        await identityService.request('/auth/v1/admin/users/'+encodeURIComponent(createdId),{method:'DELETE'}).catch(()=>null);
      }
      res.status(503).json({error:'Invitation or account setup could not complete. No partial account was retained; retry when the provider is available.'});
    }
  };
  app.post('/api/admin/invitations',identityService.requireClientAuth,handler);
  app.post('/api/admin/users',identityService.requireClientAuth,handler);
}
module.exports={installInvites};
