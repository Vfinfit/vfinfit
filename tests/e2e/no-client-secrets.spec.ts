import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';

/**
 * Guard against provider credentials reappearing in browser-served code.
 *
 * apps/web is deployed as static files, so anything committed there is
 * world-readable at its URL. A Resend API key and an MSG91 authkey were once
 * hardcoded in js/otp-service.js and served publicly for weeks; they have since
 * been moved to server-side environment variables on finfit-agent. This test is
 * what stops that from silently happening again — it fails the suite the moment
 * a key-shaped string lands in a client file, instead of the next person having
 * to notice it in a code review.
 *
 * Runs on the working tree, not the browser, so it holds regardless of BASE_URL.
 */

const WEB_ROOT = join(__dirname, '..', '..', 'apps', 'web');
const SCAN_EXTENSIONS = ['.js', '.html', '.json', '.ts', '.css'];
const SKIP_DIRS = new Set(['node_modules', '.vercel', 'assets', '.git']);

// Each pattern is a credential shape, not a specific leaked value — matching on
// the old literals alone would pass the moment someone pastes a different key.
const SECRET_PATTERNS: Array<{ name: string; re: RegExp }> = [
  { name: 'Resend API key', re: /\bre_[A-Za-z0-9]{8,}/ },
  { name: 'MSG91 authkey assignment', re: /msg91ApiKey\s*[:=]\s*["'][^"']{8,}["']/i },
  { name: 'Resend key assignment', re: /resendApiKey\s*[:=]\s*["'][^"']{8,}["']/i },
  { name: 'Supabase service_role key', re: /service_role/ },
  { name: 'OpenAI API key', re: /\bsk-[A-Za-z0-9_-]{20,}/ },
  { name: 'Groq API key', re: /\bgsk_[A-Za-z0-9]{20,}/ },
  { name: 'generic secret assignment', re: /\b(apiSecret|clientSecret|privateKey|SERVICE_KEY)\s*[:=]\s*["'][^"']{12,}["']/ },
];

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (SCAN_EXTENSIONS.some(e => entry.endsWith(e))) out.push(full);
  }
  return out;
}

test('no provider credentials are committed under apps/web', () => {
  const findings: string[] = [];

  for (const file of walk(WEB_ROOT)) {
    const text = readFileSync(file, 'utf8');
    const lines = text.split('\n');
    for (const { name, re } of SECRET_PATTERNS) {
      lines.forEach((line, i) => {
        // A pattern named inside a comment explaining the rule is not a leak.
        if (/^\s*(\/\/|\/\*|\*|<!--)/.test(line)) return;
        if (re.test(line)) {
          findings.push(`${relative(WEB_ROOT, file)}:${i + 1} — ${name}`);
        }
      });
    }
  }

  expect(findings, `Provider credentials must live in server-side env vars, never in apps/web:\n${findings.join('\n')}`).toEqual([]);
});

test('the Supabase key shipped to the browser is the anon key, not service_role', () => {
  const files = walk(WEB_ROOT).filter(f => f.endsWith('.html') || f.endsWith('.js'));
  const offenders: string[] = [];

  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    // Supabase JWTs are base64url; the role sits in the payload segment.
    for (const jwt of text.match(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/g) || []) {
      try {
        const payload = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64').toString('utf8'));
        if (payload.role && payload.role !== 'anon') {
          offenders.push(`${relative(WEB_ROOT, file)} — embeds a "${payload.role}" key`);
        }
      } catch { /* not a JWT we can read; the pattern scan above still covers it */ }
    }
  }

  expect(offenders, `Only the anon key is safe client-side — it is gated by RLS:\n${offenders.join('\n')}`).toEqual([]);
});
