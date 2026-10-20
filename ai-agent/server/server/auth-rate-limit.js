// Local burst protection complements Supabase Auth's provider-level limits.
// Never retain email addresses or passwords in limiter keys.
async function distributedAllowed(req,{limit=30,windowMs=60000,scope='auth'}={}) {
  if(process.env.VERCEL!=='1'&&process.env.NODE_ENV!=='production')return true;
  const {createHmac}=require('node:crypto');
  if(!process.env.CRON_SECRET)throw new Error('Rate limiting is not configured.');
  const address=process.env.VERCEL==='1'?String(req.headers?.['x-vercel-forwarded-for']||req.headers?.['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim():req.socket?.remoteAddress||'unknown';
  const key=createHmac('sha256',process.env.CRON_SECRET).update(scope+':'+address).digest('hex');
  return require('./store').createStore().call('/rest/v1/rpc/portal_rate_limit',{method:'POST',body:JSON.stringify({bucket_key:key,max_attempts:limit,window_seconds:Math.ceil(windowMs/1000)})});
}
function authRateLimit({ now = Date.now, limit = 30, windowMs = 60000 } = {}) {
  const buckets = new Map();
  return async (req, res, next) => {
    if (req.method !== 'POST') return next();
    try{if(!await distributedAllowed(req,{limit,windowMs}))return res.status(429).json({error:'Too many attempts. Please try again shortly.'});}
    catch(error){
      // Supabase Auth enforces provider-level limits and the in-process limiter
      // below still protects this instance. A transient RPC outage must not
      // disable every login and registration request.
      console.warn('[auth rate limit] distributed limiter unavailable:', error.message);
    }
    const timestamp = now();
    for (const [key, value] of buckets) if (value.reset <= timestamp) buckets.delete(key);
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const bucket = buckets.get(key) || { count: 0, reset: timestamp + windowMs };
    if (buckets.size >= 10000 && !buckets.has(key)) return res.status(429).json({ error: 'Please try again shortly.' });
    buckets.set(key, bucket);
    if (++bucket.count > limit) {
      res.set('Retry-After', String(Math.max(1, Math.ceil((bucket.reset - timestamp) / 1000))));
      return res.status(429).json({ error: 'Too many attempts. Please try again shortly.' });
    }
    next();
  };
}
const localLoginBuckets = new Map();

async function checkLoginRateLimit(req, { limit = 5, windowMs = 60000 } = {}) {
  // 1. Try distributed limiter if in production/Vercel
  try {
    const distResult = await distributedAllowed(req, { limit, windowMs, scope: 'login' });
    if (distResult === false) return false;
  } catch (err) {
    console.warn('[auth rate limit] distributed limiter error, engaging local burst guard:', err.message);
  }

  // 2. In-process defense-in-depth burst limiter (always active)
  const timestamp = Date.now();
  for (const [k, v] of localLoginBuckets) if (v.reset <= timestamp) localLoginBuckets.delete(k);
  const address = String(req.headers?.['x-vercel-forwarded-for'] || req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const bucket = localLoginBuckets.get(address) || { count: 0, reset: timestamp + windowMs };
  if (++bucket.count > limit) {
    return false;
  }
  localLoginBuckets.set(address, bucket);
  return true;
}

function chatRateLimit({ now = Date.now, limit = 10, windowMs = 60000 } = {}) {
  const buckets = new Map();
  return async (req, res, next) => {
    if (req.method !== 'POST') return next();
    const adminId = req.authUser?.id || req.ip || req.socket?.remoteAddress || 'unknown';
    try {
      if (!await distributedAllowed(req, { limit, windowMs, scope: 'chat:' + adminId })) {
        res.set('Retry-After', '60');
        return res.status(429).json({ error: `Rate limit exceeded: maximum ${limit} requests per minute. Please try again shortly.` });
      }
    } catch (_error) {
      // transient distributed limiter failure; fallback to local bucket
    }
    const timestamp = now();
    for (const [key, value] of buckets) if (value.reset <= timestamp) buckets.delete(key);
    const bucket = buckets.get(adminId) || { count: 0, reset: timestamp + windowMs };
    if (buckets.size >= 10000 && !buckets.has(adminId)) {
      res.set('Retry-After', '60');
      return res.status(429).json({ error: 'System busy. Please try again shortly.' });
    }
    buckets.set(adminId, bucket);
    if (++bucket.count > limit) {
      const retryAfterSec = Math.max(1, Math.ceil((bucket.reset - timestamp) / 1000));
      res.set('Retry-After', String(retryAfterSec));
      return res.status(429).json({ error: `Rate limit exceeded: maximum ${limit} requests per minute. Please try again shortly.` });
    }
    next();
  };
}

module.exports = { authRateLimit, distributedAllowed, checkLoginRateLimit, chatRateLimit };
