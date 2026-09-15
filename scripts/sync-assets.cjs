const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'website', 'public');

const jsFiles = [
  'auth-core.js',
  'supabase-auth.js',
  'app.js',
  'api.js',
  'finbot.js',
  'otp-service.js',
  'animations.js'
];

for (const name of jsFiles) {
  const src = path.join(root, 'js', name);
  if (!fs.existsSync(src)) continue;
  for (const target of [path.join(publicDir, 'js'), path.join(root, 'dashboard', 'js')]) {
    fs.mkdirSync(target, { recursive: true });
    fs.copyFileSync(src, path.join(target, name));
  }
}

if (fs.existsSync(path.join(root, 'manifest.json'))) {
  fs.copyFileSync(path.join(root, 'manifest.json'), path.join(publicDir, 'manifest.json'));
}
if (fs.existsSync(path.join(root, 'css', 'styles.css'))) {
  fs.mkdirSync(path.join(publicDir, 'css'), { recursive: true });
  fs.copyFileSync(path.join(root, 'css', 'styles.css'), path.join(publicDir, 'css', 'styles.css'));
}

for (const name of ['dashboard.html', 'invoice-generator.html']) {
  const src = path.join(root, name);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(root, 'dashboard', name));
    fs.copyFileSync(src, path.join(root, 'website', name));
    fs.copyFileSync(src, path.join(publicDir, name));
  }
}
// Merge portal.html with dashboard.html (all dashboard.html characteristics)
if (fs.existsSync(path.join(root, 'dashboard.html'))) {
  fs.copyFileSync(path.join(root, 'dashboard.html'), path.join(root, 'website', 'portal.html'));
  fs.copyFileSync(path.join(root, 'dashboard.html'), path.join(root, 'portal.html'));
}
console.log('Canonical portal assets synchronized.');

