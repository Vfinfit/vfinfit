const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Building Vfinfit Trust Platform...');

// Build the Vfinfit Trust Platform website (website/)
execSync('npm --prefix website install && npm --prefix website run build', { stdio: 'inherit' });

const distDir = path.join(__dirname, 'website', 'dist');

// Ensure supporting folders exist in dist
['assets', 'css', 'js'].forEach(dir => {
  const d = path.join(distDir, dir);
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
});

// Helper function to resolve file from candidate locations
function resolveFile(filename) {
  const candidatePaths = [
    path.join(__dirname, filename),
    path.join(__dirname, 'dashboard', filename),
    path.join(__dirname, 'apps', 'mobile-web', filename),
    path.join(__dirname, 'apps', 'release', filename),
    path.join(__dirname, 'website', 'public', filename),
  ];
  for (const p of candidatePaths) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

// Copy dashboard, mobile, apk, and static assets into dist
const filesToCopy = [
  'dashboard.html',
  'mobile.html',
  'mobile-preview.html',
  'vfinfit-release.apk',
  'invoice-generator.html',
  'manifest.json',
  'logo.jpg',
  'logo.png',
  'favicon.ico',
  'vfinfit-logo-blue.png',
  'vfinfit-logo-white.png',
  'vfinfit-official-small-logo.png'
];

filesToCopy.forEach(file => {
  const src = resolveFile(file);
  if (src) {
    fs.copyFileSync(src, path.join(distDir, file));
    console.log(`Copied ${file} -> website/dist/${file}`);
  }
});

// Copy logo.jpg to assets folder in dist (dashboard references /assets/logo.jpg)
const logoSrc = resolveFile('logo.jpg');
if (logoSrc) {
  fs.copyFileSync(logoSrc, path.join(distDir, 'assets', 'logo.jpg'));
  fs.copyFileSync(logoSrc, path.join(distDir, 'assets', 'vfinfit-logo.jpg'));
  console.log('Copied logo.jpg -> website/dist/assets/');
}

// Copy dashboard CSS and JS (css/styles.css, js/*.js) into dist
const jsSrc = fs.existsSync(path.join(__dirname, 'dashboard', 'js'))
  ? path.join(__dirname, 'dashboard', 'js')
  : (fs.existsSync(path.join(__dirname, 'js')) ? path.join(__dirname, 'js') : null);

if (jsSrc) {
  fs.cpSync(jsSrc, path.join(distDir, 'js'), { recursive: true });
  console.log(`Copied js/ -> website/dist/js/`);
}

const cssSrc = fs.existsSync(path.join(__dirname, 'dashboard', 'css'))
  ? path.join(__dirname, 'dashboard', 'css')
  : (fs.existsSync(path.join(__dirname, 'css')) ? path.join(__dirname, 'css') : null);

if (cssSrc) {
  fs.cpSync(cssSrc, path.join(distDir, 'css'), { recursive: true });
  console.log(`Copied css/ -> website/dist/css/`);
}

console.log('\n✅ Vfinfit build ready in website/dist!');
console.log('  www.vfinfit.com            -> Vfinfit Trust Platform (index.html)');
console.log('  www.vfinfit.com/dashboard  -> Business Compliance Dashboard');
console.log('  www.vfinfit.com/mobile     -> PWA Mobile App');
