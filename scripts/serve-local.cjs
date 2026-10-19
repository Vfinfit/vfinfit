const path = require('path');
const fs = require('fs');
const express = require('express');

// 1. Setup local environment & runtime config
require('../ai-agent/server/server/runtime-config').loadRuntimeConfig();
process.env.NODE_ENV = 'development';
process.env.VERCEL = '0';
process.env.NOTIFICATIONS_DRY_RUN = 'false';

if (!process.env.SUPABASE_ANON_KEY) {
  try {
    const source = fs.readFileSync(path.resolve(__dirname, '../website/src/services/supabaseAuth.js'), 'utf8');
    process.env.SUPABASE_ANON_KEY = source.match(/const SUPABASE_ANON_KEY = "([^"]+)"/)?.[1] || '';
  } catch (e) {}
}

process.env.TRUSTED_ORIGINS = [
  process.env.TRUSTED_ORIGINS,
  'http://127.0.0.1:3000',
  'http://localhost:3000',
  'http://127.0.0.1:8085',
  'http://localhost:8085'
].filter(Boolean).join(',');

// 2. Load the official API backend
const apiApp = require('../ai-agent/server/server/index.js');

// 3. Create unified local server
const PORT = 8085;
const DIST = path.join(__dirname, '..', 'website', 'dist');
const serverApp = express();

// Mount the API router
serverApp.use(apiApp);

// Rewrite portal routes to dashboard.html exactly like Vercel & Vite
serverApp.get(['/client', '/kiosk', '/admin', '/employee', '/dashboard', '/portal', '/portal.html'], (req, res) => {
  res.sendFile(path.join(DIST, 'dashboard.html'));
});

// Serve static assets from website/dist
serverApp.use(express.static(DIST));

// Fallback for SPA routing
serverApp.use((req, res) => {
  res.sendFile(path.join(DIST, 'index.html'));
});

serverApp.listen(PORT, '0.0.0.0', () => {
  console.log(`========================================================`);
  console.log(`  vFINFIT Unified Local Server running on http://localhost:${PORT}`);
  console.log(`  Website:    http://localhost:${PORT}/?login=client`);
  console.log(`  Dashboard:  http://localhost:${PORT}/client`);
  console.log(`  API:        http://localhost:${PORT}/api/auth/me`);
  console.log(`========================================================`);
});
