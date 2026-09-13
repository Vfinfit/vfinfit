const {randomBytes,createHash}=require('node:crypto');
function installExtensionAccess(app,{identityService}){
 app.post('/api/portal/extension-access',identityService.requireClientAuth,async(req,res)=>{
  if(req.isImpersonating||!['ADMIN','EMPLOYEE','AGENT'].includes(req.authUser.role))return res.status(403).json({error:'Staff access required.'});
  try{
   const {cookies,ACCESS}=require('./session-cookies');
   const source=cookies(req)[ACCESS];
   const claims=JSON.parse(Buffer.from(source.split('.')[1],'base64url').toString());
   const sessionId=claims.session_id;
   const sourceIssuedAt=claims.iat?new Date(claims.iat*1000).toISOString():null;
   if(!sessionId||!sourceIssuedAt)return res.status(401).json({error:'Sign in again to connect the extension.'});
   const token='vfx_'+randomBytes(32).toString('base64url'),expires=new Date(Date.now()+15*60000).toISOString();
   await identityService.request('/rest/v1/extension_sessions',{method:'POST',body:JSON.stringify({token_hash:createHash('sha256').update(token).digest('hex'),user_id:req.authUser.id,source_session_id:sessionId,role_at_issue:req.authUser.role,expires_at:expires,created_at:sourceIssuedAt})});
   res.set('Cache-Control','no-store');res.json({token,expiresAt:expires});
  }catch{res.status(503).json({error:'Unable to connect extension.'});}
 });
 app.use(async(req,res,next)=>{
  if(!req.path.startsWith('/api/extension/'))return next();
  const suffix=req.path.slice('/api/extension'.length);
  const allowed=req.method==='GET'&&(suffix==='/data'||/^\/requests\/[a-f0-9-]{36}\/(documents|files\/[a-f0-9-]{36})$/i.test(suffix))||req.method==='POST'&&/^\/requests\/[a-f0-9-]{36}\/(documents|deliverables)$/i.test(suffix);
  if(!allowed)return res.status(403).json({error:'This operation is outside the extension scope.'});
  const token=/^Bearer (vfx_[A-Za-z0-9_-]{43})$/.exec(req.get('authorization')||'')?.[1];
  if(!token)return res.status(401).json({error:'Connect the extension from your workspace.'});
  try{
   const hash=createHash('sha256').update(token).digest('hex');
   const sessions=await identityService.request(`/rest/v1/extension_sessions?token_hash=eq.${hash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=*&limit=1`);
   const session=sessions?.[0];
   if(!session)return res.status(401).json({error:'Extension connection expired. Reconnect from the workspace.'});
   let active=true;
   try{
    const rpcRes=await identityService.request('/rest/v1/rpc/portal_active_session',{method:'POST',body:JSON.stringify({session_id:session.source_session_id,user_id:session.user_id,issued_at:session.created_at})});
    active=rpcRes===true;
   }catch{
    const revocations=await identityService.request(`/rest/v1/portal_session_revocations?user_id=eq.${encodeURIComponent(session.user_id)}&select=revoked_before&limit=1`).catch(()=>[]);
    if(revocations?.[0]?.revoked_before&&new Date(session.created_at||0)<=new Date(revocations[0].revoked_before))active=false;
   }
   if(!active)return res.status(401).json({error:'The workspace session has ended.'});
   const users=await identityService.request(`/rest/v1/user?id=eq.${encodeURIComponent(session.user_id)}&select=id,name,email,role,status&limit=1`);
   const user=users?.[0];
   if(!user||user.status!=='ACTIVE'||user.role!==session.role_at_issue)return res.status(403).json({error:'Account access has changed. Reconnect from the workspace.'});
   req.authUser=user;req.client=null;req.clientId=null;req.isExtension=true;req.isImpersonating=false;
   const kiosks=user.role==='AGENT'?await identityService.request(`/rest/v1/kiosk?agentId=eq.${encodeURIComponent(user.id)}&select=*&limit=1`):[];
   req.kiosk=kiosks?.[0]||null;req.kioskId=req.kiosk?.id||null;
   req.url='/api/portal'+suffix;next();
  }catch{res.status(503).json({error:'Unable to verify extension access.'});}
 });
}
module.exports={installExtensionAccess};
