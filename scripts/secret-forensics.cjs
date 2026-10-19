const cp = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('=== PHASE A: SECRET FORENSICS SCANNER ===');

// Check git status
const status = cp.execSync('git status --porcelain', { encoding: 'utf8' });
console.log('[Git Status Uncommitted Modified Files]:');
console.log(status || 'Clean working tree');

// Check if extra.env or any .env is tracked in git
const trackedEnv = cp.execSync('git ls-files "*.env*" "extra.env"', { encoding: 'utf8' }).trim();
console.log('\n[Tracked .env files in git index]:', trackedEnv ? trackedEnv : 'NONE (PASS)');

// Check if extra.env ever appeared in commit history
const envHistory = cp.execSync('git log --all --full-history -- "extra.env" "*.env"', { encoding: 'utf8' }).trim();
console.log('\n[Commit history for extra.env or .env]:', envHistory ? 'FOUND COMMITS' : 'NONE (PASS)');

// Scan git history for secret patterns
const patterns = [
  're_[0-9a-zA-Z]{20,}',               // Resend API key pattern
  'cfsk_ma_[0-9a-zA-Z]{20,}',          // Cashfree Secret Key
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9', // Supabase JWT service role or anon key pattern
  'ghp_[0-9a-zA-Z]{30,}',              // GitHub personal access token
];

console.log('\n[Scanning git log history for leaked secret patterns]:');
let leakedCount = 0;
for (const p of patterns) {
  try {
    const res = cp.execSync(`git log -G "${p}" --oneline`, { encoding: 'utf8' }).trim();
    if (res) {
      console.log(`PATTERN MATCH (${p}):\n${res}`);
      leakedCount++;
    } else {
      console.log(`Pattern ${p}: CLEAN (0 commits)`);
    }
  } catch (err) {
    console.log(`Pattern ${p}: scan error or clean`);
  }
}

// Check current working tree for live secrets in code (excluding extra.env and node_modules)
console.log('\n[Scanning active codebase for hardcoded secrets]:');
try {
  const codeGrep = cp.execSync('git grep -E "(re_[0-9a-zA-Z]{24,}|cfsk_ma_[0-9a-zA-Z]{24,})" -- ":!extra.env" ":!*.log"', { encoding: 'utf8' }).trim();
  console.log(codeGrep ? `FOUND HARDCODED IN CODE:\n${codeGrep}` : 'CLEAN: No live provider keys hardcoded in tracked files');
} catch (e) {
  console.log('CLEAN: No live provider keys found in tracked code files');
}
