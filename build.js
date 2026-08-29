const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Building Vfinfit website...');
execSync('npm --prefix website install && npm --prefix website run build', { stdio: 'inherit' });

const distDir = path.join(__dirname, 'website', 'dist');

// Ensure assets folder exists in dist
const assetsDistDir = path.join(distDir, 'assets');
if (!fs.existsSync(assetsDistDir)) {
  fs.mkdirSync(assetsDistDir, { recursive: true });
}

// Ensure css folder exists in dist
const cssDistDir = path.join(distDir, 'css');
if (!fs.existsSync(cssDistDir)) {
  fs.mkdirSync(cssDistDir, { recursive: true });
}

// Copy single files to dist root
const filesToCopy = ['dashboard.html', 'mobile.html', 'try.html', 'manifest.json', 'logo.jpg', 'logo.png'];
filesToCopy.forEach(file => {
  if (fs.existsSync(file)) {
    fs.copyFileSync(file, path.join(distDir, file));
    console.log(`Copied ${file} -> website/dist/${file}`);
  }
});

// Copy try.html to index.html as the primary website homepage
if (fs.existsSync('try.html')) {
  fs.copyFileSync('try.html', path.join(distDir, 'index.html'));
  console.log('Copied try.html -> website/dist/index.html');
}

// Copy styles.css to root dist and css/dist
if (fs.existsSync(path.join('css', 'styles.css'))) {
  fs.copyFileSync(path.join('css', 'styles.css'), path.join(distDir, 'styles.css'));
  fs.copyFileSync(path.join('css', 'styles.css'), path.join(cssDistDir, 'styles.css'));
  console.log('Copied styles.css to website/dist/styles.css and website/dist/css/styles.css');
}

// Copy logo.jpg to assets folder in dist
if (fs.existsSync('logo.jpg')) {
  fs.copyFileSync('logo.jpg', path.join(assetsDistDir, 'logo.jpg'));
  fs.copyFileSync('logo.jpg', path.join(assetsDistDir, 'vfinfit-logo.jpg'));
  console.log('Copied logo.jpg -> website/dist/assets/logo.jpg and vfinfit-logo.jpg');
}

// Copy js and css asset folders to dist
['js', 'css'].forEach(dir => {
  if (fs.existsSync(dir)) {
    fs.cpSync(dir, path.join(distDir, dir), { recursive: true });
    console.log(`Copied ${dir} -> website/dist/${dir}`);
  }
});

console.log('Vfinfit build ready in website/dist!');
