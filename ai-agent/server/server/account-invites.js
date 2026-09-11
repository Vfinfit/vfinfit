function installInvites(app,{identityService,recordAudit}) {
  const handler=async(req,res)=>{
    if(req.authUser.role!=='ADMIN'||req.isImpersonating)return res.status(403).json({error:'Administrator access required.'});
    const {name,email,phone,role}=req.body||{};
    if(typeof name!=='string'||name.trim().length<2||name.length>120||typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email)||email.length>254||!['CUSTOMER','AGENT','EMPLOYEE','ADMIN'].includes(role))return res.status(400).json({error:'Enter a name, email and valid account role.'});
    try {
      const address=email.trim().toLowerCase();
      const existing=await identityService.request(`/rest/v1/user?email=eq.${encodeURIComponent(address)}&select=id&limit=1`);
      if(existing.length)return res.status(409).json({error:'This account already exists. Use its account controls.'});
      const destination = String(process.env.PUBLIC_SITE_URL || '').split(',')[0].replace(/\/+$/, '') + '/reset-password';
      if (!destination.startsWith('https://') && process.env.NODE_ENV === 'production') return res.status(503).json({error:'The account callback URL is not configured.'});
      const invitation=await identityService.request('/auth/v1/invite?redirect_to='+encodeURIComponent(destination),{method:'POST',body:JSON.stringify({email:address,data:{name:name.trim()}})});
      const auth=invitation.user||invitation;
      if(!auth.id)throw new Error('Invitation did not return an identity.');
      await identityService.request('/rest/v1/rpc/portal_complete_invitation',{method:'POST',body:JSON.stringify({actor_id:req.authUser.id,account:{id:auth.id,name:name.trim(),email:address,phone:String(phone||'').slice(0,25)||null,role}})});
      // Kiosk assignment is an explicit admin action; never invent a default branch.
      res.status(201).json({success:true,user:{id:auth.id,email:address,role}});
    } catch {res.status(503).json({error:'Invitation or account setup could not complete. Check account and email activity before retrying.'});}
  };
  app.post('/api/admin/invitations',identityService.requireClientAuth,handler);
  app.post('/api/admin/users',identityService.requireClientAuth,handler);
}
module.exports={installInvites};
