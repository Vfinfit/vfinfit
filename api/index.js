// Vercel Serverless Function entry point for Vfinfit Monorepo.
// Isolated recovery preview: only a read-only, non-secret database health check.
const recoveryReadOnly = (process.env.RECOVERY_LOGIN_ONLY === 'true' || (process.env.VERCEL_ENV === 'production' && process.env.RECOVERY_LOGIN_ONLY !== 'false') || (process.env.VERCEL_ENV === 'preview' && (process.env.RECOVERY_PREVIEW_READ_ONLY === 'true' || (process.env.VERCEL_GIT_COMMIT_REF === 'recovery-supabase-preview' && process.env.RECOVERY_PREVIEW_READ_ONLY !== 'false'))));
const expectedUrl = 'https://nocxlxybigfmbztpldjd.supabase.co';
async function recoveryHandler(req, res) {
  const path = new URL(req.url || '/', 'https://preview.invalid').pathname;
  if (process.env.VERCEL_ENV === 'preview' && req.method === 'GET' && path === '/api/recovery/email-health') {
    const resendKey = process.env.RESEND_API_KEY || '';
    const from = process.env.EMAIL_FROM || '';
    const domain = (/@([a-z0-9.-]+)/i.exec(from) || [])[1]?.toLowerCase() || null;
    if (!resendKey || !domain) return res.status(503).json({configured:false,resendKeyPresent:Boolean(resendKey),senderConfigured:Boolean(domain),deliveryTested:false});
    try {
      const response = await fetch('https://api.resend.com/domains', {headers:{Authorization:'Bearer ' + resendKey},signal:AbortSignal.timeout(10000)});
      const result = await response.json().catch(() => ({}));
      const domains = Array.isArray(result.data) ? result.data : [];
      const own = domains.find(item => String(item.name || '').toLowerCase() === domain);
      return res.status(200).json({configured:true,providerStatus:response.status,senderDomain:domain,senderVerified:response.ok?Boolean(own && own.status==='verified'):null,deliveryTested:false,notificationDryRun:process.env.NOTIFICATIONS_DRY_RUN==='true'});
    } catch { return res.status(503).json({configured:true,providerReachable:false,deliveryTested:false}); }
  }
  const authRead = req.method === 'GET' && path === '/api/auth/me';
  const authWrite = req.method === 'POST' && new Set(['/api/auth/login','/api/auth/session','/api/auth/refresh','/api/auth/logout','/api/auth/mfa/setup','/api/auth/mfa/verify','/api/auth/check-account']).has(path);
  const safePortalRead = req.method === 'GET' && new Set(['/api/portal/data','/api/admin/users','/api/admin/audit-logs','/api/portal/notifications']).has(path);
  if (authRead || authWrite || safePortalRead) return require("../ai-agent/server/server/index.js")(req,res);
  if (req.method !== 'GET' || path !== '/api/health') return res.status(503).json({error:'Maintenance: transactional functions are temporarily unavailable.'});
  const url = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_SECRET_KEY || '';
  if (url !== expectedUrl) return res.status(503).json({status:'unavailable',configuredProjectMatches:false});
  let claims;
  try { claims = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8')); } catch { return res.status(503).json({status:'unavailable',configuredProjectMatches:true,serviceCredentialMatches:false}); }
  const matches = claims.ref === 'nocxlxybigfmbztpldjd' && claims.role === 'service_role';
  if (!matches) return res.status(503).json({status:'unavailable',configuredProjectMatches:true,serviceCredentialMatches:false});
  try {
    const result = await fetch(url + '/rest/v1/service?select=id', {method:'HEAD',headers:{apikey:key,Authorization:'Bearer ' + key,Prefer:'count=exact'},signal:AbortSignal.timeout(10000)});
    const count = Number((result.headers.get('content-range') || '').split('/')[1]);
    const verified = result.ok && Number.isInteger(count) && count === 32;
    return res.status(verified ? 200 : 503).json({status:verified?'ready':'unavailable',configuredProjectMatches:true,serviceCredentialMatches:true,databaseStatus:result.status,serviceRows:Number.isFinite(count)?count:null,transactionsEnabled:false});
  } catch { return res.status(503).json({status:'unavailable',configuredProjectMatches:true,serviceCredentialMatches:true,transactionsEnabled:false}); }
}
module.exports = recoveryReadOnly ? recoveryHandler : require("../ai-agent/server/server/index.js");
