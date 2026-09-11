// Tokens are carried only in HttpOnly cookies for the web authentication API.
const ACCESS = 'vfinfit_access';
const REFRESH = 'vfinfit_refresh';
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
function browserOrigin(req, env = process.env) {
  const allowed = String(env.PUBLIC_SITE_URL || '').split(',').map(x => x.trim()).filter(Boolean);
  allowed.push(...String(env.EXTENSION_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean));
  if (env.NODE_ENV !== 'production' && env.VERCEL !== '1') allowed.push('http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173', 'http://127.0.0.1:3000');
  return allowed.includes(req.get('origin'));
}
function protectCookieWrites(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (cookies(req)[ACCESS] || cookies(req)[REFRESH]) {
    if (!browserOrigin(req)) return res.status(403).json({ error: 'Request origin is not allowed.' });
  }
  next();
}
module.exports = { ACCESS, REFRESH, cookies, writeSession, clearSession, browserOrigin, protectCookieWrites };
