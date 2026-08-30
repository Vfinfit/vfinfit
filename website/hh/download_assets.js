import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';

const publicDir = path.resolve('./public');
const logoDir = path.join(publicDir, 'logo');
const stockDir = path.join(publicDir, 'stock');
const imagesDir = path.join(publicDir, 'images');

[publicDir, logoDir, stockDir, imagesDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const downloads = [
  { url: 'https://mrfinfit.in/logo/logo.svg', dest: path.join(logoDir, 'logo.svg') },
  { url: 'https://mrfinfit.in/stock/person.png', dest: path.join(stockDir, 'person.png') },
  { url: 'https://mrfinfit.in/favicon.ico', dest: path.join(publicDir, 'favicon.ico') },
  { url: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=2000&auto=format&fit=crop', dest: path.join(imagesDir, 'hero-bg.jpg') },
  { url: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&q=80&w=2000', dest: path.join(imagesDir, 'team-working.jpg') },
  { url: 'https://images.unsplash.com/photo-1554224154-26032ffc0d07?q=80&w=1126&auto=format&fit=crop', dest: path.join(imagesDir, 'itr-filing.jpg') },
];

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const client = url.startsWith('https') ? https : http;

    client.get(url, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        return downloadFile(response.headers.location, dest).then(resolve).catch(reject);
      }
      if (response.statusCode !== 200) {
        console.error(`Failed to download ${url}: Status Code ${response.statusCode}`);
        file.close();
        fs.unlinkSync(dest);
        return resolve(false);
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close(() => {
          console.log(`Downloaded: ${path.relative(publicDir, dest)}`);
          resolve(true);
        });
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      console.error(`Error downloading ${url}:`, err.message);
      resolve(false);
    });
  });
}

async function run() {
  console.log('Downloading all website assets...');
  for (const item of downloads) {
    await downloadFile(item.url, item.dest);
  }
  console.log('All assets downloaded successfully!');
}

run();
