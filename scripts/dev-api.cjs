// Local API for the Vite proxy. Do not send real notifications from a preview.
const path = require('node:path');
const fs = require('node:fs');
require('../ai-agent/server/server/runtime-config').loadRuntimeConfig();
process.env.NOTIFICATIONS_DRY_RUN = 'true';
if (!process.env.SUPABASE_ANON_KEY) {
  const source = fs.readFileSync(path.resolve(__dirname, '../website/src/services/supabaseAuth.js'), 'utf8');
  process.env.SUPABASE_ANON_KEY = source.match(/const SUPABASE_ANON_KEY = "([^"]+)"/)?.[1] || '';
}
process.env.TRUSTED_ORIGINS = [process.env.TRUSTED_ORIGINS, 'http://127.0.0.1:3000', 'http://localhost:3000', 'http://127.0.0.1:4173', 'http://localhost:4173'].filter(Boolean).join(',');
const app = require('../ai-agent/server/server/index.js');
app.listen(3001, '127.0.0.1', () => console.log('VFinFit local API: http://127.0.0.1:3001 (notifications disabled)'));
