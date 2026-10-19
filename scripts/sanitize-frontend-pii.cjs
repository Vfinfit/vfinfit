const fs = require('fs');
const path = require('path');

const replacements = [
  { from: /pinamkumari141973@gmail\.com/g, to: 'client.demo1@finfit.in' },
  { from: /singh\.variz31@gmail\.com/g, to: 'client.demo2@finfit.in' },
  { from: /petalslittle00@gmail\.com/g, to: 'client.demo3@finfit.in' },
  { from: /24bcs10978@gmail\.com/g, to: 'client.demo4@finfit.in' },
  { from: /ease\.aitomation\.ai@gmail\.com/g, to: 'client.demo5@finfit.in' },
  { from: /varizsingh31@gmail\.com/g, to: 'client.demo6@finfit.in' },
  { from: /\+91 9905358031/g, to: '+91 9800000001' },
  { from: /\+91 9905358035/g, to: '+91 9800000002' },
  { from: /\+91 9905358036/g, to: '+91 9800000003' },
  { from: /990535803100/g, to: '000000000001' },
  { from: /PKUMA1419P/g, to: 'ABCDE1234F' },
  { from: /VSING3131V/g, to: 'FGHIJ5678K' },
  { from: /Aadhaar_Poonam_Kumari\.pdf/g, to: 'Aadhaar_Client_01.pdf' },
  { from: /PAN_Poonam_Kumari\.pdf/g, to: 'PAN_Client_01.pdf' },
  { from: /PAN_Variz_Singh\.pdf/g, to: 'PAN_Client_02.pdf' },
  { from: /aadhaar_poonam\.pdf/g, to: 'aadhaar_client_01.pdf' },
  { from: /pan_poonam\.pdf/g, to: 'pan_client_01.pdf' },
  { from: /pan_variz\.pdf/g, to: 'pan_client_02.pdf' },
  { from: /"Poonam Kumari"/g, to: '"Demo Client 1"' },
  { from: /"Variz Singh"/g, to: '"Demo Client 2"' },
  { from: /"Variz Singh Direct"/g, to: '"Demo Client 6"' },
];

function sanitizeFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let count = 0;
  for (const { from, to } of replacements) {
    const matches = content.match(from);
    if (matches) {
      count += matches.length;
      content = content.replace(from, to);
    }
  }
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Sanitized ${count} PII occurrences in ${filePath}`);
}

const files = [
  path.join(__dirname, '..', 'js', 'api.js'),
  path.join(__dirname, '..', 'js', 'app.js'),
  path.join(__dirname, '..', 'dashboard', 'js', 'api.js'),
  path.join(__dirname, '..', 'dashboard', 'js', 'app.js'),
  path.join(__dirname, '..', 'website', 'public', 'js', 'api.js'),
  path.join(__dirname, '..', 'website', 'public', 'js', 'app.js'),
];

files.forEach(sanitizeFile);

// Also sync the app.js realtime subscription fix from js/app.js to mirrors
const appJsSource = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
fs.writeFileSync(path.join(__dirname, '..', 'dashboard', 'js', 'app.js'), appJsSource, 'utf8');
fs.writeFileSync(path.join(__dirname, '..', 'website', 'public', 'js', 'app.js'), appJsSource, 'utf8');
console.log('Synchronized app.js to dashboard/ and website/public/');
