const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function generatePrdPdf() {
  const rootDir = path.resolve(__dirname, '..');
  const docsDir = path.join(rootDir, 'docs');
  fs.mkdirSync(docsDir, { recursive: true });

  const rootPdfPath = path.join(rootDir, 'vfinfit_prd.pdf');
  const docsPdfPath = path.join(docsDir, 'vfinfit_prd.pdf');
  const htmlPath = path.join(docsDir, 'vfinfit_prd.html');

  // Load logo images
  let logoBlueBase64 = '';
  const blueLogoPath = path.join(rootDir, 'website/public/vfinfit-logo-blue.png');
  if (fs.existsSync(blueLogoPath)) {
    logoBlueBase64 = `data:image/png;base64,${fs.readFileSync(blueLogoPath).toString('base64')}`;
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>vFINFIT — Product Requirements Document (PRD)</title>
<!-- Formal Corporate Typography: Plus Jakarta Sans for Headings, Inter for Body, IBM Plex Mono for Metadata/Financials -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
<style>
@page {
  size: A4 portrait;
  margin: 0;
}
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

:root {
  --brand-blue: #1D24AB;
  --brand-blue-deep: #0B1528;
  --brand-blue-navy: #13294B;
  --brand-blue-accent: #2563EB;
  --brand-blue-light: #F0F4FF;
  --brand-blue-border: #BFDBFE;
  --emerald: #059669;
  --emerald-light: #ECFDF5;
  --emerald-border: #A7F3D0;
  --slate-dark: #0F172A;
  --slate-text: #1E293B;
  --slate-muted: #64748B;
  --slate-subtle: #94A3B8;
  --slate-border: #E2E8F0;
  --bg-soft: #F8FAFC;
  --bg-card: #FFFFFF;
}

body {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  color: var(--slate-text);
  background: #CBD5E1;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.page {
  width: 210mm;
  height: 297mm;
  min-height: 297mm;
  max-height: 297mm;
  margin: 0 auto 20px auto;
  background: #FFFFFF;
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 16mm 18mm 14mm 18mm;
  box-shadow: 0 4px 24px rgba(0,0,0,0.06);
  page-break-after: always;
}

@media print {
  body {
    background: transparent;
  }
  .page {
    margin: 0;
    box-shadow: none;
    width: 210mm;
    height: 297mm;
    max-height: 297mm;
  }
}

/* Formal Header */
.doc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1.5px solid var(--slate-border);
  padding-bottom: 8px;
  margin-bottom: 12px;
}
.brand-lockup {
  display: flex;
  align-items: center;
  gap: 12px;
}
.brand-logo {
  height: 30px;
  width: auto;
  object-fit: contain;
}
.brand-name {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 16px;
  font-weight: 800;
  color: var(--brand-blue);
  letter-spacing: -0.3px;
  line-height: 1;
}
.brand-tagline {
  font-size: 8px;
  font-weight: 600;
  color: var(--slate-muted);
  text-transform: uppercase;
  letter-spacing: 0.8px;
  margin-top: 2px;
}
.doc-tag {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
}
.badge-prd {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 8.5px;
  font-weight: 700;
  color: var(--brand-blue);
  background: var(--brand-blue-light);
  border: 1px solid var(--brand-blue-border);
  padding: 2.5px 7px;
  border-radius: 4px;
  letter-spacing: 0.5px;
}
.confidential-tag {
  font-size: 7.5px;
  font-weight: 700;
  color: #DC2626;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* Formal Footer */
.doc-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid var(--slate-border);
  padding-top: 6px;
  margin-top: auto;
  font-size: 8px;
  color: var(--slate-muted);
  font-family: 'IBM Plex Mono', monospace;
}
.footer-left {
  display: flex;
  gap: 8px;
}
.footer-pill {
  background: var(--bg-soft);
  padding: 2px 6px;
  border-radius: 3px;
  border: 1px solid var(--slate-border);
}

/* Formal Typography */
h1 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 19px;
  font-weight: 800;
  color: var(--brand-blue-deep);
  line-height: 1.2;
  letter-spacing: -0.3px;
}
.doc-subhead {
  font-size: 10px;
  color: var(--slate-muted);
  line-height: 1.4;
  margin-top: 2px;
}
h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 12px;
  font-weight: 700;
  color: var(--brand-blue-navy);
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  gap: 6px;
  border-left: 3px solid var(--brand-blue-accent);
  padding-left: 7px;
  text-transform: uppercase;
  letter-spacing: 0.4px;
}
h3 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 10.5px;
  font-weight: 700;
  color: var(--slate-dark);
  margin-bottom: 3px;
}
p, li {
  font-size: 9px;
  line-height: 1.5;
  color: #334155;
}

/* Layout Containers */
.content-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex-grow: 1;
}

.grid-2col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.grid-3col {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 8px;
}
.grid-4col {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

/* Cards */
.card {
  background: var(--bg-card);
  border: 1px solid var(--slate-border);
  border-radius: 5px;
  padding: 10px 12px;
}
.card-soft {
  background: var(--bg-soft);
  border: 1px solid var(--slate-border);
  border-radius: 5px;
  padding: 9px 11px;
}
.card-highlight {
  background: linear-gradient(135deg, #F0F4FF 0%, #FFFFFF 100%);
  border: 1px solid var(--brand-blue-border);
  border-radius: 5px;
  padding: 10px 12px;
}

/* Formal Tables */
table.prd-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 8.5px;
}
table.prd-table th {
  background: var(--brand-blue-deep);
  color: #FFFFFF;
  text-align: left;
  padding: 6px 8px;
  font-weight: 600;
  font-family: 'Plus Jakarta Sans', sans-serif;
  letter-spacing: 0.2px;
}
table.prd-table th:first-child { border-top-left-radius: 4px; }
table.prd-table th:last-child { border-top-right-radius: 4px; }
table.prd-table td {
  padding: 6px 8px;
  border-bottom: 1px solid var(--slate-border);
  color: #334155;
  vertical-align: top;
  line-height: 1.45;
}
table.prd-table tr:nth-child(even) td {
  background: var(--bg-soft);
}

/* Metadata Grid */
.meta-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  background: var(--bg-soft);
  border: 1px solid var(--slate-border);
  border-radius: 5px;
  padding: 8px 10px;
}
.meta-item {
  display: flex;
  flex-direction: column;
}
.meta-label {
  font-size: 7.5px;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--slate-muted);
  letter-spacing: 0.5px;
  margin-bottom: 2px;
}
.meta-value {
  font-size: 8.5px;
  font-weight: 600;
  color: var(--slate-dark);
  font-family: 'IBM Plex Mono', monospace;
}

/* Problem vs Solution */
.problem-box {
  background: #FEF2F2;
  border-left: 3px solid #EF4444;
  border-radius: 4px;
  padding: 9px 11px;
}
.solution-box {
  background: var(--emerald-light);
  border-left: 3px solid var(--emerald);
  border-radius: 4px;
  padding: 9px 11px;
}

/* Persona Cards */
.persona-card {
  border: 1px solid var(--slate-border);
  border-radius: 5px;
  padding: 10px 11px;
  background: #FFFFFF;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.persona-header {
  display: flex;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid var(--slate-border);
  padding-bottom: 5px;
}
.persona-avatar {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 10px;
  color: #FFFFFF;
}
.persona-meta h4 {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--slate-dark);
  line-height: 1.1;
}
.persona-meta span {
  font-size: 7.5px;
  color: var(--slate-muted);
}
.persona-row {
  font-size: 8.5px;
  line-height: 1.4;
}
.persona-row strong {
  color: var(--brand-blue-deep);
  font-size: 7.5px;
  text-transform: uppercase;
  letter-spacing: 0.3px;
  display: block;
  margin-bottom: 1px;
}

/* Badges */
.badge-priority-p0 {
  background: #FEE2E2;
  color: #991B1B;
  border: 1px solid #FCA5A5;
  font-size: 7px;
  font-weight: 700;
  padding: 1.5px 5px;
  border-radius: 3px;
  font-family: 'IBM Plex Mono', monospace;
  white-space: nowrap;
}
.badge-priority-p1 {
  background: #FEF3C7;
  color: #92400E;
  border: 1px solid #FCD34D;
  font-size: 7px;
  font-weight: 700;
  padding: 1.5px 5px;
  border-radius: 3px;
  font-family: 'IBM Plex Mono', monospace;
  white-space: nowrap;
}
.badge-active {
  background: #D1FAE5;
  color: #065F46;
  border: 1px solid #6EE7B7;
  font-size: 7px;
  font-weight: 700;
  padding: 1.5px 5px;
  border-radius: 3px;
  white-space: nowrap;
}

/* Metric Pill */
.metric-box {
  background: #FFFFFF;
  border: 1px solid var(--brand-blue-border);
  border-radius: 5px;
  padding: 8px 10px;
  text-align: center;
}
.metric-number {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 16px;
  font-weight: 800;
  color: var(--brand-blue);
  line-height: 1.1;
}
.metric-label {
  font-size: 7.5px;
  font-weight: 600;
  color: var(--slate-muted);
  text-transform: uppercase;
  margin-top: 2px;
}

/* Timeline */
.roadmap-phase {
  border-left: 2px solid var(--brand-blue-accent);
  padding-left: 10px;
  position: relative;
  margin-bottom: 10px;
}
.roadmap-phase:last-child {
  margin-bottom: 0;
}
.roadmap-phase::before {
  content: '';
  position: absolute;
  left: -5px;
  top: 2px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--brand-blue);
  border: 2px solid #FFFFFF;
}
.phase-title {
  font-size: 9.5px;
  font-weight: 700;
  color: var(--slate-dark);
}
.phase-date {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 7.5px;
  color: var(--brand-blue-accent);
  font-weight: 600;
}
</style>
</head>
<body>

<!-- ========================================================================= -->
<!-- PAGE 1: DOCUMENT METADATA, EXECUTIVE SUMMARY & PROBLEM-SOLUTION          -->
<!-- ========================================================================= -->
<div class="page" id="page-1">
  <div class="doc-header">
    <div class="brand-lockup">
      ${logoBlueBase64 ? `<img src="${logoBlueBase64}" class="brand-logo" alt="vFINFIT">` : ''}
      <div>
        <div class="brand-name">vFINFIT</div>
        <div class="brand-tagline">Financial Fitness &amp; Tax Compliance Ecosystem</div>
      </div>
    </div>
    <div class="doc-tag">
      <span class="badge-prd">PRD · RELEASE v2.4.0</span>
      <span class="confidential-tag">INTERNAL &amp; STAKEHOLDER FORMAL SPECIFICATION</span>
    </div>
  </div>

  <div class="content-body">
    <div>
      <h1>Product Requirements Document (PRD)</h1>
      <div class="doc-subhead">
        Unified Operating Specification for Client Portal, Assisted Kiosks, Billing Engine &amp; AI Compliance Hub
      </div>
    </div>

    <!-- Metadata Section -->
    <div>
      <h2>1. Document Metadata &amp; Governance</h2>
      <div class="meta-grid">
        <div class="meta-item">
          <span class="meta-label">Project Title</span>
          <span class="meta-value">vFINFIT Core OS</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Document Version</span>
          <span class="meta-value">2.4.0 (Production)</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Product Lead</span>
          <span class="meta-value">Variz Singh</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Release Date</span>
          <span class="meta-value">September 2026</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Target Platforms</span>
          <span class="meta-value">Web, PWA, Android APK</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Jurisdiction</span>
          <span class="meta-value">India (All States)</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Production URL</span>
          <span class="meta-value">www.vfinfit.com</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Corporate Entity</span>
          <span class="meta-value">vFINFIT FinTech Pvt Ltd</span>
        </div>
      </div>
    </div>

    <!-- Key Stakeholders Table -->
    <div>
      <h2>2. Key Stakeholders &amp; Steering Committee</h2>
      <table class="prd-table">
        <thead>
          <tr>
            <th style="width: 25%;">Stakeholder Group</th>
            <th style="width: 25%;">Key Representatives</th>
            <th style="width: 50%;">Core Governance Responsibility</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Board &amp; Leadership</strong></td>
            <td>Executive Directors, CFO</td>
            <td>Overall company roadmap, unit economics, statutory compliance, and investor reporting.</td>
          </tr>
          <tr>
            <td><strong>Product &amp; Engineering</strong></td>
            <td>Variz Singh (Lead), Core Devs</td>
            <td>System architecture, Cashfree PG integration, 4-tier RBAC, mobile app, UI performance.</td>
          </tr>
          <tr>
            <td><strong>Compliance Operations</strong></td>
            <td>Lead Chartered Accountants (CAs), CS</td>
            <td>Tax filing accuracy, notice mitigation, SLA standards for ITR, GST, and corporate audits.</td>
          </tr>
          <tr>
            <td><strong>Franchise &amp; Kiosk Field</strong></td>
            <td>Regional Partners (Tier 2/3 Bihar)</td>
            <td>Assisted merchant intake, customer KYC verification, and local cash-to-digital facilitation.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Executive Summary -->
    <div>
      <h2>3. Executive Summary</h2>
      <div class="card-highlight">
        <p style="font-size: 9.5px; font-weight: 500; line-height: 1.55; color: var(--brand-blue-deep);">
          <strong>vFINFIT</strong> is a full-stack financial technology ecosystem engineered to make tax filing, GST compliance, accounting, and business advisory fast, transparent, and accessible across Bharat. By combining a direct-to-consumer client portal with localized rural assisted kiosks, automated billing via Cashfree, and conversational AI assistance ("Mr. Finfit"), vFINFIT eliminates bureaucratic opacity for 63M+ Indian micro-enterprises and individual taxpayers.
        </p>
      </div>
    </div>

    <!-- Problem vs Solution -->
    <div>
      <h2>4. Problem-Solution Framework</h2>
      <div class="grid-2col">
        <div class="problem-box">
          <h3 style="color: #B91C1C; margin-bottom: 5px;">The Core Problem in Bharat</h3>
          <ul style="padding-left: 14px; display: flex; flex-direction: column; gap: 4px;">
            <li><strong>Fragmented &amp; Opaque CAs:</strong> Independent tax consultants charge unpredictable fees with zero SLA tracking and manual paper chasing.</li>
            <li><strong>Bharat Digital Divide:</strong> Tier 2/3 shopkeepers and farmers cannot navigate complex English-only web software without local human assistance.</li>
            <li><strong>Notice Anxiety &amp; Penalties:</strong> Late GST-1/3B filings and miscalculated advance taxes lead to heavy statutory interest and bank account freezes.</li>
          </ul>
        </div>
        <div class="solution-box">
          <h3 style="color: #047857; margin-bottom: 5px;">The vFINFIT Strategic Solution</h3>
          <ul style="padding-left: 14px; display: flex; flex-direction: column; gap: 4px;">
            <li><strong>Hybrid Phygital Model:</strong> Self-serve web/mobile apps for digital natives plus assisted kiosk terminals for rural walk-in merchants.</li>
            <li><strong>Integrated Payment Gateway:</strong> Cashfree API for instant UPI (QR, PhonePe, GPay), Cards, and Net Banking with zero manual receipt chasing.</li>
            <li><strong>Guaranteed SLAs &amp; CA Verification:</strong> All applications vetted by certified tax professionals within strict 48–72 hour operational windows.</li>
          </ul>
        </div>
      </div>
    </div>
  </div>

  <div class="doc-footer">
    <div class="footer-left">
      <span class="footer-pill">vFINFIT Financial Technologies Pvt. Ltd.</span>
      <span class="footer-pill">CIN: U72900BR2025PTC070100</span>
    </div>
    <div>Page 1 of 5</div>
  </div>
</div>

<!-- ========================================================================= -->
<!-- PAGE 2: USER ARCHITECTURE & TARGET PERSONAS                               -->
<!-- ========================================================================= -->
<div class="page" id="page-2">
  <div class="doc-header">
    <div class="brand-lockup">
      ${logoBlueBase64 ? `<img src="${logoBlueBase64}" class="brand-logo" alt="vFINFIT">` : ''}
      <div>
        <div class="brand-name">vFINFIT</div>
        <div class="brand-tagline">Financial Fitness &amp; Tax Compliance Ecosystem</div>
      </div>
    </div>
    <div class="doc-tag">
      <span class="badge-prd">SECTION 2 · USER ARCHITECTURE</span>
      <span class="confidential-tag">TARGET AUDIENCE SPECIFICATION</span>
    </div>
  </div>

  <div class="content-body">
    <div>
      <h1>Target Market &amp; User Personas</h1>
      <div class="doc-subhead">
        Detailed analysis of primary customer segments, psychological triggers, operational needs, and tech preferences.
      </div>
    </div>

    <!-- Audience Segmentation Overview -->
    <div>
      <h2>1. User Segmentation Strategy</h2>
      <p style="margin-bottom: 6px;">
        vFINFIT divides its audience into four distinct cohorts to address the full spectrum of Indian tax compliance—from urban salaried gig workers seeking zero-effort ITR refunds, to regional retail traders who require structured bookkeeping, rural merchants needing physical assisted guidance, and internal operations staff managing regulatory compliance.
      </p>
    </div>

    <!-- 4 Detailed Persona Cards in 2x2 Grid -->
    <div>
      <h2>2. Detailed User Personas</h2>
      <div class="grid-2col" style="gap: 10px;">
        <!-- Persona 1 -->
        <div class="persona-card">
          <div class="persona-header">
            <div class="persona-avatar" style="background: #2563EB;">SP</div>
            <div class="persona-meta">
              <h4>Sunil Sharma · 29, Patna</h4>
              <span>Salaried IT Professional &amp; Freelance Consultant</span>
            </div>
          </div>
          <div class="persona-row">
            <strong>Core Needs &amp; Objectives</strong>
            Fast Form-16 upload, automated regime comparison (Old vs. New), maximization of HRA/80C tax deductions, and rapid refund tracking.
          </div>
          <div class="persona-row">
            <strong>Critical Pain Points</strong>
            Fear of automated IT Department notices; taking time off work to visit a physical CA office; complex filing jargon.
          </div>
          <div class="persona-row">
            <strong>Behavior &amp; Tech Preferences</strong>
            Mobile-first smartphone user; pays exclusively via UPI (GPay/PhonePe); expects immediate WhatsApp confirmation receipts.
          </div>
        </div>

        <!-- Persona 2 -->
        <div class="persona-card">
          <div class="persona-header">
            <div class="persona-avatar" style="background: #059669;">PG</div>
            <div class="persona-meta">
              <h4>Priya Gupta · 41, Muzaffarpur</h4>
              <span>Proprietor, Regional Wholesale Garments Distribution</span>
            </div>
          </div>
          <div class="persona-row">
            <strong>Core Needs &amp; Objectives</strong>
            Timely monthly GSTR-1 and GSTR-3B filings, annual GST audit reconciliation, supplier invoice generation, bookkeeping.
          </div>
          <div class="persona-row">
            <strong>Critical Pain Points</strong>
            Heavy daily late fines (₹50/day) on GST delays; supplier input tax credit (ITC) mismatches; lost physical bills.
          </div>
          <div class="persona-row">
            <strong>Behavior &amp; Tech Preferences</strong>
            Uses desktop web and WhatsApp; seeks predictable monthly billing with downloadable GST tax invoices for business expense.
          </div>
        </div>

        <!-- Persona 3 -->
        <div class="persona-card">
          <div class="persona-header">
            <div class="persona-avatar" style="background: #D97706;">RK</div>
            <div class="persona-meta">
              <h4>Ramesh Kumar · 34, Gaya</h4>
              <span>Village Franchise Partner &amp; Cyber Café Kiosk Operator</span>
            </div>
          </div>
          <div class="persona-row">
            <strong>Core Needs &amp; Objectives</strong>
            Assisted onboarding interface for walk-in shopkeepers, cash-to-digital facilitation, transparent commission tracking.
          </div>
          <div class="persona-row">
            <strong>Critical Pain Points</strong>
            Walk-in clients lack digital literacy and email accounts; high customer skepticism without branded physical trust tokens.
          </div>
          <div class="persona-row">
            <strong>Behavior &amp; Tech Preferences</strong>
            Operates Windows PC + document flatbed scanner; requires high-contrast assisted kiosk workspace with bulk lead logs.
          </div>
        </div>

        <!-- Persona 4 -->
        <div class="persona-card">
          <div class="persona-header">
            <div class="persona-avatar" style="background: #7C3AED;">AV</div>
            <div class="persona-meta">
              <h4>Ananya Verma · 38, Corporate Office</h4>
              <span>Super Administrator &amp; Chief Compliance Officer</span>
            </div>
          </div>
          <div class="persona-row">
            <strong>Core Needs &amp; Objectives</strong>
            360° visibility over daily filings, staff workload allocation, user impersonation for live support, revenue analytics.
          </div>
          <div class="persona-row">
            <strong>Critical Pain Points</strong>
            Operational bottlenecks when assigning unvetted tax documents; compliance exposure from untracked staff interactions.
          </div>
          <div class="persona-row">
            <strong>Behavior &amp; Tech Preferences</strong>
            Power desktop dual-monitor user; relies on role-based access control (RBAC), multi-factor auth (MFA), and audit trails.
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="doc-footer">
    <div class="footer-left">
      <span class="footer-pill">vFINFIT Financial Technologies Pvt. Ltd.</span>
      <span class="footer-pill">User Personas &amp; Segmentation</span>
    </div>
    <div>Page 2 of 5</div>
  </div>
</div>

<!-- ========================================================================= -->
<!-- PAGE 3: CORE USER STORIES & JOURNEY WORKFLOWS                             -->
<!-- ========================================================================= -->
<div class="page" id="page-3">
  <div class="doc-header">
    <div class="brand-lockup">
      ${logoBlueBase64 ? `<img src="${logoBlueBase64}" class="brand-logo" alt="vFINFIT">` : ''}
      <div>
        <div class="brand-name">vFINFIT</div>
        <div class="brand-tagline">Financial Fitness &amp; Tax Compliance Ecosystem</div>
      </div>
    </div>
    <div class="doc-tag">
      <span class="badge-prd">SECTION 3 · USER STORIES</span>
      <span class="confidential-tag">WORKFLOW SPECIFICATION</span>
    </div>
  </div>

  <div class="content-body">
    <div>
      <h1>User Stories &amp; Lifecycle Workflows</h1>
      <div class="doc-subhead">
        Step-by-step user journey lifecycle, acceptance criteria, and operational edge cases across all user roles.
      </div>
    </div>

    <!-- End to End Customer Journey -->
    <div>
      <h2>1. The End-to-End Customer Lifecycle Journey</h2>
      <div class="grid-4col" style="text-align: center; gap: 6px;">
        <div class="card-soft">
          <div style="font-weight: 700; color: var(--brand-blue); font-size: 9.5px;">Phase 1: Intake</div>
          <p style="font-size: 8px; margin-top: 2px;">User authenticates via OTP / Google; selects service package (e.g. Salaried ITR or GST Registration).</p>
        </div>
        <div class="card-soft">
          <div style="font-weight: 700; color: var(--brand-blue); font-size: 9.5px;">Phase 2: Vault Upload</div>
          <p style="font-size: 8px; margin-top: 2px;">Secure drag-and-drop upload of PAN, Aadhaar, Form 16, Bank Statements with automated OCR parsing.</p>
        </div>
        <div class="card-soft">
          <div style="font-weight: 700; color: var(--brand-blue); font-size: 9.5px;">Phase 3: Cashfree Pay</div>
          <p style="font-size: 8px; margin-top: 2px;">One-click Cashfree checkout via dynamic UPI QR, PhonePe, Cards; instant receipt delivery via WhatsApp.</p>
        </div>
        <div class="card-soft">
          <div style="font-weight: 700; color: var(--brand-blue); font-size: 9.5px;">Phase 4: CA Filing</div>
          <p style="font-size: 8px; margin-top: 2px;">Verified CA processes computation; uploads signed ITR-V ack; client receives final deliverable in vault.</p>
        </div>
      </div>
    </div>

    <!-- User Stories Table -->
    <div>
      <h2>2. Core User Stories &amp; Acceptance Criteria</h2>
      <table class="prd-table">
        <thead>
          <tr>
            <th style="width: 14%;">Actor Role</th>
            <th style="width: 34%;">User Story Description</th>
            <th style="width: 40%;">Acceptance Criteria</th>
            <th style="width: 12%;">Priority</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Client</strong></td>
            <td>As a client, I want to sign in with passwordless OTP or Google OAuth so that I access my compliance vault instantly.</td>
            <td>Zero friction sign-in; automatic session token issuance; instant redirect to <code>/client</code> with active request timeline.</td>
            <td><span class="badge-priority-p0">P0 · CRITICAL</span></td>
          </tr>
          <tr>
            <td><strong>Client</strong></td>
            <td>As a client, I want to view my invoice balance and click 'Pay via Cashfree' so that I can pay via UPI without delays.</td>
            <td>Cashfree PG initializes with order amount; dynamic QR code and UPI intent work; instant receipt emailed upon webhook confirmation.</td>
            <td><span class="badge-priority-p0">P0 · CRITICAL</span></td>
          </tr>
          <tr>
            <td><strong>Taxpayer</strong></td>
            <td>As a taxpayer, I want to chat with "Mr. Finfit" AI assistant so that I understand tax regime deductions in plain language.</td>
            <td>AI provides grounded answers on 80C/80D deductions, compares Old vs. New tax slabs, and pre-fills service request intake.</td>
            <td><span class="badge-priority-p1">P1 · HIGH</span></td>
          </tr>
          <tr>
            <td><strong>Kiosk Agent</strong></td>
            <td>As a rural kiosk agent, I want to register walk-in clients and attach scanned documents so that they can file taxes offline.</td>
            <td>Agent submits applications from <code>/kiosk</code>, records offline cash fees, and monitors commission earnings in the ledger.</td>
            <td><span class="badge-priority-p0">P0 · CRITICAL</span></td>
          </tr>
          <tr>
            <td><strong>Compliance Staff</strong></td>
            <td>As a compliance officer, I want a queue of assigned applications with status controls so that I can deliver filings on time.</td>
            <td>Transition state from <code>PROCESSING</code> to <code>COMPLETED</code>; attach official filing acknowledgement; automated client notification.</td>
            <td><span class="badge-priority-p0">P0 · CRITICAL</span></td>
          </tr>
          <tr>
            <td><strong>Administrator</strong></td>
            <td>As an administrator, I want to impersonate client or kiosk accounts so that I can provide guided support during phone calls.</td>
            <td>One-click secure workspace switch without user password; persistent top banner indicating impersonation; fully audited in DB.</td>
            <td><span class="badge-priority-p1">P1 · HIGH</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Edge Cases & Exception Handling -->
    <div>
      <h2>3. Edge Cases &amp; Exception Handling</h2>
      <div class="grid-2col">
        <div class="card-soft">
          <h3 style="font-size: 9.5px; color: var(--slate-dark);">Payment Gateway Drop-offs</h3>
          <p style="font-size: 8px;">If a user drops out of Cashfree checkout, the order remains in <code>PAYMENT_PENDING</code>. The client can re-trigger checkout anytime without re-entering application details, and webhooks reconcile delayed bank approvals.</p>
        </div>
        <div class="card-soft">
          <h3 style="font-size: 9.5px; color: var(--slate-dark);">Document Deficiencies &amp; Notices</h3>
          <p style="font-size: 8px;">If uploaded documents are blurry or incomplete, staff can change status to <code>DOCUMENTS_REQUIRED</code> with an itemized checklist, triggering an automated WhatsApp and Email alert with a direct upload link.</p>
        </div>
      </div>
    </div>
  </div>

  <div class="doc-footer">
    <div class="footer-left">
      <span class="footer-pill">vFINFIT Financial Technologies Pvt. Ltd.</span>
      <span class="footer-pill">User Stories &amp; Acceptance Criteria</span>
    </div>
    <div>Page 3 of 5</div>
  </div>
</div>

<!-- ========================================================================= -->
<!-- PAGE 4: FUNCTIONAL & NON-FUNCTIONAL REQUIREMENTS                         -->
<!-- ========================================================================= -->
<div class="page" id="page-4">
  <div class="doc-header">
    <div class="brand-lockup">
      ${logoBlueBase64 ? `<img src="${logoBlueBase64}" class="brand-logo" alt="vFINFIT">` : ''}
      <div>
        <div class="brand-name">vFINFIT</div>
        <div class="brand-tagline">Financial Fitness &amp; Tax Compliance Ecosystem</div>
      </div>
    </div>
    <div class="doc-tag">
      <span class="badge-prd">SECTION 4 · SYSTEM ARCHITECTURE</span>
      <span class="confidential-tag">ENGINEERING SPECIFICATIONS</span>
    </div>
  </div>

  <div class="content-body">
    <div>
      <h1>Functional Modules &amp; Technical Architecture</h1>
      <div class="doc-subhead">
        Detailed specification of backend engines, database schemas, security protocols, and non-functional engineering standards.
      </div>
    </div>

    <!-- Functional Modules Matrix -->
    <div>
      <h2>1. Functional Module Specifications</h2>
      <table class="prd-table">
        <thead>
          <tr>
            <th style="width: 20%;">Engine / Module</th>
            <th style="width: 32%;">System Capabilities &amp; Features</th>
            <th style="width: 36%;">Technical Architecture &amp; API Endpoint</th>
            <th style="width: 12%;">Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Authentication &amp; RBAC Gatekeeper</strong></td>
            <td>Segregated login for 4 roles: Client (<code>/client</code>), Kiosk (<code>/kiosk</code>), Employee (<code>/employee</code>), Admin (<code>/admin</code>). TOTP 2FA for staff; instant session revocation.</td>
            <td>Supabase Auth JWT + custom session middleware in <code>auth.js</code>. Secure HTTP-only cookies with Bearer token fallback.</td>
            <td><span class="badge-active">LIVE · PROD</span></td>
          </tr>
          <tr>
            <td><strong>Client Compliance Vault</strong></td>
            <td>End-to-end document repository with categorization (PAN, Aadhaar, Balance Sheets, Invoices). Drag-and-drop file uploader with automated virus scanning.</td>
            <td>Supabase Storage buckets with Row-Level Security (RLS). File metadata recorded in <code>service_document</code> PostgreSQL table.</td>
            <td><span class="badge-active">LIVE · PROD</span></td>
          </tr>
          <tr>
            <td><strong>Cashfree Billing Engine</strong></td>
            <td>Creation of server-verified Cashfree payment sessions. Seamless client checkout (UPI QR, GPay, PhonePe, Cards, NetBanking). Webhook auto-reconciliation.</td>
            <td><code>POST /api/cashfree/simple-order</code> &rarr; Cashfree PG V3 API. Webhook listener at <code>/api/cashfree/webhook</code> verifying HMAC SHA-256 signatures.</td>
            <td><span class="badge-active">LIVE · PROD</span></td>
          </tr>
          <tr>
            <td><strong>Assisted Kiosk Engine</strong></td>
            <td>Sub-agent workstation for rural kiosks. Walk-in client profiling, lead intake, offline cash recording, automated commission ledger calculation.</td>
            <td><code>kiosk</code> &amp; <code>customer</code> relational schema in PostgreSQL. Automatic kiosk referral attribution on application creation.</td>
            <td><span class="badge-active">LIVE · PROD</span></td>
          </tr>
          <tr>
            <td><strong>Omnichannel Comms Hub</strong></td>
            <td>Automated transactional delivery for Account Welcome, OTPs, Invoices, Payment Receipts, and Application Status Updates.</td>
            <td>Resend REST API (<code>smtp.resend.com</code>) + Meta WhatsApp Cloud API (Integrated WABA) + MSG91 SMS fallback.</td>
            <td><span class="badge-active">LIVE · PROD</span></td>
          </tr>
          <tr>
            <td><strong>Mr. Finfit AI Assistant</strong></td>
            <td>24/7 conversational tax bot for instant regime calculation, deduction discovery (80C, 80D), and intake pre-qualification.</td>
            <td>Node.js Express streaming endpoint <code>POST /api/chat</code> powered by OpenAI GPT-4o-mini with domain-specific tax prompt grounding.</td>
            <td><span class="badge-active">LIVE · PROD</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Architecture & Tech Stack Grid -->
    <div>
      <h2>2. Technology Stack &amp; Infrastructure</h2>
      <div class="grid-3col">
        <div class="card-soft">
          <h3 style="color: var(--brand-blue); margin-bottom: 3px;">Frontend Architecture</h3>
          <ul style="padding-left: 12px; font-size: 8px; display: flex; flex-direction: column; gap: 2px;">
            <li><strong>Framework:</strong> React 18 + Vite (Production Build)</li>
            <li><strong>Design System:</strong> Vanilla CSS + Tailwind CSS</li>
            <li><strong>Typography:</strong> Plus Jakarta Sans, Inter, IBM Plex Mono</li>
            <li><strong>Animations:</strong> GSAP 3.12 &amp; Framer Motion</li>
            <li><strong>Payment SDK:</strong> Cashfree JS SDK v3</li>
          </ul>
        </div>
        <div class="card-soft">
          <h3 style="color: var(--brand-blue); margin-bottom: 3px;">API &amp; Compute Tier</h3>
          <ul style="padding-left: 12px; font-size: 8px; display: flex; flex-direction: column; gap: 2px;">
            <li><strong>Runtime:</strong> Node.js 20 LTS (Express 4/5)</li>
            <li><strong>Deployment:</strong> Vercel Edge Serverless Functions</li>
            <li><strong>Authorization:</strong> Central RBAC Middleware</li>
            <li><strong>Error Monitoring:</strong> Sentry Distributed Tracing</li>
            <li><strong>Rate Limiting:</strong> In-memory token bucket</li>
          </ul>
        </div>
        <div class="card-soft">
          <h3 style="color: var(--brand-blue); margin-bottom: 3px;">Database &amp; Services</h3>
          <ul style="padding-left: 12px; font-size: 8px; display: flex; flex-direction: column; gap: 2px;">
            <li><strong>Database:</strong> PostgreSQL 15 on Supabase</li>
            <li><strong>Access Control:</strong> Database Row-Level Security (RLS)</li>
            <li><strong>Payments:</strong> Cashfree Payment Gateway (Prod)</li>
            <li><strong>Email:</strong> Resend API (Verified DNS Domain)</li>
            <li><strong>Messaging:</strong> Meta WhatsApp Cloud API</li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Non-Functional Requirements (NFRs) -->
    <div>
      <h2>3. Non-Functional Specifications (NFRs)</h2>
      <div class="grid-2col">
        <div class="card">
          <h3 style="color: var(--brand-blue-deep); margin-bottom: 3px;">Performance &amp; Scalability</h3>
          <ul style="padding-left: 13px; font-size: 8px; display: flex; flex-direction: column; gap: 2.5px;">
            <li><strong>API Response Latency:</strong> Sub-500ms p95 latency for authentication, requests, and dashboard rendering.</li>
            <li><strong>Cold Start Optimization:</strong> Sub-1.2s serverless cold starts on Vercel Edge functions.</li>
            <li><strong>Peak Throughput:</strong> Tested to sustain 5,000 concurrent active users during peak July ITR filing deadlines.</li>
            <li><strong>Bundle Footprint:</strong> Core production JavaScript bundle gzipped &lt;150kB with edge CDN caching.</li>
          </ul>
        </div>
        <div class="card">
          <h3 style="color: var(--brand-blue-deep); margin-bottom: 3px;">Security, Privacy &amp; Compliance</h3>
          <ul style="padding-left: 13px; font-size: 8px; display: flex; flex-direction: column; gap: 2.5px;">
            <li><strong>Encryption Standards:</strong> End-to-end TLS 1.3 in transit; AES-256 for stored financial documents and PANs.</li>
            <li><strong>Payment Compliance:</strong> Full PCI-DSS Level 1 compliance via Cashfree hosted checkout; zero card data on server.</li>
            <li><strong>Audit Logging:</strong> Immutable tamper-evident audit records in <code>portal_audit_events</code> for all actions.</li>
            <li><strong>Data Protection:</strong> Strict compliance with India's Digital Personal Data Protection (DPDP) Act.</li>
          </ul>
        </div>
      </div>
    </div>
  </div>

  <div class="doc-footer">
    <div class="footer-left">
      <span class="footer-pill">vFINFIT Financial Technologies Pvt. Ltd.</span>
      <span class="footer-pill">System Architecture &amp; Specifications</span>
    </div>
    <div>Page 4 of 5</div>
  </div>
</div>

<!-- ========================================================================= -->
<!-- PAGE 5: PROJECT MANAGEMENT, SUCCESS METRICS & ROADMAP                    -->
<!-- ========================================================================= -->
<div class="page" id="page-5">
  <div class="doc-header">
    <div class="brand-lockup">
      ${logoBlueBase64 ? `<img src="${logoBlueBase64}" class="brand-logo" alt="vFINFIT">` : ''}
      <div>
        <div class="brand-name">vFINFIT</div>
        <div class="brand-tagline">Financial Fitness &amp; Tax Compliance Ecosystem</div>
      </div>
    </div>
    <div class="doc-tag">
      <span class="badge-prd">SECTION 5 · MANAGEMENT PLAN</span>
      <span class="confidential-tag">DELIVERY ROADMAP &amp; SIGN-OFF</span>
    </div>
  </div>

  <div class="content-body">
    <div>
      <h1>Project Management, Metrics &amp; Roadmap</h1>
      <div class="doc-subhead">
        Target performance indicators, quarterly release milestones, risk mitigation frameworks, and formal governance sign-off.
      </div>
    </div>

    <!-- Key Performance Indicators (KPIs) -->
    <div>
      <h2>1. Target Key Performance Indicators (KPIs)</h2>
      <div class="grid-4col" style="margin-bottom: 6px;">
        <div class="metric-box">
          <div class="metric-number">50,000+</div>
          <div class="metric-label">Year-1 Taxpayers</div>
        </div>
        <div class="metric-box">
          <div class="metric-number">&lt;48 Hours</div>
          <div class="metric-label">Filing SLA Turnaround</div>
        </div>
        <div class="metric-box">
          <div class="metric-number">&gt;94%</div>
          <div class="metric-label">Cashfree Success Rate</div>
        </div>
        <div class="metric-box">
          <div class="metric-number">&gt;68</div>
          <div class="metric-label">Net Promoter Score</div>
        </div>
      </div>

      <table class="prd-table">
        <thead>
          <tr>
            <th style="width: 25%;">Metric Category</th>
            <th style="width: 25%;">Target Objective</th>
            <th style="width: 50%;">Measurement Instrument &amp; Tracking Cadence</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>User Acquisition &amp; Reach</strong></td>
            <td>50,000 active clients; 250 rural franchise kiosks in Bihar.</td>
            <td>Supabase <code>user</code> and <code>kiosk</code> registrations; tracked weekly in Executive Dashboard.</td>
          </tr>
          <tr>
            <td><strong>Operational Turnaround</strong></td>
            <td>85% of standard ITR &amp; GST filings completed in &lt;48 hrs.</td>
            <td>Automated delta calculation between <code>SUBMITTED</code> and <code>COMPLETED</code> timestamps.</td>
          </tr>
          <tr>
            <td><strong>Payment Conversion</strong></td>
            <td>Zero drop-off on invoice settlement; &lt;1% disputed charges.</td>
            <td>Cashfree PG webhook telemetry (success vs. dropped orders); daily automated finance reports.</td>
          </tr>
          <tr>
            <td><strong>Customer Retention</strong></td>
            <td>&gt;70% year-on-year renewal on annual accounting retainers.</td>
            <td>Cohort retention tracking in client billing ledger; automated renewal reminders via WhatsApp.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Phased Release Roadmap -->
    <div>
      <h2>2. High-Level Engineering &amp; Business Roadmap</h2>
      <div class="grid-2col" style="gap: 10px;">
        <div class="card-soft">
          <div class="roadmap-phase">
            <div class="phase-title">Phase 1: Platform Foundation &amp; MVP</div>
            <div class="phase-date">Q3 2026 · COMPLETED</div>
            <p style="font-size: 8px; margin-top: 2px;">Unified React web application, Supabase PostgreSQL with 4-tier RBAC, Cashfree Payment Gateway V3 integration, Resend transactional email pipeline.</p>
          </div>
          <div class="roadmap-phase">
            <div class="phase-title">Phase 2: Assisted Kiosks &amp; Automation</div>
            <div class="phase-date">Q4 2026 · CURRENT EXECUTION</div>
            <p style="font-size: 8px; margin-top: 2px;">Full rollout of rural Kiosk agent portal, Meta WhatsApp Cloud API automated receipts, staff deliverable workflow, live administrative impersonation.</p>
          </div>
        </div>

        <div class="card-soft">
          <div class="roadmap-phase">
            <div class="phase-title">Phase 3: Native Mobile &amp; AI Document OCR</div>
            <div class="phase-date">Q1 2027 · UPCOMING MILESTONE</div>
            <p style="font-size: 8px; margin-top: 2px;">Production release of native Android Flutter app (<code>vfinfit-release.apk</code>) on Google Play, automated Form-16 OCR data extraction, dynamic tax regime planner.</p>
          </div>
          <div class="roadmap-phase">
            <div class="phase-title">Phase 4: B2B Payroll &amp; Embedded Credit</div>
            <div class="phase-date">Q2 2027 · FUTURE VISION</div>
            <p style="font-size: 8px; margin-top: 2px;">Micro-business payroll &amp; automated TDS computation, TRACES government integration, banking partner APIs for working capital MSME credit lines.</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Risk Management -->
    <div>
      <h2>3. Risk Management &amp; Mitigation Strategy</h2>
      <table class="prd-table">
        <thead>
          <tr>
            <th style="width: 25%;">Identified Risk Factor</th>
            <th style="width: 15%;">Impact Level</th>
            <th style="width: 60%;">Proactive Engineering &amp; Operational Mitigation</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Government Portal Downtime</strong></td>
            <td><span class="badge-priority-p0">HIGH</span></td>
            <td>Asynchronous filing queue with automatic retry workers and offline state preservation so clients are never blocked.</td>
          </tr>
          <tr>
            <td><strong>Payment Gateway Failure</strong></td>
            <td><span class="badge-priority-p1">MEDIUM</span></td>
            <td>Dual payment fallback (Cashfree PG primary + dynamic UPI QR code generator for direct bank VPA collections).</td>
          </tr>
          <tr>
            <td><strong>Rural Connectivity Issues</strong></td>
            <td><span class="badge-priority-p1">MEDIUM</span></td>
            <td>PWA offline caching on Kiosk terminals; local SQLite temporary storage with automatic sync on network reconnection.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Document Approval & Sign-Off -->
    <div>
      <h2>4. Document Approval &amp; Formal Sign-Off</h2>
      <table class="prd-table">
        <thead>
          <tr>
            <th style="width: 25%;">Governance Role</th>
            <th style="width: 25%;">Signatory Name</th>
            <th style="width: 25%;">Approval Status</th>
            <th style="width: 25%;">Date Verified</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Product Lead</strong></td>
            <td>Variz Singh</td>
            <td><span class="badge-active">APPROVED</span></td>
            <td>19 September 2026</td>
          </tr>
          <tr>
            <td><strong>Engineering Lead</strong></td>
            <td>Technical Operations Board</td>
            <td><span class="badge-active">APPROVED</span></td>
            <td>19 September 2026</td>
          </tr>
          <tr>
            <td><strong>Chief Compliance Officer</strong></td>
            <td>Lead Chartered Accountant</td>
            <td><span class="badge-active">APPROVED</span></td>
            <td>19 September 2026</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  <div class="doc-footer">
    <div class="footer-left">
      <span class="footer-pill">vFINFIT Financial Technologies Pvt. Ltd.</span>
      <span class="footer-pill">Roadmap &amp; Formal Sign-off</span>
    </div>
    <div>Page 5 of 5</div>
  </div>
</div>

</body>
</html>
`;

  // Write HTML to disk
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('HTML written to:', htmlPath);

  // Launch Playwright Chromium to render PDF
  console.log('Launching Playwright Chromium for high-res PDF generation...');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);

  await page.pdf({
    path: docsPdfPath,
    format: 'A4',
    printBackground: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 }
  });

  // Copy to root as well for easy access
  fs.copyFileSync(docsPdfPath, rootPdfPath);
  console.log('PDF generated at:', docsPdfPath);
  console.log('PDF mirrored at:', rootPdfPath);

  await browser.close();
  console.log('5-Page PRD Generation Complete!');
}

generatePrdPdf().catch(err => {
  console.error('Error generating PRD PDF:', err);
  process.exit(1);
});
