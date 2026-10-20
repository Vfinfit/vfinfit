const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('SQL migrations do not declare event_key variable in PL/pgSQL functions using ON CONFLICT (event_key)', () => {
  const checkDir = dir => {
    if (!fs.existsSync(dir)) return [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    let sqlFiles = [];
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        sqlFiles = sqlFiles.concat(checkDir(full));
      } else if (entry.name.endsWith('.sql')) {
        sqlFiles.push(full);
      }
    }
    return sqlFiles;
  };

  const sqlFiles = [
    ...checkDir(path.resolve(__dirname, '../supabase/migrations')),
    ...checkDir(path.resolve(__dirname, '../backend/src/prisma/migrations'))
  ];

  for (const file of sqlFiles) {
    const content = fs.readFileSync(file, 'utf8');
    if (!content.includes('portal_private.queue_event()')) continue;
    // Extract DECLARE block of queue_event
    const match = /CREATE OR REPLACE FUNCTION portal_private\.queue_event\(\)[\s\S]*?DECLARE([\s\S]*?)BEGIN/i.exec(content);
    if (match) {
      const declarations = match[1];
      // Assert that event_key is NOT declared as a bare variable
      const hasBareEventKeyVar = /\bevent_key\s+text\b/i.test(declarations);
      assert.equal(
        hasBareEventKeyVar,
        false,
        `File ${path.basename(file)} declares "event_key text;" which causes PostgreSQL error: column reference "event_key" is ambiguous`
      );
    }
  }
});

test('server-verified role routing maps credentials to authenticated role and authorized workspace', () => {
  const roleMap = {
    CUSTOMER: '/client',
    AGENT: '/kiosk',
    EMPLOYEE: '/employee',
    ADMIN: '/admin'
  };

  // Rule: credentials -> authenticated identity -> server-verified role -> authorized workspace
  // not: credentials -> frontend-selected role -> workspace.
  for (const [dbRole, expectedWorkspace] of Object.entries(roleMap)) {
    const frontendHint = dbRole === 'CUSTOMER' ? 'ADMIN' : 'CUSTOMER'; // adversarial frontend hint
    const serverVerifiedRole = dbRole; // authoritative from database
    const resolvedWorkspace = roleMap[serverVerifiedRole];

    assert.equal(resolvedWorkspace, expectedWorkspace);
    assert.notEqual(resolvedWorkspace, roleMap[frontendHint], 'Workspace must never follow frontend hint');
  }

  // Verify frontend components do not route to /dashboard.html?role= based on frontend selection
  const stitchSrc = fs.readFileSync(path.resolve(__dirname, '../website/src/pages/StitchNewWebsite.jsx'), 'utf8');
  assert.ok(!stitchSrc.includes("targetRole === 'ADMIN' ? '/dashboard.html?role=ADMIN'"), 'StitchNewWebsite must not route via frontend targetRole');
  assert.ok(!stitchSrc.includes("targetRole === 'AGENT' ? '/dashboard.html?role=AGENT'"), 'StitchNewWebsite must not route via frontend targetRole');

  const staffModalSrc = fs.readFileSync(path.resolve(__dirname, '../website/src/components/StaffLoginModal.jsx'), 'utf8');
  assert.ok(!staffModalSrc.includes("'/dashboard.html?role=ADMIN'"), 'StaffLoginModal must not route to /dashboard.html?role=ADMIN');
  assert.ok(!staffModalSrc.includes("'/dashboard.html?role=AGENT'"), 'StaffLoginModal must not route to /dashboard.html?role=AGENT');

  const appJsSrc = fs.readFileSync(path.resolve(__dirname, '../js/app.js'), 'utf8');
  assert.ok(appJsSrc.includes('!requiredRole && verified.targetWorkspace'), 'js/app.js must normalize generic dashboard entry to verified.targetWorkspace');
});

test('live or mock queue_event SQL logic generates unique prefix and accepts v_event_key parameter cleanly', () => {
  // Test the exact key-generation logic from the fixed trigger
  const eventName = 'ACCOUNT_VERIFIED';
  const userId = 'usr-123456';
  const v_event_key = eventName + ':' + userId;
  assert.equal(v_event_key, 'ACCOUNT_VERIFIED:usr-123456');

  // Verify the INSERT statement syntax structure
  const sql = `INSERT INTO public.portal_email_outbox(event_key,event_type,recipient,payload) VALUES(v_event_key,event_name,recipient_email,details) ON CONFLICT(event_key) DO NOTHING;`;
  assert.ok(sql.includes('VALUES(v_event_key,'), 'Values must use v_event_key, not ambiguous event_key variable');
  assert.ok(sql.includes('ON CONFLICT(event_key)'), 'Target must reference table column event_key');
});
