// Tokens are carried only in HttpOnly cookies for the web authentication API.
const ACCESS = 'vfinfit_access';
const REFRESH = 'vfinfit_refresh';
const PENDING_REGISTRATION = 'vfinfit_pending_registration';
function cookies(req) {
  const result = {};
  for (const part of String(req.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    try { result[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1)); } catch {}
  }
  return result;
}
function writeSession(res, session, env = process.env) {
  const options = { httpOnly: true, secure: env.NODE_ENV === 'production' || env.VERCEL === '1', sameSite: 'lax', path: '/' };
  res.set('Cache-Control', 'private, no-store');
  res.cookie(ACCESS, session.access_token, { ...options, maxAge: (session.expires_in || 3600) * 1000 });
  res.cookie(REFRESH, session.refresh_token, { ...options, maxAge: 30 * 86400000 });
}
function clearSession(res, env = process.env) {
  const options = { httpOnly: true, secure: env.NODE_ENV === 'production' || env.VERCEL === '1', sameSite: 'lax', path: '/' };
  res.clearCookie(ACCESS, options); res.clearCookie(REFRESH, options);
}
function writePendingRegistration(res, token, env = process.env) {
  const options = { httpOnly: true, secure: env.NODE_ENV === 'production' || env.VERCEL === '1', sameSite: 'lax', path: '/api/auth', maxAge: 30 * 60000 };
  res.cookie(PENDING_REGISTRATION, token, options);
}
function clearPendingRegistration(res, env = process.env) {
  const options = { httpOnly: true, secure: env.NODE_ENV === 'production' || env.VERCEL === '1', sameSite: 'lax', path: '/api/auth' };
  res.clearCookie(PENDING_REGISTRATION, options);
}
function browserOrigin(req, env = process.env) {
  const origin = req.get('origin');
  if (!origin) return false;
  if (env.NODE_ENV !== 'production' && env.VERCEL !== '1') {
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  }
  const allowed = String(env.PUBLIC_SITE_URL || '').split(',').map(x => x.trim()).filter(Boolean);
  allowed.push(...String(env.EXTENSION_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean));
  allowed.push(...String(env.TRUSTED_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean));
  if (env.VERCEL_URL) allowed.push('https://' + String(env.VERCEL_URL).replace(/^https?:\/\//, '').replace(/\/$/, ''));
  if (env.VERCEL_BRANCH_URL) allowed.push('https://' + String(env.VERCEL_BRANCH_URL).replace(/^https?:\/\//, '').replace(/\/$/, ''));
  if (env.NODE_ENV !== 'production' && env.VERCEL !== '1') allowed.push('http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173', 'http://127.0.0.1:3000');
  return allowed.includes(origin);
}
function protectCookieWrites(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (cookies(req)[ACCESS] || cookies(req)[REFRESH]) {
    if (!browserOrigin(req)) return res.status(403).json({ error: 'Request origin is not allowed.' });
  }
  next();
}
module.exports = { ACCESS, REFRESH, PENDING_REGISTRATION, cookies, writeSession, clearSession, writePendingRegistration, clearPendingRegistration, browserOrigin, protectCookieWrites };
