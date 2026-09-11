const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');

// Secrets stay server-side. Hosted deployments use their environment settings.
function loadRuntimeConfig({ env = process.env, root = path.resolve(__dirname, '../../..') } = {}) {
  if (!env.VERCEL && env.NODE_ENV !== 'production') {
    for (const filename of ['extra.env', 'ai-agent/server/server/.env.local']) {
      const location = path.join(root, filename);
      if (!fs.existsSync(location)) continue;
      const values = parseEnv(fs.readFileSync(location, 'utf8'));
      for (const [key, value] of Object.entries(values)) if (!env[key]) env[key] = value;
    }
  }
  for (const [canonical, alias] of Object.entries({ PUBLIC_SITE_URL: 'PRODUCTION_URL', UPI_PAYEE_VPA: 'BUSINESS_UPI_ID', UPI_PAYEE_NAME: 'BUSINESS_UPI_PAYEE_NAME' })) {
    if (!env[canonical] && env[alias]) env[canonical] = env[alias];
  }
  return env;
}
module.exports = { loadRuntimeConfig };
