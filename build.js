const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Building Vfinfit React website...');
execSync('npm --prefix website install && npm --prefix website run build', { stdio: 'inherit' });

const distDir = path.join(__dirname, 'website', 'dist');

// Copy dashboard.html, mobile.html, try.html, manifest.json to dist
const filesToCopy = ['dashboard.html', 'mobile.html', 'try.html', 'manifest.json', 'logo.jpg', 'logo.png'];
filesToCopy.forEach(file => {
  if (fs.existsSync(file)) {
    fs.copyFileSync(file, path.join(distDir, file));
    console.log(`Copied ${file} -> website/dist/${file}`);
  }
});

// Copy js and css asset folders to dist
['js', 'css'].forEach(dir => {
  if (fs.existsSync(dir)) {
    fs.cpSync(dir, path.join(distDir, dir), { recursive: true });
    console.log(`Copied ${dir} -> website/dist/${dir}`);
  }
});

console.log('Vfinfit React build ready in website/dist!');
