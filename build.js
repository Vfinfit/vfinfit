const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Building Vfinfit Trust Platform...');

// Build the Vfinfit Trust Platform website (website/hh/)
execSync('npm --prefix website/hh install && npm --prefix website/hh run build', { stdio: 'inherit' });

const distDir = path.join(__dirname, 'website', 'hh', 'dist');

// Ensure supporting folders exist in dist
['assets', 'css', 'js'].forEach(dir => {
  const d = path.join(distDir, dir);
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
});

// Copy dashboard.html and its dependencies into dist
// so /dashboard is served from the same deployment
const filesToCopy = ['dashboard.html', 'mobile.html', 'mobile-preview.html', 'vfinfit-release.apk', 'invoice-generator.html', 'manifest.json', 'logo.jpg', 'logo.png', 'logo_mark.png', 'logo_cropped.png', 'favicon.ico'];
filesToCopy.forEach(file => {
  if (fs.existsSync(file)) {
    fs.copyFileSync(file, path.join(distDir, file));
    console.log(`Copied ${file} -> website/hh/dist/${file}`);
  }
});

// Copy logo.jpg to assets folder in dist (dashboard references /assets/logo.jpg)
if (fs.existsSync('logo.jpg')) {
  fs.copyFileSync('logo.jpg', path.join(distDir, 'assets', 'logo.jpg'));
  fs.copyFileSync('logo.jpg', path.join(distDir, 'assets', 'vfinfit-logo.jpg'));
  console.log('Copied logo.jpg -> website/hh/dist/assets/');
}

// Copy dashboard CSS and JS (css/styles.css, js/*.js) into dist
// so dashboard.html can reference them at /css/styles.css and /js/*.js
['js', 'css'].forEach(dir => {
  if (fs.existsSync(dir)) {
    fs.cpSync(dir, path.join(distDir, dir), { recursive: true });
    console.log(`Copied ${dir}/ -> website/hh/dist/${dir}/`);
  }
});

console.log('\nVfinfit build ready in website/hh/dist!');
console.log('  www.vfinfit.com        -> Vfinfit Trust Platform (index.html)');
console.log('  www.vfinfit.com/dashboard -> Business Compliance Dashboard');
