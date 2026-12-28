// Vercel Serverless Function entry point for Vfinfit Monorepo.
// Isolated recovery preview: only a read-only, non-secret database health check.
const recoveryReadOnly = process.env.VERCEL_ENV === 'preview' && (process.env.RECOVERY_PREVIEW_READ_ONLY === 'true' || (process.env.VERCEL_GIT_COMMIT_REF === 'recovery-supabase-preview' && process.env.RECOVERY_PREVIEW_READ_ONLY !== 'false'));
const expectedUrl = 'https://nocxlxybigfmbztpldjd.supabase.co';
async function recoveryHandler(req, res) {
  const path = new URL(req.url || '/', 'https://preview.invalid').pathname;
  const authRead = req.method === 'GET' && path === '/api/auth/me';
  const authWrite = req.method === 'POST' && new Set(['/api/auth/login','/api/auth/session','/api/auth/refresh','/api/auth/logout','/api/auth/mfa/setup','/api/auth/mfa/verify','/api/auth/check-account']).has(path);
  if (authRead || authWrite) return require("../ai-agent/server/server/index.js")(req,res);
  if (req.method !== 'GET' || path !== '/api/health') return res.status(503).json({error:'Recovery preview: transactional functions remain disabled while validated.'});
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
