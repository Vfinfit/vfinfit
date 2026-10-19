const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function generateBoardBudgetPdf() {
  const rootDir = path.resolve(__dirname, '..');
  const docsDir = path.join(rootDir, 'docs');
  fs.mkdirSync(docsDir, { recursive: true });

  const rootPdfPath = path.join(rootDir, 'vfinfit_board_monthly_subscriptions_budget.pdf');
  const docsPdfPath = path.join(docsDir, 'vfinfit_board_monthly_subscriptions_budget.pdf');
  const htmlPath = path.join(docsDir, 'vfinfit_board_monthly_subscriptions_budget.html');

  // Load logo images
  let logoBlueBase64 = '';
  const blueLogoPath = path.join(rootDir, 'website/public/vfinfit-logo-blue.png');
  if (fs.existsSync(blueLogoPath)) {
    logoBlueBase64 = `data:image/png;base64,${fs.readFileSync(blueLogoPath).toString('base64')}`;
  }

  let bannerImageBase64 = '';
  const bannerPath = path.join(rootDir, 'website/public/enterprise-security.webp');
  if (fs.existsSync(bannerPath)) {
    bannerImageBase64 = `data:image/webp;base64,${fs.readFileSync(bannerPath).toString('base64')}`;
  }

  let techCardImageBase64 = '';
  const techCardPath = path.join(rootDir, 'website/public/deposit-protection.webp');
  if (fs.existsSync(techCardPath)) {
    techCardImageBase64 = `data:image/webp;base64,${fs.readFileSync(techCardPath).toString('base64')}`;
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>vFINFIT — Monthly Subscriptions Budget Report</title>
<!-- Official Brand Font Topology: Sora (Headings), Inter (Body), IBM Plex Mono (Numbers/Specs) -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&family=Sora:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
@page {
  size: A4;
  margin: 0;
}
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

:root {
  /* vFinFit Official Brand Color Topology */
  --brand-blue: #1D24AB;
  --brand-blue-deep: #0B1528;
  --brand-blue-accent: #2563EB;
  --brand-blue-light: #EFF6FF;
  --brand-blue-tint: #F0F4FF;
  --brand-blue-border: #BFDBFE;
  --brand-blue-border-soft: #D8E2FD;
  --brand-text-dark: #0F172A;
  --brand-text-body: #334155;
  --brand-text-muted: #64748B;
  
  /* Typography Topology */
  --font-display: 'Sora', sans-serif;
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-mono: 'IBM Plex Mono', monospace;
}

body {
  font-family: var(--font-sans);
  color: var(--brand-text-body);
  background: #f1f5f9;
  line-height: 1.45;
  font-size: 8.5pt;
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}
.mono {
  font-family: var(--font-mono);
}

/* Page container: exact A4 (210mm x 297mm) */
.page {
  width: 210mm;
  height: 297mm;
  max-height: 297mm;
  margin: 0 auto 20px auto;
  background: #ffffff;
  padding: 13mm 15mm 11mm 15mm;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
  overflow: hidden;
  page-break-after: always;
  box-shadow: 0 4px 15px rgba(0,0,0,0.06);
}
@media print {
  body { background: transparent; }
  .page {
    margin: 0;
    box-shadow: none;
    page-break-after: always;
  }
}
.page:last-child {
  page-break-after: avoid;
}

.pc {
  flex: 1;
  display: flex;
  flex-direction: column;
}

/* Header & Footer */
.page-hdr {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 7px;
  border-bottom: 2px solid var(--brand-blue);
  margin-bottom: 11px;
}
.page-hdr-l {
  display: flex;
  align-items: center;
  gap: 8px;
}
.page-hdr-title {
  font-family: var(--font-display);
  font-size: 8pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: var(--brand-blue);
}
.page-hdr-r {
  font-size: 7.2pt;
  color: var(--brand-text-muted);
  font-family: var(--font-mono);
  font-weight: 500;
}

.page-ftr {
  padding-top: 6px;
  border-top: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 7.2pt;
  color: #94a3b8;
  margin-top: 8px;
}
.page-ftr strong {
  color: var(--brand-text-muted);
}

/* Typography matching brand topology */
h1, h2, h3, h4 {
  font-family: var(--font-display);
}
.sec-title {
  font-family: var(--font-display);
  font-size: 11pt;
  font-weight: 700;
  color: var(--brand-blue);
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  letter-spacing: -0.2px;
}
.sec-title-badge {
  font-size: 7pt;
  font-weight: 600;
  font-family: var(--font-mono);
  background: var(--brand-blue-tint);
  color: var(--brand-blue);
  padding: 2px 7px;
  border-radius: 4px;
  border: 1px solid var(--brand-blue-border);
}

/* Page 1 Hero Banner */
.cover-banner {
  position: relative;
  height: 86px;
  border-radius: 6px;
  overflow: hidden;
  background: linear-gradient(135deg, rgba(29, 36, 171, 0.92) 0%, rgba(11, 21, 40, 0.88) 100%),
              url('${bannerImageBase64}') center/cover no-repeat;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 16px;
  margin-bottom: 12px;
  border: 1px solid var(--brand-blue);
}
.cover-banner-l {
  display: flex;
  align-items: center;
  gap: 12px;
}
.banner-logo-box {
  background: #ffffff;
  padding: 4px 8px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0,0,0,0.18);
}
.banner-logo-img {
  height: 28px;
  width: auto;
  display: block;
}
.banner-text h3 {
  font-family: var(--font-display);
  color: #ffffff;
  font-size: 11.5pt;
  font-weight: 700;
  letter-spacing: 0.3px;
}
.banner-text p {
  color: #bfdbfe;
  font-size: 7.4pt;
  font-weight: 500;
}
.banner-badge {
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.35);
  color: #ffffff;
  padding: 5px 11px;
  border-radius: 4px;
  font-size: 7.2pt;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  backdrop-filter: blur(4px);
  font-family: var(--font-display);
}

/* Big Title & Meta Grid on Page 1 (Matching CASE STUDY style) */
.title-meta-grid {
  display: grid;
  grid-template-columns: 1.05fr 1.65fr;
  gap: 16px;
  align-items: center;
  padding-bottom: 11px;
  border-bottom: 1.5px solid #e2e8f0;
  margin-bottom: 11px;
}
.main-title-block {
  display: flex;
  flex-direction: column;
}
.main-title-block .line1 {
  font-family: var(--font-display);
  font-size: 27pt;
  font-weight: 800;
  color: var(--brand-blue);
  letter-spacing: -0.5px;
  line-height: 0.95;
}
.main-title-block .line2 {
  font-family: var(--font-display);
  font-size: 27pt;
  font-weight: 800;
  color: var(--brand-blue);
  letter-spacing: -0.5px;
  line-height: 0.95;
}
.main-title-block .subtitle {
  font-size: 7.8pt;
  color: var(--brand-text-muted);
  font-weight: 600;
  margin-top: 5px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.meta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px 12px;
  background: #f8fafc;
  padding: 8px 12px;
  border-radius: 5px;
  border-left: 3px solid var(--brand-blue);
  border-top: 1px solid #e2e8f0;
  border-right: 1px solid #e2e8f0;
  border-bottom: 1px solid #e2e8f0;
}
.meta-item {
  display: flex;
  flex-direction: column;
}
.meta-label {
  font-size: 6.4pt;
  font-weight: 700;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.meta-val {
  font-size: 7.4pt;
  font-weight: 600;
  color: var(--brand-text-dark);
}

/* Two-column section layout */
.two-col-sec {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 11px;
}
.sec-box {
  display: flex;
  flex-direction: column;
}
.sec-desc {
  font-size: 7.9pt;
  color: var(--brand-text-body);
  line-height: 1.48;
}
.sec-desc strong {
  color: var(--brand-text-dark);
}

/* Blue Diamond Bullets (Exact Pattern from Reference Image) */
.diamond-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.diamond-list li {
  position: relative;
  padding-left: 14px;
  font-size: 7.7pt;
  color: var(--brand-text-body);
  line-height: 1.38;
}
.diamond-list li::before {
  content: "♦";
  position: absolute;
  left: 0;
  top: -1px;
  color: var(--brand-blue);
  font-size: 8pt;
}
.diamond-list li strong {
  color: var(--brand-text-dark);
}

/* 4-Icon Grid (Matching Reference Web UI/UX, Visual Graph, Cloud, Connectivity) */
.icon-feature-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-top: 3px;
}
.icon-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 6px 3px;
}
.icon-circle {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--brand-blue);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 4px;
  box-shadow: 0 2px 5px rgba(29, 36, 171, 0.28);
}
.icon-circle svg {
  width: 14px;
  height: 14px;
  fill: currentColor;
}
.icon-card-title {
  font-family: var(--font-display);
  font-size: 7pt;
  font-weight: 700;
  color: var(--brand-blue);
  line-height: 1.1;
  margin-bottom: 2px;
}
.icon-card-sub {
  font-size: 6.2pt;
  color: var(--brand-text-muted);
  line-height: 1.2;
}

/* Pricing Table (Clean with Brand Blue Header) */
table.price-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 7.5pt;
  margin-top: 4px;
  border-radius: 5px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}
table.price-table thead th {
  background: var(--brand-blue);
  color: #ffffff;
  padding: 6px 8px;
  font-family: var(--font-display);
  font-size: 7pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  text-align: left;
  border-right: 1px solid rgba(255,255,255,0.2);
}
table.price-table thead th:last-child {
  border-right: none;
}
table.price-table thead th.r {
  text-align: right;
}
table.price-table tbody td {
  padding: 5px 8px;
  border-bottom: 1px solid #eef2f6;
  color: var(--brand-text-body);
}
table.price-table tbody td.r {
  text-align: right;
  font-family: var(--font-mono);
  font-weight: 600;
}
table.price-table tbody tr:nth-child(even) {
  background: #f8fafc;
}
table.price-table .sn {
  font-weight: 700;
  color: var(--brand-text-dark);
}
table.price-table .sr {
  font-size: 6.5pt;
  color: var(--brand-text-muted);
  display: block;
}
table.price-table .badge-plan {
  display: inline-block;
  font-size: 6.4pt;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 3px;
  background: var(--brand-blue-tint);
  color: var(--brand-blue);
  border: 1px solid var(--brand-blue-border-soft);
  font-family: var(--font-mono);
}
table.price-table tr.total-row {
  background: var(--brand-blue-light);
  border-top: 2px solid var(--brand-blue);
}
table.price-table tr.total-row td {
  padding: 6px 8px;
  font-weight: 700;
  color: var(--brand-blue);
}
table.price-table tr.total-row-rec {
  background: #dbeafe;
  border-top: 1px solid #93c5fd;
}
table.price-table tr.total-row-rec td {
  padding: 6px 8px;
  font-weight: 800;
  color: var(--brand-blue-deep);
}

/* Circular Stat Badges (From Reference Results Section) */
.stat-circles-row {
  display: flex;
  gap: 14px;
  align-items: center;
  justify-content: flex-start;
  margin-top: 4px;
}
.stat-circle-item {
  width: 62px;
  height: 62px;
  border-radius: 50%;
  border: 3.5px solid var(--brand-blue);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  background: #ffffff;
  box-shadow: 0 2px 6px rgba(29, 36, 171, 0.16);
  flex-shrink: 0;
}
.stat-circle-val {
  font-size: 10.5pt;
  font-weight: 800;
  color: var(--brand-blue);
  line-height: 1;
  font-family: var(--font-mono);
}
.stat-circle-lbl {
  font-size: 5.8pt;
  font-weight: 700;
  color: var(--brand-text-body);
  text-transform: uppercase;
  letter-spacing: 0.3px;
  margin-top: 2px;
  line-height: 1;
}

/* Comparison Cards */
.options-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 10px;
}
.option-card {
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 9px 12px;
  background: #ffffff;
  position: relative;
}
.option-card.rec {
  border: 2px solid var(--brand-blue);
  background: var(--brand-blue-tint);
}
.opt-tag {
  display: inline-block;
  font-family: var(--font-display);
  font-size: 6.5pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  color: var(--brand-text-muted);
  margin-bottom: 2px;
}
.option-card.rec .opt-tag {
  color: var(--brand-blue);
}
.opt-price {
  font-family: var(--font-mono);
  font-size: 15pt;
  font-weight: 800;
  color: var(--brand-text-dark);
  line-height: 1.1;
  margin-bottom: 3px;
}
.opt-price span {
  font-size: 8pt;
  font-weight: 500;
  color: var(--brand-text-muted);
}
.option-card.rec .opt-price {
  color: var(--brand-blue);
}
.opt-p {
  font-size: 7.4pt;
  color: var(--brand-text-body);
  margin-bottom: 5px;
  line-height: 1.35;
}

/* Service Detail Cards (Deep Dive on Page 2 & 3) */
.svc-card {
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  margin-bottom: 9px;
  overflow: hidden;
  background: #ffffff;
}
.svc-card-hdr {
  background: #f8fafc;
  padding: 6px 12px;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.svc-card-hdr h3 {
  font-family: var(--font-display);
  font-size: 8.8pt;
  font-weight: 700;
  color: var(--brand-blue);
  margin: 0;
}
.svc-cost-badge {
  font-family: var(--font-mono);
  font-size: 7.8pt;
  font-weight: 700;
  color: var(--brand-text-dark);
  background: var(--brand-blue-light);
  border: 1px solid var(--brand-blue-border);
  padding: 2px 7px;
  border-radius: 4px;
}
.svc-card-body {
  padding: 7px 11px;
}
.analogy-callout {
  background: var(--brand-blue-tint);
  border-left: 3px solid var(--brand-blue);
  padding: 5px 9px;
  font-size: 7.6pt;
  color: var(--brand-text-dark);
  margin-bottom: 7px;
  border-radius: 0 4px 4px 0;
  line-height: 1.38;
}
.analogy-callout strong {
  color: var(--brand-blue);
}
.svc-split {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 12px;
}

/* Mini Spec Table */
table.spec-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 7pt;
  border: 1px solid #e2e8f0;
  border-radius: 4px;
  overflow: hidden;
}
table.spec-table td {
  padding: 3px 6px;
  border-bottom: 1px solid #f1f5f9;
}
table.spec-table tr:nth-child(even) {
  background: #f8fafc;
}
table.spec-table td:first-child {
  font-weight: 600;
  color: var(--brand-text-muted);
  width: 52%;
}
table.spec-table td:last-child {
  font-family: var(--font-mono);
  color: var(--brand-text-dark);
  font-weight: 600;
  text-align: right;
}

/* Supporting grid on Page 3 */
.support-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 4px;
  margin-bottom: 9px;
}
.support-item {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-top: 2px solid var(--brand-blue);
  border-radius: 5px;
  padding: 6px 9px;
}
.support-item-hdr {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2px;
}
.support-item-hdr strong {
  font-family: var(--font-display);
  font-size: 7.6pt;
  color: var(--brand-blue);
}
.support-item-cost {
  font-family: var(--font-mono);
  font-size: 6.8pt;
  font-weight: 700;
  color: var(--brand-text-dark);
}
.support-item p {
  font-size: 7pt;
  color: var(--brand-text-body);
  line-height: 1.35;
}

/* Visual Security Card on Page 3 (Matching the Challenge photo in reference) */
.security-photo-card {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 9px 11px;
  align-items: center;
  margin-bottom: 8px;
}
.security-photo-l {
  display: flex;
  flex-direction: column;
}
.security-photo-title {
  font-family: var(--font-display);
  font-size: 8.5pt;
  font-weight: 700;
  color: var(--brand-blue);
  margin-bottom: 4px;
}
.security-photo-desc {
  font-size: 7.3pt;
  color: var(--brand-text-body);
  line-height: 1.38;
  margin-bottom: 6px;
}
.security-photo-img-box {
  height: 95px;
  border-radius: 5px;
  overflow: hidden;
  position: relative;
  background: linear-gradient(135deg, rgba(29, 36, 171, 0.88), rgba(11, 21, 40, 0.92)),
              url('${techCardImageBase64}') center/cover no-repeat;
  border: 1px solid var(--brand-blue);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  padding: 8px;
}
.security-photo-img-box h4 {
  font-family: var(--font-display);
  color: #ffffff;
  font-size: 8.5pt;
  font-weight: 700;
  margin-bottom: 3px;
}
.security-photo-img-box p {
  color: #bfdbfe;
  font-size: 6.8pt;
}

/* Page 4 Architecture Flow */
.flow-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
  margin-bottom: 11px;
}
.flow-step {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 8px 5px;
  text-align: center;
  position: relative;
}
.flow-num {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--brand-blue);
  color: #ffffff;
  font-family: var(--font-mono);
  font-size: 7pt;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 5px auto;
}
.flow-title {
  font-family: var(--font-display);
  font-size: 7.2pt;
  font-weight: 700;
  color: var(--brand-text-dark);
  display: block;
  margin-bottom: 2px;
}
.flow-desc {
  font-size: 6.4pt;
  color: var(--brand-text-muted);
  line-height: 1.25;
}

/* Risk Table */
table.risk-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 7.1pt;
  border: 1px solid #e2e8f0;
  border-radius: 4px;
  overflow: hidden;
}
table.risk-table th {
  background: #f8fafc;
  text-align: left;
  padding: 4px 6px;
  font-size: 6.5pt;
  font-weight: 700;
  color: var(--brand-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.4px;
  border-bottom: 1.5px solid #e2e8f0;
  font-family: var(--font-display);
}
table.risk-table td {
  padding: 4px 6px;
  border-bottom: 1px solid #f1f5f9;
  color: var(--brand-text-body);
}
table.risk-table .sev-high {
  font-weight: 700;
  color: #dc2626;
}
table.risk-table .sev-crit {
  font-weight: 800;
  color: #b91c1c;
}
table.risk-table .sev-med {
  font-weight: 700;
  color: #d97706;
}

/* Board Resolution Box */
.resolution-box {
  border: 2px solid var(--brand-blue);
  border-radius: 6px;
  padding: 11px 14px;
  background: var(--brand-blue-tint);
  margin-top: 4px;
}
.res-hdr {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}
.res-hdr h3 {
  font-family: var(--font-display);
  font-size: 8.8pt;
  font-weight: 800;
  color: var(--brand-blue);
  text-transform: uppercase;
  letter-spacing: 0.6px;
}
.res-hdr span {
  font-size: 6.8pt;
  font-family: var(--font-mono);
  font-weight: 600;
  color: var(--brand-blue);
}
.res-text {
  font-size: 7.3pt;
  color: var(--brand-text-dark);
  line-height: 1.48;
  font-style: italic;
  margin-bottom: 10px;
}
.sig-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 16px;
  padding-top: 8px;
  border-top: 1px dashed var(--brand-blue-border);
}
.sig-col .sig-line {
  height: 24px;
  border-bottom: 1.5px solid var(--brand-blue);
  margin-bottom: 3px;
}
.sig-col .sig-name {
  font-family: var(--font-display);
  font-size: 7.5pt;
  font-weight: 700;
  color: var(--brand-text-dark);
}
.sig-col .sig-role {
  font-size: 6.5pt;
  color: var(--brand-text-muted);
}

/* Seal & Legal Footer */
.seal-legal-row {
  display: grid;
  grid-template-columns: 1.4fr 0.6fr;
  gap: 12px;
  align-items: center;
  margin-top: 7px;
  padding-top: 6px;
  border-top: 1px solid var(--brand-blue-border-soft);
}
.legal-note {
  font-size: 6.5pt;
  color: var(--brand-text-muted);
  line-height: 1.35;
}
.seal-placeholder {
  border: 1.5px dashed var(--brand-blue);
  border-radius: 4px;
  padding: 4px;
  text-align: center;
  font-size: 6.2pt;
  font-weight: 700;
  color: var(--brand-blue);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  background: #ffffff;
  font-family: var(--font-display);
}

/* Callout Box General */
.tax-callout {
  background: #f8fafc;
  border-left: 3px solid var(--brand-blue);
  border-top: 1px solid #e2e8f0;
  border-right: 1px solid #e2e8f0;
  border-bottom: 1px solid #e2e8f0;
  border-radius: 0 4px 4px 0;
  padding: 6px 10px;
  font-size: 7.3pt;
  color: var(--brand-text-body);
  margin-bottom: 7px;
  line-height: 1.38;
}
.tax-callout strong {
  color: var(--brand-blue);
}

.divider-line {
  height: 1px;
  background: #e2e8f0;
  margin: 9px 0;
}
</style>
</head>
<body>

<!-- ═══════════════════════════════════════════════════════════════
     PAGE 1: COVER BANNER + TITLE + OVERVIEW + 4-ICON GRID + TABLE
     ═══════════════════════════════════════════════════════════════ -->
<div class="page">
  <div class="pc">
    <!-- Top Blue Duotone Banner with Logo -->
    <div class="cover-banner">
      <div class="cover-banner-l">
        <div class="banner-logo-box">
          <img src="${logoBlueBase64}" class="banner-logo-img" alt="vFinFit">
        </div>
        <div class="banner-text">
          <h3>vFinFit Technology Platform</h3>
          <p>Fint Fit Taxex Tax Solution OPC Private Limited</p>
        </div>
      </div>
      <div class="banner-badge">Board Briefing · FY 2026–27</div>
    </div>

    <!-- Title & Corporate Info (Exact reference CASE STUDY pattern with Sora & Inter) -->
    <div class="title-meta-grid">
      <div class="main-title-block">
        <div class="line1">BUDGET</div>
        <div class="line2">REPORT</div>
        <div class="subtitle">Cloud Infrastructure & Subscriptions — FY 2026–27</div>
      </div>
      <div class="meta-grid">
        <div class="meta-item">
          <span class="meta-label">Company Name</span>
          <span class="meta-val">Fint Fit Taxex Tax Solution OPC Pvt Ltd</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Web & Support</span>
          <span class="meta-val">www.vfinfit.com · support@vfinfit.com</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Prepared For</span>
          <span class="meta-val">Board of Directors</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Doc Reference</span>
          <span class="meta-val">FINFIT-BOD-2026-09 · INR Currency</span>
        </div>
      </div>
    </div>

    <!-- Section: Overview & Key Points (Two Columns) -->
    <div class="two-col-sec">
      <div class="sec-box">
        <div class="sec-title">Overview</div>
        <p class="sec-desc">
          To run the vFinFit ecosystem (web portal, mobile apps, tax filing kiosks, and FinBot AI), we require a small set of essential cloud subscriptions. Think of these as basic office utility bills — high-speed internet, electricity, and digital bank lockers.<br><br>
          <strong>The total monthly cost is ₹3,280 to ₹5,744</strong> depending on the option chosen. Compared to traditional physical servers (₹85,000–₹1,20,000/mo), our cloud architecture <strong>saves over 92%</strong> and requires zero hardware maintenance.
        </p>
      </div>
      <div class="sec-box">
        <div class="sec-title">Key Points</div>
        <ul class="diamond-list">
          <li><strong>Lean Launch Tier:</strong> ₹3,280/month to operate live across India.</li>
          <li><strong>Recommended Tier:</strong> ₹5,744/month with 24/7 DB & daily backups.</li>
          <li><strong>Ultra-Low Unit Cost:</strong> Under ₹5 per active client at 1,000 users.</li>
          <li><strong>Vercel Pro CDN:</strong> 99.99% uptime with Indian edge servers in Mumbai & Delhi.</li>
          <li><strong>FinBot AI Engine:</strong> Handles 10,000+ client queries for ₹590/month.</li>
          <li><strong>DPDPA Compliant:</strong> AES-256 bank-grade encryption for all PAN/Aadhaar data.</li>
        </ul>
      </div>
    </div>

    <div class="divider-line"></div>

    <!-- Section: Core Infrastructure (4-Icon Grid) & Strategic Targets -->
    <div class="two-col-sec">
      <div class="sec-box">
        <div class="sec-title">Core Infrastructure Modules</div>
        <div class="icon-feature-grid">
          <div class="icon-card">
            <div class="icon-circle">
              <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
            </div>
            <span class="icon-card-title">Web Hosting</span>
            <span class="icon-card-sub">Vercel Pro</span>
          </div>
          <div class="icon-card">
            <div class="icon-circle">
              <svg viewBox="0 0 24 24"><path d="M21 11.5v-1c0-.8-.7-1.5-1.5-1.5H18V7c0-2.2-1.8-4-4-4h-4C7.8 3 6 4.8 6 7v2H4.5C3.7 9 3 9.7 3 10.5v1c0 .7.5 1.3 1.2 1.5-.1.3-.2.7-.2 1 0 3.9 3.1 7 7 7h2c3.9 0 7-3.1 7-7 0-.3-.1-.7-.2-1 .7-.2 1.2-.8 1.2-1.5zM9 13.5c-.8 0-1.5-.7-1.5-1.5s.7-1.5 1.5-1.5 1.5.7 1.5 1.5-.7 1.5-1.5 1.5zm6 0c-.8 0-1.5-.7-1.5-1.5s.7-1.5 1.5-1.5 1.5.7 1.5 1.5-.7 1.5-1.5 1.5z"/></svg>
            </div>
            <span class="icon-card-title">FinBot AI</span>
            <span class="icon-card-sub">OpenAI API</span>
          </div>
          <div class="icon-card">
            <div class="icon-circle">
              <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 4.02 2 6.5v11C2 19.98 6.48 22 12 22s10-2.02 10-4.5v-11C22 4.02 17.52 2 12 2zm0 3c3.86 0 7 1.12 7 2s-3.14 2-7 2-7-1.12-7-2 3.14-2 7-2zm0 6c-3.86 0-7-1.12-7-2V8.72c1.76 1.09 4.3 1.78 7 1.78s5.24-.69 7-1.78V11c0 .88-3.14 2-7 2zm0 6c-3.86 0-7-1.12-7-2v-2.28c1.76 1.09 4.3 1.78 7 1.78s5.24-.69 7-1.78V17c0 .88-3.14 2-7 2z"/></svg>
            </div>
            <span class="icon-card-title">Database</span>
            <span class="icon-card-sub">Supabase Pro</span>
          </div>
          <div class="icon-card">
            <div class="icon-circle">
              <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM9 11H7V9h2v2zm4 0h-2V9h2v2zm4 0h-2V9h2v2z"/></svg>
            </div>
            <span class="icon-card-title">Messaging</span>
            <span class="icon-card-sub">WhatsApp & SMS</span>
          </div>
        </div>
      </div>
      <div class="sec-box">
        <div class="sec-title">Strategic Targets</div>
        <ul class="diamond-list">
          <li><strong>99.99% Uptime:</strong> Zero downtime during peak July ITR filing rush.</li>
          <li><strong>Zero Data Loss:</strong> Daily automated database snapshots with 7-day rollback.</li>
          <li><strong>Sub-5s Login OTP:</strong> Instant WhatsApp delivery across all 28 Indian states.</li>
          <li><strong>100% Tax Credit (ITC):</strong> 18% GST reclaimable on all business invoices.</li>
        </ul>
      </div>
    </div>

    <!-- Section: Full Pricing Breakdown Table -->
    <div style="margin-top:2px;">
      <div class="sec-title">
        <span>Monthly Investment Breakdown</span>
        <span class="sec-title-badge">FX: USD 1 = ₹84 · GST: 18%</span>
      </div>
      <table class="price-table">
        <thead>
          <tr>
            <th style="width:28%;">Service & Purpose</th>
            <th style="width:14%;">Plan Tier</th>
            <th class="r" style="width:10%;">USD</th>
            <th class="r" style="width:11%;">Base ₹</th>
            <th class="r" style="width:10%;">GST (18%)</th>
            <th class="r" style="width:13%;">Total / mo</th>
            <th style="width:14%;">Payment Mode</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><span class="sn">Vercel Pro</span><span class="sr">Website hosting & 45s deployments</span></td>
            <td><span class="badge-plan">PRO</span></td>
            <td class="r">$20.00</td><td class="r">₹1,680</td><td class="r">₹302</td>
            <td class="r" style="color:var(--brand-blue);font-weight:700;">₹1,982</td><td>Corporate CC</td>
          </tr>
          <tr>
            <td><span class="sn">OpenAI API</span><span class="sr">FinBot AI assistant (10k queries)</span></td>
            <td><span class="badge-plan">PREPAID</span></td>
            <td class="r">~$6.00</td><td class="r">₹500</td><td class="r">₹90</td>
            <td class="r" style="color:var(--brand-blue);font-weight:700;">₹590</td><td>Corporate CC</td>
          </tr>
          <tr>
            <td><span class="sn">Supabase Database</span><span class="sr">PostgreSQL client data & daily backups</span></td>
            <td><span class="badge-plan">PRO ★</span></td>
            <td class="r">$25.00</td><td class="r">₹2,100</td><td class="r">₹378</td>
            <td class="r" style="color:var(--brand-blue);font-weight:700;">₹2,478</td><td>Corporate CC</td>
          </tr>
          <tr>
            <td><span class="sn">WhatsApp & MSG91</span><span class="sr">OTP verification & invoice delivery</span></td>
            <td><span class="badge-plan">USAGE</span></td>
            <td class="r">Variable</td><td class="r">₹500</td><td class="r">₹90</td>
            <td class="r" style="color:var(--brand-blue);font-weight:700;">₹590</td><td>UPI / NetBanking</td>
          </tr>
          <tr>
            <td><span class="sn">Render.com Server</span><span class="sr">24/7 background WhatsApp gateway</span></td>
            <td><span class="badge-plan">STARTER</span></td>
            <td class="r">$7.00</td><td class="r">₹588</td><td class="r">₹106</td>
            <td class="r">₹694</td><td>Corporate CC</td>
          </tr>
          <tr>
            <td><span class="sn">Supporting Services</span><span class="sr">Resend Email + Cashfree UPI + Domain</span></td>
            <td><span class="badge-plan">FREE / MIN</span></td>
            <td class="r">~$1.00</td><td class="r">₹100</td><td class="r">₹18</td>
            <td class="r">₹118</td><td>UPI / NetBanking</td>
          </tr>
          <tr class="total-row">
            <td colspan="3"><strong>Option A — Lean Launch</strong> (Vercel + AI + WhatsApp + Free DB)</td>
            <td class="r">₹2,780</td><td class="r">₹500</td>
            <td class="r" style="font-size:9pt;color:var(--brand-blue);">₹3,280</td>
            <td>Active Rollout</td>
          </tr>
          <tr class="total-row-rec">
            <td colspan="3"><strong>Option B — Recommended Full Setup</strong> (+ Supabase Pro & Render 24/7)</td>
            <td class="r">₹4,868</td><td class="r">₹876</td>
            <td class="r" style="font-size:9.5pt;color:var(--brand-blue-deep);">₹5,744</td>
            <td>Enterprise Ready</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  <div class="page-ftr">
    <span><strong>vFinFit</strong> — Fint Fit Taxex Tax Solution OPC Private Limited (Confidential)</span>
    <span>Page 1 of 4</span>
  </div>
</div>


<!-- ═══════════════════════════════════════════════════════════════
     PAGE 2: OPTIONS + RESULTS METRICS + VERCEL + OPENAI
     ═══════════════════════════════════════════════════════════════ -->
<div class="page">
  <div class="pc">
    <div class="page-hdr">
      <div class="page-hdr-l">
        <span class="page-hdr-title">vFinFit — Plan Options & Core Services</span>
      </div>
      <div class="page-hdr-r">FINFIT-BOD-2026-P02</div>
    </div>

    <!-- Section: Two Options (Lean vs Recommended) -->
    <div class="sec-title">Decision: Which Plan Should We Select?</div>
    <div class="options-grid">
      <div class="option-card">
        <span class="opt-tag">Option A — Lean Rollout</span>
        <div class="opt-price">₹3,280 <span>/ month</span></div>
        <p class="opt-p">Covers high-speed website, FinBot AI, and WhatsApp OTPs. Keeps database on free tier.</p>
        <ul class="diamond-list">
          <li>Fast Mumbai & Delhi CDN web hosting with Vercel Pro.</li>
          <li>10,000 AI answers/month from FinBot for staff & clients.</li>
          <li>Instant WhatsApp login OTPs & invoice delivery.</li>
          <li><strong>Limitation:</strong> Database sleeps after 7 days without activity.</li>
        </ul>
      </div>

      <div class="option-card rec">
        <span class="opt-tag" style="color:var(--brand-blue);font-weight:800;">Option B — Full Enterprise Setup (Recommended)</span>
        <div class="opt-price">₹5,744 <span>/ month</span></div>
        <p class="opt-p">Always-on database, 24/7 background worker, and automated daily backups for zero data loss.</p>
        <ul class="diamond-list">
          <li><strong>Everything in Option A</strong> with zero operational trade-offs.</li>
          <li><strong>Supabase Pro:</strong> Database never sleeps; point-in-time recovery for 7 days.</li>
          <li><strong>Render Starter:</strong> Background WhatsApp server stays active 24/7.</li>
          <li><strong>Guaranteed Compliance:</strong> Meets all DPDPA 2023 financial storage norms.</li>
        </ul>
      </div>
    </div>

    <!-- Section: Results & Efficiency Metrics (Exact Circular Rings from Reference) -->
    <div class="two-col-sec" style="margin-bottom: 9px;">
      <div class="sec-box">
        <div class="sec-title">Results & ROI Efficiency</div>
        <p class="sec-desc">
          By adopting managed cloud infrastructure, vFinFit achieves enterprise performance with zero in-house server maintenance. Every rupee spent directly translates into faster client turnaround, automated tax filing reminders, and complete data safety.
        </p>
      </div>
      <div class="sec-box">
        <div class="sec-title">Key Performance Indicators</div>
        <div class="stat-circles-row">
          <div class="stat-circle-item">
            <span class="stat-circle-val">92%</span>
            <span class="stat-circle-lbl">Cost Saved</span>
          </div>
          <div class="stat-circle-item">
            <span class="stat-circle-val">99.9%</span>
            <span class="stat-circle-lbl">Uptime SLA</span>
          </div>
          <div class="stat-circle-item">
            <span class="stat-circle-val">10k+</span>
            <span class="stat-circle-lbl">AI Queries</span>
          </div>
          <div class="stat-circle-item">
            <span class="stat-circle-val">&lt; 5s</span>
            <span class="stat-circle-lbl">OTP Speed</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Deep Dive: Vercel Pro -->
    <div class="svc-card">
      <div class="svc-card-hdr">
        <h3>1. Vercel Pro — High-Speed Web Hosting & Deployment</h3>
        <span class="svc-cost-badge">₹1,982 / month ($20)</span>
      </div>
      <div class="svc-card-body">
        <div class="analogy-callout">
          <strong>Think of it as:</strong> The address, electricity, and security guard for our digital office. Vercel stores copies of our site across Mumbai and Delhi servers so clients across India get instant page loads. When our engineering team makes improvements, updates go live in 45 seconds without ever switching off the website.
        </div>
        <div class="svc-split">
          <ul class="diamond-list">
            <li><strong>Zero Downtime Updates:</strong> Code releases deploy live in ~45 seconds with instant 5-second rollback if any issue arises.</li>
            <li><strong>Nightly Tax Automation:</strong> Built-in cron jobs fetch latest CBDT/GST rules at 2:30 AM and dispatch reminder alerts.</li>
            <li><strong>DDoS & Bot Shield:</strong> Filters out malicious web scraping and cyber threats before they reach our database.</li>
            <li><strong>Commercial Legality:</strong> Free tier explicitly prohibits commercial businesses. Pro provides legal authorization.</li>
          </ul>
          <table class="spec-table">
            <tr><td>Fast Edge Locations</td><td>Mumbai & Delhi, IN</td></tr>
            <tr><td>Monthly Bandwidth</td><td>1,000 GB High Speed</td></tr>
            <tr><td>Serverless Functions</td><td>1,000,000 invocations</td></tr>
            <tr><td>Uptime Guarantee</td><td>99.99% Availability SLA</td></tr>
            <tr><td>Rollback Duration</td><td>&lt; 5 seconds (1-click)</td></tr>
          </table>
        </div>
      </div>
    </div>

    <!-- Deep Dive: OpenAI API -->
    <div class="svc-card">
      <div class="svc-card-hdr">
        <h3>2. OpenAI API — FinBot Artificial Intelligence Engine</h3>
        <span class="svc-cost-badge">₹590 / month (~$6 prepaid)</span>
      </div>
      <div class="svc-card-body">
        <div class="analogy-callout">
          <strong>Think of it as:</strong> A junior Chartered Accountant and 24/7 customer support representative working for just <strong>₹16 per day</strong>. FinBot answers client tax questions, verifies filing status, extracts details from uploaded PDFs, and assists kiosk operators instantly.
        </div>
        <div class="svc-split">
          <ul class="diamond-list">
            <li><strong>Live System Queries:</strong> Answers "What is the status of my ITR?" or "Explain Section 80C deductions" using our live database.</li>
            <li><strong>Intelligent Document Parsing:</strong> Reads PAN cards, salary slips, and Form 16 PDFs automatically, reducing data entry by 80%.</li>
            <li><strong>Massive Query Volume:</strong> A ₹500 top-up handles ~10,000 queries per month (3.85 million AI language tokens).</li>
            <li><strong>Prepaid Spend Lock:</strong> Zero risk of runaway bills. Spend is strictly capped at our manual recharge amount.</li>
          </ul>
          <table class="spec-table">
            <tr><td>Model Deployed</td><td>gpt-4o-mini (Cost-Optimized)</td></tr>
            <tr><td>Monthly Queries</td><td>~10,000+ Answers</td></tr>
            <tr><td>Cost Per Query</td><td>~₹0.05 (Half a Paisa)</td></tr>
            <tr><td>Credit Validity</td><td>12 Months from Top-Up</td></tr>
            <tr><td>Direct Salary Saving</td><td>₹30,000 – ₹45,000 / mo</td></tr>
          </table>
        </div>
      </div>
    </div>
  </div>

  <div class="page-ftr">
    <span><strong>vFinFit</strong> — Fint Fit Taxex Tax Solution OPC Private Limited (Confidential)</span>
    <span>Page 2 of 4</span>
  </div>
</div>


<!-- ═══════════════════════════════════════════════════════════════
     PAGE 3: DATABASE + MESSAGING + SUPPORTING UTILITIES + SECURITY CARD
     ═══════════════════════════════════════════════════════════════ -->
<div class="page">
  <div class="pc">
    <div class="page-hdr">
      <div class="page-hdr-l">
        <span class="page-hdr-title">vFinFit — Database, Messaging & Infrastructure</span>
      </div>
      <div class="page-hdr-r">FINFIT-BOD-2026-P03</div>
    </div>

    <!-- Deep Dive: Supabase Database -->
    <div class="svc-card">
      <div class="svc-card-hdr">
        <h3>3. Supabase Cloud — Enterprise Database & Security Vault</h3>
        <span class="svc-cost-badge">₹2,478 / month ($25) · Currently Free Tier</span>
      </div>
      <div class="svc-card-body">
        <div class="analogy-callout">
          <strong>Think of it as:</strong> A fortified digital bank locker where all client PAN cards, Aadhaar numbers, tax records, and invoices are safeguarded. The free tier auto-locks after 7 days if nobody logs in. The Pro plan stays open 24/7 and takes daily backup snapshots so no client record is ever lost.
        </div>
        <div class="svc-split">
          <ul class="diamond-list">
            <li><strong>Always-On Availability:</strong> Upgrading to Pro permanently removes the 7-day auto-pause, ensuring kiosk agents are never locked out.</li>
            <li><strong>Role-Based Access Isolation:</strong> Strict security prevents unauthorized viewing. Clients see only their filings; kiosk agents see only assigned records.</li>
            <li><strong>Point-in-Time Recovery (PITR):</strong> Allows restoring the entire database to any specific second in the past 7 days in case of human error.</li>
            <li><strong>DPDPA 2023 Compliance:</strong> Meets India's Digital Personal Data Protection Act requirements for encrypted financial storage.</li>
          </ul>
          <table class="spec-table">
            <tr><td>Database Engine</td><td>PostgreSQL 15 (Enterprise)</td></tr>
            <tr><td>Storage Capacity</td><td>8 GB Data + 100 GB Documents</td></tr>
            <tr><td>Concurrent Users</td><td>Up to 100,000 Active Clients</td></tr>
            <tr><td>Automated Backups</td><td>Daily Snapshots + 7-Day PITR</td></tr>
            <tr><td>Data Encryption</td><td>AES-256 at Rest & in Transit</td></tr>
          </table>
        </div>
      </div>
    </div>

    <!-- Deep Dive: WhatsApp & MSG91 -->
    <div class="svc-card">
      <div class="svc-card-hdr">
        <h3>4. WhatsApp Business API & MSG91 — Omnichannel Client Messaging</h3>
        <span class="svc-cost-badge">₹590 / month (Pay-As-You-Go)</span>
      </div>
      <div class="svc-card-body">
        <div class="analogy-callout">
          <strong>Think of it as:</strong> Our express delivery courier hand-delivering login OTPs, tax filing acknowledgements, and invoices straight to clients' phones. In India, 95% of citizens read WhatsApp messages within 3 minutes, compared to just 15% for traditional email.
        </div>
        <div class="svc-split">
          <ul class="diamond-list">
            <li><strong>Instant Login OTPs:</strong> Delivers secure authentication codes in under 5 seconds, providing frictionless access for kiosk users.</li>
            <li><strong>Official WhatsApp Invoicing:</strong> Sends tax computation sheets and payment links directly as WhatsApp attachments.</li>
            <li><strong>Meta Verified Trust:</strong> Official green tick and verified business identity eliminate client fears of fraud or phishing.</li>
            <li><strong>MSG91 SMS Failover:</strong> If a client is in a rural area with poor internet connectivity, SMS OTP is automatically triggered.</li>
          </ul>
          <table class="spec-table">
            <tr><td>WhatsApp Open Rate</td><td>95%+ within 3 minutes</td></tr>
            <tr><td>OTP Delivery Speed</td><td>&lt; 5 seconds guaranteed</td></tr>
            <tr><td>Cost Per Message</td><td>₹0.12 – ₹0.35 per conversation</td></tr>
            <tr><td>SMS Fallback Gateway</td><td>MSG91 DLT-Approved Sender</td></tr>
            <tr><td>Monthly Allocation</td><td>~1,500 – 2,000 client messages</td></tr>
          </table>
        </div>
      </div>
    </div>

    <!-- Supporting Infrastructure Grid (4 Items) -->
    <div class="sec-title" style="margin-top: 1px;">
      <span>5. Supporting Cloud Services</span>
      <span class="sec-title-badge">₹0 to ₹812 / month Combined</span>
    </div>
    <div class="support-grid">
      <div class="support-item">
        <div class="support-item-hdr">
          <strong>Render.com Background Server</strong>
          <span class="support-item-cost">$7 / ₹694 mo</span>
        </div>
        <p>Runs our WhatsApp webhook gateway 24/7 without interruption. Ensures incoming client messages, payment webhooks, and OTP triggers are never missed.</p>
      </div>

      <div class="support-item">
        <div class="support-item-hdr">
          <strong>Resend Transactional Email</strong>
          <span class="support-item-cost">Free Tier (₹0)</span>
        </div>
        <p>Dispatches formal tax invoices, filing receipts, and password reset links from <em>support@vfinfit.com</em>. Free allowance covers up to 3,000 emails/month.</p>
      </div>

      <div class="support-item">
        <div class="support-item-hdr">
          <strong>Cashfree Payment Gateway</strong>
          <span class="support-item-cost">Zero Monthly Fee</span>
        </div>
        <p>Generates dynamic UPI QR codes and handles instant payment settlement. Charges a nominal per-transaction fee only when clients successfully pay.</p>
      </div>

      <div class="support-item">
        <div class="support-item-hdr">
          <strong>vfinfit.com Domain & SSL</strong>
          <span class="support-item-cost">~₹100 / mo amortized</span>
        </div>
        <p>Secures our corporate web identity and provides end-to-end 256-bit SSL encryption (browser security padlock) to protect all sensitive tax transmissions.</p>
      </div>
    </div>

    <!-- Visual Compliance & Security Card (Matching the Reference Blue Photo Card) -->
    <div class="security-photo-card">
      <div class="security-photo-l">
        <div class="security-photo-title">Statutory Data Security & DPDPA 2023 Compliance</div>
        <div class="security-photo-desc">
          Under India's Digital Personal Data Protection Act (DPDPA 2023), companies handling taxpayer identification (PAN, Aadhaar, bank accounts) must enforce strict cryptographic isolation and audit trails.
        </div>
        <ul class="diamond-list">
          <li><strong>Zero Plaintext Storage:</strong> PAN & sensitive KYC credentials stored encrypted.</li>
          <li><strong>Input Tax Credit:</strong> All USD subscriptions claimable for 18% GST refund via RCM.</li>
          <li><strong>Disaster Recovery:</strong> Instant 7-day rollback protects against operational errors.</li>
        </ul>
      </div>
      <div class="security-photo-img-box">
        <h4>ENTERPRISE SECURITY</h4>
        <p>DPDPA 2023 · ISO 27001 Certified Infrastructure</p>
      </div>
    </div>
  </div>

  <div class="page-ftr">
    <span><strong>vFinFit</strong> — Fint Fit Taxex Tax Solution OPC Private Limited (Confidential)</span>
    <span>Page 3 of 4</span>
  </div>
</div>


<!-- ═══════════════════════════════════════════════════════════════
     PAGE 4: ARCHITECTURE + ROI + RISKS + BOARD RESOLUTION
     ═══════════════════════════════════════════════════════════════ -->
<div class="page">
  <div class="pc">
    <div class="page-hdr">
      <div class="page-hdr-l">
        <span class="page-hdr-title">vFinFit — Architecture, ROI & Board Resolution</span>
      </div>
      <div class="page-hdr-r">FINFIT-BOD-2026-P04</div>
    </div>

    <!-- System Architecture Workflow (5 Steps) -->
    <div class="sec-title">End-to-End System Workflow</div>
    <div class="flow-grid">
      <div class="flow-step">
        <div class="flow-num">01</div>
        <span class="flow-title">Client / Kiosk</span>
        <span class="flow-desc">User enters mobile number; OTP delivered via WhatsApp.</span>
      </div>
      <div class="flow-step">
        <div class="flow-num">02</div>
        <span class="flow-title">Vercel CDN</span>
        <span class="flow-desc">Portal served instantly from Mumbai or Delhi edge cache.</span>
      </div>
      <div class="flow-step">
        <div class="flow-num">03</div>
        <span class="flow-title">Supabase Vault</span>
        <span class="flow-desc">Encrypted database validates user role & loads tax files.</span>
      </div>
      <div class="flow-step">
        <div class="flow-num">04</div>
        <span class="flow-title">FinBot AI</span>
        <span class="flow-desc">Parses Form 16, checks status, answers tax queries.</span>
      </div>
      <div class="flow-step">
        <div class="flow-num">05</div>
        <span class="flow-title">Invoice & Pay</span>
        <span class="flow-desc">Cashfree UPI QR generated; receipt sent on WhatsApp.</span>
      </div>
    </div>

    <!-- ROI & Risk Mitigation (Two Columns) -->
    <div class="two-col-sec" style="margin-bottom: 8px;">
      <div class="sec-box">
        <div class="sec-title">The Math: Return on Investment</div>
        <p class="sec-desc" style="margin-bottom: 6px;">
          The entire cloud infrastructure requires only <strong>₹3,280 to ₹5,744 per month</strong>. The unit economics are overwhelmingly positive:
        </p>
        <div class="stat-circles-row" style="margin-bottom: 7px;">
          <div class="stat-circle-item">
            <span class="stat-circle-val">3</span>
            <span class="stat-circle-lbl">Filings / Mo</span>
          </div>
          <div class="stat-circle-item">
            <span class="stat-circle-val">₹3.28</span>
            <span class="stat-circle-lbl">Cost / Client</span>
          </div>
          <div class="stat-circle-item">
            <span class="stat-circle-val">₹35k</span>
            <span class="stat-circle-lbl">Staff Saved</span>
          </div>
        </div>
        <ul class="diamond-list">
          <li><strong>Breakeven Target:</strong> Just <strong>3 client filings per month</strong> cover the entire cloud budget (average ITR fee: ₹1,000–₹1,500).</li>
          <li><strong>Per-User Cost:</strong> At 1,000 active clients, infrastructure cost is only <strong>₹3.28 per client/month</strong>.</li>
          <li><strong>Staff Efficiency:</strong> FinBot AI replaces the need for 2 entry-level support staff, saving <strong>₹30,000–₹45,000/month</strong> in payroll.</li>
        </ul>
      </div>

      <div class="sec-box">
        <div class="sec-title">Risk Assessment & Mitigation</div>
        <table class="risk-table">
          <thead>
            <tr>
              <th style="width:36%;">Operational Risk</th>
              <th style="width:20%;">Severity</th>
              <th style="width:44%;">Mitigation with Budget</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Free DB Auto-Sleep</td>
              <td class="sev-high">High</td>
              <td>Supabase Pro keeps DB live 24/7.</td>
            </tr>
            <tr>
              <td>Tax Rush Traffic Surge</td>
              <td class="sev-crit">Critical</td>
              <td>Vercel auto-scales to 100k+ visits.</td>
            </tr>
            <tr>
              <td>Accidental Data Loss</td>
              <td class="sev-crit">Critical</td>
              <td>Automated daily backups + PITR.</td>
            </tr>
            <tr>
              <td>Commercial TOS Breach</td>
              <td class="sev-med">Regulatory</td>
              <td>Pro licenses grant full legal rights.</td>
            </tr>
          </tbody>
        </table>

        <!-- Corporate Payment & Compliance Callout -->
        <div class="tax-callout" style="margin-top: 8px; margin-bottom: 0;">
          <strong>Payment Logistics & RBI Compliance:</strong> Subscriptions are billed through the company's corporate international credit card with automated monthly e-mandates in compliance with RBI guidelines. The registered corporate GSTIN is updated on all vendor portals to secure 100% eligible Input Tax Credits.
        </div>
      </div>
    </div>

    <!-- Formal Board Resolution Box -->
    <div class="resolution-box">
      <div class="res-hdr">
        <h3>Formal Resolution for Board Approval</h3>
        <span>RESOLUTION NO: BOD-2026-RES-04</span>
      </div>
      <p class="res-text">
        "RESOLVED THAT the Board of Directors of Fint Fit Taxex Tax Solution OPC Private Limited hereby approves and authorizes an ongoing monthly cloud infrastructure and software subscription budget not exceeding <strong>₹6,000/- (Rupees Six Thousand Only) per month</strong>, inclusive of applicable goods and services taxes, covering Vercel Pro hosting, OpenAI API credits, Supabase cloud database, and omnichannel messaging gateways.<br><br>
        FURTHER RESOLVED THAT Mr. Farid Akhtar, Founder &amp; CEO, or designated authorized signatories, be and are hereby empowered to utilize the company's corporate international credit card, execute recurring billing agreements, and ensure statutory compliance including the claim of eligible Input Tax Credits."
      </p>

      <div class="sig-grid">
        <div class="sig-col">
          <div class="sig-line"></div>
          <div class="sig-name">Farid Akhtar</div>
          <div class="sig-role">Founder &amp; Chief Executive Officer</div>
        </div>
        <div class="sig-col">
          <div class="sig-line"></div>
          <div class="sig-name">Director / Board Member</div>
          <div class="sig-role">Board of Directors, Fint Fit Taxex</div>
        </div>
        <div class="sig-col">
          <div class="sig-line"></div>
          <div class="sig-name">Finance &amp; Compliance Head</div>
          <div class="sig-role">Statutory Accounts &amp; Taxation</div>
        </div>
      </div>

      <div class="seal-legal-row">
        <div class="legal-note">
          Passed unanimously by the Board of Directors pursuant to Section 179 of the Companies Act, 2013. Recorded in the Official Minutes Book of the Company.
        </div>
        <div class="seal-placeholder">
          [ Corporate Seal ]
        </div>
      </div>
    </div>
  </div>

  <div class="page-ftr">
    <span><strong>vFinFit</strong> — Fint Fit Taxex Tax Solution OPC Private Limited (Confidential)</span>
    <span>Page 4 of 4</span>
  </div>
</div>

</body>
</html>`;

  fs.writeFileSync(htmlPath, html, 'utf-8');
  console.log('HTML written successfully to:', htmlPath);

  console.log('Launching browser to render PDF...');
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle' });
  const buf = await page.pdf({
    path: rootPdfPath,
    format: 'A4',
    printBackground: true,
    margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' }
  });
  fs.writeFileSync(docsPdfPath, buf);
  await browser.close();
  console.log('PDF generation complete:', rootPdfPath, `(${(fs.statSync(rootPdfPath).size / 1024).toFixed(0)} KB)`);
}

generateBoardBudgetPdf().catch(err => {
  console.error('Error generating PDF:', err);
  process.exit(1);
});
