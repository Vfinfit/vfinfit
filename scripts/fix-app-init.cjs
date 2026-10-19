const fs = require('fs');
const path = require('path');

const appJsPath = path.join(__dirname, '..', 'js', 'app.js');
let code = fs.readFileSync(appJsPath, 'utf8');

// Normalize to \n first
const isCRLF = code.includes('\r\n');
let normalized = code.replace(/\r\n/g, '\n');

const targetBlock = `if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    FinfitApp.init();
  });
} else {
  FinfitApp.init();
}\n\n`;

if (!normalized.includes(targetBlock)) {
  console.error("Target block not found");
  process.exit(1);
}

normalized = normalized.replace(targetBlock, "");

const anchor = "window.FinfitApp = FinfitApp;\n";
if (!normalized.includes(anchor)) {
  console.error("Anchor not found");
  process.exit(1);
}

const appendBlock = `window.FinfitApp = FinfitApp;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    FinfitApp.init();
  });
} else {
  FinfitApp.init();
}
`;

normalized = normalized.replace(anchor, appendBlock);

if (isCRLF) {
  normalized = normalized.replace(/\n/g, '\r\n');
}

fs.writeFileSync(appJsPath, normalized, 'utf8');
console.log("Successfully fixed initialization order in js/app.js!");
