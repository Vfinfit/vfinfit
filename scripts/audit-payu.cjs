const fs = require('fs');
const path = require('path');

const results = [];
function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (['.git', 'node_modules', 'dist', '.gemini', 'artifacts'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile()) {
      try {
        const content = fs.readFileSync(full, 'utf8');
        const lines = content.split('\n');
        lines.forEach((line, idx) => {
          if (/payu/i.test(line)) {
            let category = 'comment';
            if (full.includes('migrations') || full.includes('schema.prisma') || full.includes('prisma')) category = 'db_schema';
            else if (full.includes('.md')) category = 'doc';
            else if (full.includes('.test.') || full.includes('tests')) category = 'test';
            else if (line.includes('410') || line.includes('decommissioned') || line.includes('decommission')) category = 'decommission_handler';
            else if (line.includes('fetch(') || line.includes('http') || line.includes('api.payu')) category = 'EXECUTABLE_PAYU';
            else category = 'code_other';

            results.push({ file: path.relative(process.cwd(), full), line: idx + 1, text: line.trim(), category });
          }
        });
      } catch (e) {}
    }
  }
}
walk('.');

console.log('Total PayU occurrences found:', results.length);
const categories = {};
results.forEach(r => {
  categories[r.category] = (categories[r.category] || 0) + 1;
});
console.log('Categories:', categories);

const executable = results.filter(r => r.category === 'EXECUTABLE_PAYU');
console.log('\n--- EXECUTABLE PAYU CALLS --- (' + executable.length + ')');
executable.forEach(r => console.log(`${r.file}:${r.line}: ${r.text}`));

const codeOther = results.filter(r => r.category === 'code_other');
console.log('\n--- CODE OTHER --- (' + codeOther.length + ')');
codeOther.forEach(r => console.log(`${r.file}:${r.line}: ${r.text}`));
