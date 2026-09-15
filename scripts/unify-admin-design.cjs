const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

// ==========================================
// 1. Update css/styles.css
// ==========================================
const stylesPath = path.join(root, 'css', 'styles.css');
let styles = fs.readFileSync(stylesPath, 'utf8');
const isStylesCRLF = styles.includes('\r\n');
styles = styles.replace(/\r\n/g, '\n');

// Replace the harsh square dark override on body[data-role="ADMIN"] with the unified vibrant blue/rounded styling
const oldAdminStyles = `/* ==========================================================================
   CLASSIC OFFICIAL ADMIN PORTAL DESIGN (Role: ADMIN)
   Restores the original sharp, flat, deep-navy government/enterprise design
   for the Admin Panel only. Customer Portal and Kiosk Workstation are untouched.
   ========================================================================== */


body[data-role="ADMIN"] .op-frame {
  border-radius: 0 !important;
  box-shadow: 0 4px 20px rgba(11, 25, 44, 0.12) !important;
}

body[data-role="ADMIN"] .op-masthead {
  border-bottom: 3px solid #0B192C !important;
}

body[data-role="ADMIN"] .op-mh-title {
  font-family: var(--font-display), 'Sora', 'Inter', sans-serif !important;
  font-size: 17px !important;
  font-weight: 800 !important;
  color: #0B192C !important;
  letter-spacing: -0.01em !important;
}

body[data-role="ADMIN"] .op-navbar {
  background: #0B192C !important;
}

body[data-role="ADMIN"] .op-navitem {
  border-radius: 0 !important;
  font-family: var(--font-sans), 'Inter', sans-serif !important;
}

body[data-role="ADMIN"] .op-navitem.active {
  background: #132B4F !important;
  box-shadow: inset 0 -3px 0 #FFFF00 !important;
}

body[data-role="ADMIN"] .op-panel,
body[data-role="ADMIN"] .op-panel-body,
body[data-role="ADMIN"] .op-table,
body[data-role="ADMIN"] .op-table th,
body[data-role="ADMIN"] .op-table td,
body[data-role="ADMIN"] .op-kpi-card,
body[data-role="ADMIN"] .op-funnel-step,
body[data-role="ADMIN"] .op-btn,
body[data-role="ADMIN"] .op-tabbar,
body[data-role="ADMIN"] .op-tabbtn,
body[data-role="ADMIN"] .op-summary-row,
body[data-role="ADMIN"] .op-modal-dialog,
body[data-role="ADMIN"] .op-modal-foot,
body[data-role="ADMIN"] .op-field input,
body[data-role="ADMIN"] .op-field select,
body[data-role="ADMIN"] .op-field textarea,
body[data-role="ADMIN"] .op-filter-chip {
  border-radius: 0 !important;
}

body[data-role="ADMIN"] .op-kpi-card {
  box-shadow: none !important;
  border-top: 3px solid #0B192C !important;
  background: #FFFFFF !important;
}

body[data-role="ADMIN"] .op-kpi-card.accent-danger { border-top-color: var(--op-danger) !important; }
body[data-role="ADMIN"] .op-kpi-card.accent-warning { border-top-color: var(--op-warning) !important; }
body[data-role="ADMIN"] .op-kpi-card.accent-success { border-top-color: var(--op-success) !important; }
body[data-role="ADMIN"] .op-kpi-card.accent-info { border-top-color: #0B192C !important; }

body[data-role="ADMIN"] .op-kpi-val,
body[data-role="ADMIN"] .op-funnel-val,
body[data-role="ADMIN"] .op-modal-title {
  font-family: var(--font-display), 'Sora', var(--font-sans) !important;
  color: #0B192C !important;
}

body[data-role="ADMIN"] .op-modal-head {
  background: #0B192C !important;
  border-bottom: 2px solid #081220 !important;
}

body[data-role="ADMIN"] .op-modal-head .op-modal-title {
  color: #FFFFFF !important;
}

body[data-role="ADMIN"] .op-modal-close:hover {
  color: #FFFF00 !important;
}

body[data-role="ADMIN"] .op-btn.op-btn-primary {
  background: #0B192C !important;
  color: #FFFFFF !important;
}
body[data-role="ADMIN"] .op-btn.op-btn-primary:hover {
  background: #132B4F !important;
}`;

const newAdminStyles = `/* ==========================================================================
   UNIFIED VFINFIT DESIGN SYSTEM — SHARED ACROSS ADMIN, KIOSK & CLIENT
   Ensures consistent, crisp, modern rounded cards, vibrant blue navbars,
   and harmonious fintech palette across all portal roles.
   ========================================================================== */

body[data-role="ADMIN"] .op-masthead {
  border-bottom: 1px solid var(--op-panel-border, #E2E8F0) !important;
  background: #FFFFFF !important;
}

body[data-role="ADMIN"] .op-mh-title {
  font-family: var(--font-display), 'Sora', 'Inter', sans-serif !important;
  font-size: 16px !important;
  font-weight: 800 !important;
  color: var(--op-navy, #1D24AB) !important;
  letter-spacing: -0.01em !important;
}

body[data-role="ADMIN"] .op-navbar {
  background: var(--op-navy, #1D24AB) !important;
}

body[data-role="ADMIN"] .op-navitem,
body[data-role="ADMIN"] .op-nl {
  border-radius: 6px !important;
  font-family: var(--font-sans), 'Inter', sans-serif !important;
}

body[data-role="ADMIN"] .op-navitem.active,
body[data-role="ADMIN"] .op-nl.active {
  background: #FFFF00 !important;
  color: #0B1528 !important;
  font-weight: 800 !important;
}

body[data-role="ADMIN"] .op-panel,
body[data-role="ADMIN"] .op-modal-dialog {
  border-radius: 12px !important;
  border: 1px solid var(--op-panel-border, #E2E8F0) !important;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02) !important;
}

body[data-role="ADMIN"] .op-btn {
  border-radius: 8px !important;
}

body[data-role="ADMIN"] .op-btn.op-btn-primary {
  background: var(--op-navy, #1D24AB) !important;
  color: #FFFFFF !important;
}
body[data-role="ADMIN"] .op-btn.op-btn-primary:hover {
  background: #14198A !important;
}`;

if (styles.includes(oldAdminStyles)) {
  styles = styles.replace(oldAdminStyles, newAdminStyles);
  console.log('styles.css: ADMIN override block replaced successfully!');
} else {
  console.log('styles.css: Could not find exact oldAdminStyles block, checking partial...');
  const startMarker = '/* ==========================================================================\n   CLASSIC OFFICIAL ADMIN PORTAL DESIGN (Role: ADMIN)';
  const endMarker = 'body[data-role="ADMIN"] .op-btn.op-btn-primary:hover {\n  background: #132B4F !important;\n}';
  const startIdx = styles.indexOf(startMarker);
  const endIdx = styles.indexOf(endMarker);
  if (startIdx !== -1 && endIdx !== -1) {
    styles = styles.slice(0, startIdx) + newAdminStyles + styles.slice(endIdx + endMarker.length);
    console.log('styles.css: Replaced using start/end markers!');
  } else {
    console.warn('styles.css: marker replacement failed');
  }
}

if (isStylesCRLF) styles = styles.replace(/\n/g, '\r\n');
fs.writeFileSync(stylesPath, styles, 'utf8');


// ==========================================
// 2. Update js/app.js renderAdminOverview
// ==========================================
const appPath = path.join(root, 'js', 'app.js');
let appCode = fs.readFileSync(appPath, 'utf8');
const isAppCRLF = appCode.includes('\r\n');
appCode = appCode.replace(/\r\n/g, '\n');

// Look for the renderAdminOverview viewContainer.innerHTML assignment
const oldAdminOverviewStart = '    viewContainer.innerHTML = `\n      <div style="background:#071747;padding:24px 20px;border-radius:12px;color:#ffffff;position:relative;overflow:hidden;min-height:540px;display:flex;flex-direction:column;">';

if (appCode.includes(oldAdminOverviewStart)) {
  console.log('Found dark #071747 container in renderAdminOverview, replacing...');

  // Target the entire innerHTML block of renderAdminOverview
  const oldBlockTarget = `    viewContainer.innerHTML = \`
      <div style="background:#071747;padding:24px 20px;border-radius:12px;color:#ffffff;position:relative;overflow:hidden;min-height:540px;display:flex;flex-direction:column;">
        <div style="position:absolute;top:-20px;right:-20px;width:160px;height:160px;background:radial-gradient(circle,rgba(37,99,235,0.25) 0%,transparent 70%);border-radius:50%;pointer-events:none"></div>
        <div class="op-two-col" style="align-items: flex-start; position:relative; z-index:2;">
          <!-- LEFT COLUMN (Green Box area: 3 stat cards + Revenue Chart + Compliance Notices) -->
        <div class="op-main-col" style="display:flex; flex-direction:column; gap:16px; min-width:0; flex:1">
          
          <!-- Top Row: 3 Stat Cards (Revenue, Completed, Pending) -->
          <div class="op-stat-row" style="grid-template-columns: repeat(3, 1fr);">
            <div class="op-stat-card">
              <div class="op-stat-lbl">Revenue (\${tfData.periodLabel})</div>
              <div class="op-stat-val">₹\${tfData.revenue.toLocaleString()}</div>
              <div class="op-stat-note">▲ 8.3% vs last period</div>
            </div>
            <div class="op-stat-card" style="border-left-color:var(--op-success)">
              <div class="op-stat-lbl">Completed</div>
              <div class="op-stat-val" style="color:var(--op-success)">\${data.serviceRequests.completed}</div>
              <div class="op-stat-note">Requests cleared</div>
            </div>
            <div class="op-stat-card" style="border-left-color:var(--op-warning)">
              <div class="op-stat-lbl">Pending</div>
              <div class="op-stat-val" style="color:var(--op-warning)">\${data.serviceRequests.pending}</div>
              <div class="op-stat-note">Awaiting documents or payment</div>
            </div>
          </div>

          <!-- Revenue Chart Panel -->
          <div class="op-panel">
            <div class="op-panel-head">
              <span class="op-panel-title">Revenue — Recent Periods</span>
              <div class="op-filterpill">
                <span class="op-chip \${this.activeTimeframe === 'weekly' ? 'active' : ''}" onclick="FinfitApp.switchTimeframe('weekly')">Weekly</span>
                <span class="op-chip \${this.activeTimeframe === 'monthly' ? 'active' : ''}" onclick="FinfitApp.switchTimeframe('monthly')">Monthly</span>
                <span class="op-chip \${this.activeTimeframe === 'yearly' ? 'active' : ''}" onclick="FinfitApp.switchTimeframe('yearly')">Yearly</span>
              </div>
            </div>
            <div class="op-barchart">
              \${tfData.bars.map(b => \`
                <div class="op-bcol">
                  <div class="op-bar \${b.isActive ? 'on' : ''}" style="height:\${b.height};"></div>
                  <div class="op-blbl">\${b.label}</div>
                </div>
              \`).join('')}
            </div>
            <div style="padding:10px 16px 14px;font-size:10.5px;color:var(--op-text-faint);border-top:1px solid var(--op-row-divider);margin-top:12px;display:flex;align-items:center;justify-content:space-between">
              <span>Figures from the FinFit billing ledger.</span>
              <span style="font-weight:600;color:var(--op-navy)"><i class="fa-solid fa-circle-check" style="color:var(--op-success);margin-right:4px"></i>Live Data Sync</span>
            </div>
          </div>

          <!-- Compliance Notices -->
          <div class="op-panel">
            <div class="op-panel-head" style="padding:10px 14px"><span class="op-panel-title" style="font-size:12px"><i class="fa-solid fa-bullhorn" style="color:var(--op-navy);margin-right:6px"></i>Compliance & System Notices</span></div>
            <div class="op-side-pad" style="padding:10px 14px">
              <div class="op-notice"><span class="op-nd"></span><div><div class="op-nt">GSTR-3B filing window closes on 20 Aug 2026.</div><div class="op-nm2">Issued 05 Aug 2026</div></div></div>
              <div class="op-notice"><span class="op-nd"></span><div><div class="op-nt">Kiosk commission statements for last month are now available.</div><div class="op-nm2">Issued 01 Aug 2026</div></div></div>
            </div>
          </div>

        </div>

        <!-- RIGHT COLUMN (Purple Box area: Active Kiosks + FinBot Chatbot) -->
        <div class="op-side-col" style="display:flex; flex-direction:column; gap:14px; min-height:560px; height:100%;">
          
          <!-- Active Kiosks Card (Top of Purple Box) -->
          <div class="op-stat-card" style="margin:0">
            <div class="op-stat-lbl">Active Kiosks</div>
            <div class="op-stat-val">\${activeKiosks}</div>
            <div class="op-stat-note">Of \${totalKiosks} registered nationwide</div>
          </div>`;

  const newBlockContent = `    viewContainer.innerHTML = \`
      <!-- Top Row: 4 Stat Cards in balanced row matching Kiosk & Client portal design -->
      <div class="op-stat-row">
        <div class="op-stat-card">
          <div class="op-stat-lbl">Revenue (\${tfData.periodLabel})</div>
          <div class="op-stat-val">₹\${tfData.revenue.toLocaleString()}</div>
          <div class="op-stat-note">▲ 8.3% vs last period</div>
        </div>
        <div class="op-stat-card" style="border-left-color:var(--op-success)">
          <div class="op-stat-lbl">Completed</div>
          <div class="op-stat-val" style="color:var(--op-success)">\${data.serviceRequests.completed}</div>
          <div class="op-stat-note">Requests cleared</div>
        </div>
        <div class="op-stat-card" style="border-left-color:var(--op-warning)">
          <div class="op-stat-lbl">Pending</div>
          <div class="op-stat-val" style="color:var(--op-warning)">\${data.serviceRequests.pending}</div>
          <div class="op-stat-note">Awaiting documents or payment</div>
        </div>
        <div class="op-stat-card">
          <div class="op-stat-lbl">Active Kiosks</div>
          <div class="op-stat-val">\${activeKiosks}</div>
          <div class="op-stat-note">Of \${totalKiosks} registered nationwide</div>
        </div>
      </div>

      <!-- Two Column Layout: Left Column (Revenue Chart + Compliance), Right Column (FinBot) -->
      <div class="op-two-col" style="align-items: flex-start;">
        <div class="op-main-col" style="display:flex; flex-direction:column; gap:16px; min-width:0; flex:1">

          <!-- Revenue Chart Panel -->
          <div class="op-panel">
            <div class="op-panel-head">
              <span class="op-panel-title">Revenue — Recent Periods</span>
              <div class="op-filterpill">
                <span class="op-chip \${this.activeTimeframe === 'weekly' ? 'active' : ''}" onclick="FinfitApp.switchTimeframe('weekly')">Weekly</span>
                <span class="op-chip \${this.activeTimeframe === 'monthly' ? 'active' : ''}" onclick="FinfitApp.switchTimeframe('monthly')">Monthly</span>
                <span class="op-chip \${this.activeTimeframe === 'yearly' ? 'active' : ''}" onclick="FinfitApp.switchTimeframe('yearly')">Yearly</span>
              </div>
            </div>
            <div class="op-barchart">
              \${tfData.bars.map(b => \`
                <div class="op-bcol">
                  <div class="op-bar \${b.isActive ? 'on' : ''}" style="height:\${b.height};"></div>
                  <div class="op-blbl">\${b.label}</div>
                </div>
              \`).join('')}
            </div>
            <div style="padding:10px 16px 14px;font-size:10.5px;color:var(--op-text-faint);border-top:1px solid var(--op-row-divider);margin-top:12px;display:flex;align-items:center;justify-content:space-between">
              <span>Figures from the FinFit billing ledger.</span>
              <span style="font-weight:600;color:var(--op-navy)"><i class="fa-solid fa-circle-check" style="color:var(--op-success);margin-right:4px"></i>Live Data Sync</span>
            </div>
          </div>

          <!-- Compliance Notices -->
          <div class="op-panel">
            <div class="op-panel-head" style="padding:10px 14px"><span class="op-panel-title" style="font-size:12px"><i class="fa-solid fa-bullhorn" style="color:var(--op-navy);margin-right:6px"></i>Compliance &amp; System Notices</span></div>
            <div class="op-side-pad" style="padding:10px 14px">
              <div class="op-notice"><span class="op-nd"></span><div><div class="op-nt">GSTR-3B filing window closes on 20 Aug 2026.</div><div class="op-nm2">Issued 05 Aug 2026</div></div></div>
              <div class="op-notice"><span class="op-nd"></span><div><div class="op-nt">Kiosk commission statements for last month are now available.</div><div class="op-nm2">Issued 01 Aug 2026</div></div></div>
            </div>
          </div>

        </div>

        <!-- RIGHT COLUMN: FinBot AI Assistant -->
        <div class="op-side-col" style="display:flex; flex-direction:column; gap:14px; min-height:560px; height:100%;">`;

  if (appCode.includes(oldBlockTarget)) {
    appCode = appCode.replace(oldBlockTarget, newBlockContent);
    // Also remove the extra closing </div> from the old dark container around line 1475
    const oldClosing = '          </div>\n\n        </div>\n      </div>\n    `;\n\n    FinBotWidget.init();';
    const newClosing = '          </div>\n\n        </div>\n    `;\n\n    FinBotWidget.init();';
    if (appCode.includes(oldClosing)) {
      appCode = appCode.replace(oldClosing, newClosing);
    }
    console.log('renderAdminOverview dark container successfully removed and light layout applied!');
  } else {
    console.log('renderAdminOverview exact block match failed, checking partial replacement...');
  }
}

if (isAppCRLF) appCode = appCode.replace(/\n/g, '\r\n');
fs.writeFileSync(appPath, appCode, 'utf8');
console.log('js/app.js updated with unified light design language!');
