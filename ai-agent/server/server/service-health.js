const publicConfig = require('../../../config/public-auth.json');

// A zero-row HEAD checks the existing portal relation without fetching customer
// records. The auth check tests the same public credential used by web login.
function serviceHealth(env = process.env, fetchImpl = fetch, now = Date.now) {
  let pending;
  let expires = 0;
  async function check() {
    const url = (env.SUPABASE_URL || publicConfig.url).trim().replace(/\/+$/, '');
    const ref = /^https:\/\/([a-z0-9]{20})\.supabase\.co$/.exec(url)?.[1];
    if (!ref) return { auth: false, portal: false, project: null };
    const anon = env.SUPABASE_ANON_KEY || publicConfig.anonKey;
    const server = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_KEY;
    async function reachable(path, method, key) {
      if (!key) return false;
      try {
        const response = await fetchImpl(url + path, {
          method, headers: { apikey: key }, signal: AbortSignal.timeout(4500),
          redirect: 'error', cache: 'no-store',
        });
        if (!response.ok) return false;
        if (method === 'HEAD') return response.headers.has('content-range');
        const settings = await response.json();
        return typeof settings?.external?.email === 'boolean' && settings.external.email;
      } catch {
        return false;
      }
    }
    const [auth, portal] = await Promise.all([
      reachable('/auth/v1/settings', 'GET', anon),
      reachable('/rest/v1/user?select=id&limit=0', 'HEAD', server),
    ]);
    return { auth, portal, project: ref };
  }
  return () => {
    if (!pending || now() >= expires) {
      expires = now() + 30000;
      pending = check();
    }
    return pending;
  };
}

module.exports = { serviceHealth };
