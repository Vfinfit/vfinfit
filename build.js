const { execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const root = __dirname;

try {
  execFileSync(process.execPath, [path.join(root, 'scripts/sync-assets.cjs')], { stdio: 'inherit' });
} catch (err) {
  console.error('[BUILD ERROR] Asset synchronization failed:', err.message);
  process.exit(err.status || 1);
}

// Dependencies are lockfile-managed; builds never silently install or update packages.
const viteBin = path.join(root, 'website/node_modules/vite/bin/vite.js');
if (!fs.existsSync(viteBin)) {
  console.error('[BUILD ERROR] Vite executable not found at: ' + viteBin);
  console.error('[BUILD ERROR] Ensure "npm --prefix website ci" ran during the install phase.');
  process.exit(1);
}

try {
  execFileSync(process.execPath, [viteBin, 'build'], { cwd: path.join(root, 'website'), stdio: 'inherit' });
} catch (err) {
  console.error('[BUILD ERROR] Vite production build failed with exit status:', err.status || 1);
  process.exit(err.status || 1);
}

const dist = path.join(root, 'website/dist');
for (const name of ['invoice-generator.html', 'mobile.html', 'mobile-preview.html', 'manifest.json', 'favicon.ico']) {
  if (fs.existsSync(path.join(root, name))) {
    fs.copyFileSync(path.join(root, name), path.join(dist, name));
  }
}

// Legacy HTML remains archived in docs; the built dashboard comes from its React entry.
console.log('Build ready: website/dist/new.html and website/dist/dashboard.html');
