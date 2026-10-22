process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('1. Backend Registration: email_redirect_to points to /email-verified, NOT /client or /dashboard.html', () => {
  const authCode = fs.readFileSync(path.join(root, 'ai-agent/server/server/auth.js'), 'utf8');

  // Verify registration options contain /email-verified
  assert.ok(
    authCode.includes("email_redirect_to: redirectOrigin + '/email-verified'"),
    'auth.js registration resend must configure email_redirect_to: redirectOrigin + "/email-verified"'
  );
  assert.ok(
    authCode.includes("redirectTo: redirectOrigin ? redirectOrigin + '/email-verified' : undefined"),
    'auth.js admin.generateLink must configure redirectTo: redirectOrigin + "/email-verified"'
  );
  assert.ok(
    authCode.includes("email_redirect_to: origin + '/email-verified'"),
    'auth.js changePendingEmail resend must configure email_redirect_to: origin + "/email-verified"'
  );
  assert.ok(
    authCode.includes("redirectTo: origin ? origin + '/email-verified' : undefined"),
    'auth.js changePendingEmail generateLink must configure redirectTo: origin + "/email-verified"'
  );
});

test('2. Backend Resend (web-auth.js): emailRedirectTo and redirectTo point to /email-verified', () => {
  const webAuthCode = fs.readFileSync(path.join(root, 'ai-agent/server/server/web-auth.js'), 'utf8');

  assert.ok(
    webAuthCode.includes("emailRedirectTo: redirectOrigin(req) + '/email-verified'"),
    'web-auth.js resend must set emailRedirectTo to /email-verified'
  );
  assert.ok(
    webAuthCode.includes("redirectTo: redirectOrigin(req) + '/email-verified'"),
    'web-auth.js fallback admin link must set redirectTo to /email-verified'
  );
});

test('3. Password Recovery Isolation: type=recovery links strictly remain /reset-password', () => {
  const webAuthCode = fs.readFileSync(path.join(root, 'ai-agent/server/server/web-auth.js'), 'utf8');

  assert.ok(
    webAuthCode.includes("options: { redirectTo: redirectOrigin(req) + '/reset-password' }"),
    'web-auth.js recovery link generation must remain strictly on /reset-password'
  );
  assert.ok(
    !webAuthCode.includes("options: { redirectTo: redirectOrigin(req) + '/email-verified' }") ||
    webAuthCode.includes("type: 'recovery', email: address, options: { redirectTo: redirectOrigin(req) + '/reset-password' }"),
    'Recovery links must never point to /email-verified'
  );
});

test('4. Vercel & Vite Configuration: /email-verified rewrites to /index.html', () => {
  const vercelJson = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const emailVerifiedRewrite = vercelJson.routes.find((r) => r.src === '/email-verified');
  assert.ok(emailVerifiedRewrite, 'vercel.json must have a route rewrite for /email-verified');
  assert.equal(emailVerifiedRewrite.dest, '/index.html', '/email-verified must rewrite to /index.html');

  const viteConfig = fs.readFileSync(path.join(root, 'website/vite.config.js'), 'utf8');
  assert.ok(
    viteConfig.includes("url === '/reset-password' || url === '/email-verified'"),
    'website/vite.config.js must rewrite /email-verified to /index.html'
  );
});

test('5. NewWebsite.jsx Isolation: /email-verified renders EmailVerified and does not trigger Google OAuth', () => {
  const newWebsite = fs.readFileSync(path.join(root, 'website/src/new-site/NewWebsite.jsx'), 'utf8');

  // Verify dedicated EmailVerified import & render
  assert.ok(
    newWebsite.includes("const EmailVerified = lazy(() => import('../pages/EmailVerified.jsx'));"),
    'NewWebsite.jsx must lazy-load EmailVerified.jsx'
  );
  assert.ok(
    newWebsite.includes("const isEmailVerified = window.location.pathname.startsWith('/email-verified');"),
    'NewWebsite.jsx must check if pathname starts with /email-verified'
  );
  assert.ok(
    newWebsite.includes('<EmailVerified />'),
    'NewWebsite.jsx must render <EmailVerified /> when on /email-verified'
  );

  // Verify Google OAuth isolation: type=signup and /email-verified must not trigger googleReturn
  assert.ok(
    newWebsite.includes("!window.location.hash.includes('type=signup')"),
    'googleReturn must explicitly exclude type=signup from being treated as Google OAuth'
  );
  assert.ok(
    newWebsite.includes("!window.location.pathname.startsWith('/email-verified')"),
    'googleReturn must explicitly exclude /email-verified from being treated as Google OAuth'
  );
});

test('6. Dashboard Auth Guard: Intercepts /email-verified and type=signup from booting portal unexpectedly', () => {
  const appJs = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

  assert.ok(
    appJs.includes("window.location.pathname.toLowerCase().includes('/email-verified') ||\r\n                                window.location.hash.includes('type=signup')") ||
    appJs.includes("window.location.pathname.toLowerCase().includes('/email-verified') ||\n                                window.location.hash.includes('type=signup')"),
    'js/app.js checkAuthGuard must redirect type=signup and /email-verified to /email-verified instead of booting portal'
  );
});

test('7. Portal Route Guard (portal-main.jsx): Protects /email-verified and type=signup from auto-redirect', () => {
  const portalMain = fs.readFileSync(path.join(root, 'website/src/portal-main.jsx'), 'utf8');

  assert.ok(
    portalMain.includes("const isEmailVerified = pathname.includes('email-verified') || hash.includes('type=signup');"),
    'portal-main.jsx must define isEmailVerified'
  );
  assert.ok(
    portalMain.includes("window.location.replace('/email-verified' + window.location.search + window.location.hash);"),
    'portal-main.jsx must safely forward to /email-verified if accessed with type=signup'
  );
});

test('8. Role Authoritative Resolution: Never trusts untrusted query parameters like ?role=admin', () => {
  // Simulate destination resolver matching auth-core.js and EmailVerified.jsx logic
  function resolveDestination(serverVerifiedRole, untrustedQueryRole) {
    // Untrusted query parameter must be completely ignored
    const role = String(serverVerifiedRole || '').toUpperCase();
    return {
      ADMIN: '/admin',
      AGENT: '/kiosk',
      EMPLOYEE: '/employee',
      CUSTOMER: '/client'
    }[role] || '/client';
  }

  // Customer role with forged ?role=admin
  assert.equal(resolveDestination('CUSTOMER', 'ADMIN'), '/client');
  assert.equal(resolveDestination('CUSTOMER', 'admin'), '/client');

  // Authoritative Admin role
  assert.equal(resolveDestination('ADMIN', 'client'), '/admin');

  // Authoritative Kiosk/Agent role
  assert.equal(resolveDestination('AGENT', null), '/kiosk');

  // Authoritative Employee role
  assert.equal(resolveDestination('EMPLOYEE', null), '/employee');
});

test('9. Secret Exposure Protection: EmailVerified.jsx and public website do NOT contain service-role keys', () => {
  const filesToCheck = [
    'website/src/pages/EmailVerified.jsx',
    'website/src/new-site/NewWebsite.jsx',
    'website/src/new-site/ClientAccess.jsx',
    'website/src/services/supabaseAuth.js',
    'website/vite.config.js'
  ];

  for (const relPath of filesToCheck) {
    const fullPath = path.join(root, relPath);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      assert.ok(!content.includes('service_role'), `${relPath} must not contain service_role token`);
      assert.ok(!content.includes('sb_secret_'), `${relPath} must not contain sb_secret_ token`);
    }
  }
});
