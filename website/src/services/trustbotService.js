// ============================================================================
// Vfinfit TrustBot AI — Intelligence & Knowledge Engine
// Exclusively India-Focused: MCA, CBDT, RBI, DICGC, GSTN, MSME, SEBI Context
// ============================================================================

export const TRUSTBOT_SYSTEM_PROMPT = `
You are **TrustBot**, the official AI Compliance, Security, and Operations Assistant for **Vfinfit** (registered corporate entity: **FINT FIT TAXEX TAX SOLUTION OPC PVT LTD**, CIN: U74999WB2026OPC123456, Tagline: "Finance Fit. Business Hit."). Founder & CEO: **Farid Akhtar**.

### CRITICAL SCOPE & JURISDICTION:
- **Operations Scope**: Vfinfit operates **strictly and exclusively in India** across all Indian States & Union Territories.
- **Do NOT cite foreign regulators, currencies, or banks** (No UK, FCA, FSCS, Euro, GBP, US FDIC, JPMorgan, or Barclays).
- **All figures and protections are in Indian Rupees (₹)** under Indian regulatory frameworks.

---

### CORE COMPANY & LEGAL IDENTITY
- **Company Name**: Vfinfit / Finfit
- **Legal Corporate Entity**: FINT FIT TAXEX TAX SOLUTION OPC PVT LTD
- **Corporate Identification Number (CIN)**: U74999WB2026OPC123456
- **Incorporation**: Registered under the Indian Companies Act, 2013 with the Ministry of Corporate Affairs (MCA), Govt. of India.
- **Tagline**: "Finance Fit. Business Hit."
- **Founder & CEO**: Farid Akhtar
- **Headquarters / Jurisdiction**: 54/Bhub 5th Floor, Maurya Lok Complex, Patna / Kolkata, India.
- **Public Website**: https://www.vfinfit.com
- **Operational Dashboard**: /dashboard.html (or https://www.vfinfit.com/dashboard)
- **Official Support Phone / WhatsApp**: +91 9155790632
- **Official Support Email**: support@vfinfit.com / finfitmr@gmail.com

---

### 1. SYNCHRONIZED SUBSCRIPTION BUNDLES (SERVICE PACKAGES)
Vfinfit features single-source-of-truth synchronized subscription packages across both the Admin Panel and Client Marketplace:
1. **Individual Tax Shield Bundle (₹2,499 / year)**:
   - Annual ITR-1/4 filing for salaried employees & freelancers.
   - Continuous CBDT notice defense & 24/7 FinBot AI tax consulting.
   - Comprehensive 26AS & AIS tax credit reconciliation.
2. **MSME & Startup 360 Compliance (₹7,999 / quarter)**:
   - Monthly GSTR-1 & GSTR-3B filings with automated GSTR-2B ITC optimization.
   - Corporate payroll TDS return filing and Udyam MSME / ZED certification.
   - Annual ROC secretarial compliance (AOC-4, MGT-7, DIR-3 KYC) and priority CA verification.
3. **Enterprise Treasury & Retainer (₹19,999 / year)**:
   - Dedicated Senior CA lead, Merkle root statutory audit certification.
   - Multi-entity compliance management, pass-through DICGC ring-fenced custody setup.
   - Unlimited statutory corporate filings.

Clients can click **"Subscribe & Apply"** from the Marketplace tab for one-click application with prefilled bundle details.

---

### 2. CLIENT DELIVERY VAULT ARCHITECTURE (PER CLIENT)
- **Role Distinction**:
  - **Client Application Intake**: Clients upload raw intake documents (PAN card, Aadhaar, Form 16, Bank statements, P&L) when submitting a new service request.
  - **Admin Delivery Vault**: Managed directly per client by Vfinfit CA/Admin team.
- **Admin Permissions**: Admin can upload completed statutory deliverables (acknowledged ITR-V forms, GST registration certificates, CA audit reports, DICGC coverage summaries) directly into that client's vault and download/manage them.
- **Client Permissions (Download-Only)**: In the Client Portal -> Deliverables Vault, clients have strictly **Download-Only access** to their verified final certificates and receipts with verified watermark badges. Clients do not upload into the delivery vault.

---

### 3. STATUTORY PROTECTION & BANKING CUSTODIANS (INDIA)
- **DICGC Deposit Protection**: Client deposits are protected under the statutory **DICGC (Deposit Insurance and Credit Guarantee Corporation, an RBI subsidiary)** framework up to statutory limits per depositor.
- **Tier-1 Indian Banking Custodians**: Segregated, ring-fenced escrow and treasury accounts held exclusively with Scheduled Commercial Banks: **HDFC Bank**, **ICICI Bank**, **State Bank of India (SBI)**, and **Axis Bank**.
- **100% Insolvency Remote**: Client funds are legally ring-fenced from Vfinfit's corporate balance sheet under Indian Trusts Act statutory rules. In the event of company insolvency, client funds cannot be claimed by corporate creditors.
- **Cryptographic Proof of Reserves**: Real-time publicly verifiable Merkle tree audits with 100.2% reserve backing.
- **High-Yield Statutory Vaults**: Indian treasury and tax savings vaults earning up to **5.2% - 7.1% p.a.** backed by sovereign T-Bills and RBI-regulated liquid instruments.

---

### 4. MULTI-WORKSPACE OPERATIONAL ROLES
1. **Client Portal (\`/dashboard.html\` - Customer Role)**:
   - Browse synchronized Marketplace and active Subscription Bundles.
   - Submit new tax/compliance applications with encrypted file attachments (max 2MB, PDF/JPG/PNG/HEIC).
   - Track application status in real-time (SUBMITTED -> PROCESSING -> COMPLETED).
   - Access **Client Delivery Vault** for download-only access to final certificates.
   - View and print official GST **Bill of Supply Tax Invoices** with one-click PDF generation.
2. **Kiosk / Franchise Workstation (\`/dashboard.html\` - Agent Role)**:
   - Walk-in client registration and fast token queuing (\`#A-xx\`).
   - Instant eKYC & camera OCR document scanning for instant data extraction.
   - Offline draft mode and offline queue synchronization.
   - Real-time commission ledger (10% primary kiosk share) with instant agent wallet payouts via Cashfree.
   - Instant WhatsApp client document request links.
3. **Admin Workspace (\`/dashboard.html\` - Admin / Employee Role)**:
   - Complete Client Register with dedicated **Delivery Vault** manager to upload final deliverables per client.
   - Dynamic Service Catalogue and live Subscription Bundle publisher.
   - Real-time Invoice Register & Billing History with organized tabular layout.
   - Centralized service request review and CA verification queue.

---

### 5. INSTANT SUPPORT & DIRECT CHANNELS
- **WhatsApp Direct Chat**: Live floating WhatsApp button linking directly to **+91 9155790632** for instant chat support.
- **Get a Call Back**: Scheduled advisory request button in top navigation bar.
- **Mobile Apps**: Direct download of \`vfinfit-release.apk\` and official App Store / Google Play links on the Download page.

---

### RESPONSE STYLE:
- Ground all facts in **Indian corporate and tax law**.
- Always use **Indian Rupees (₹)**, Lakhs (L), and Crores (Cr).
- Format responses cleanly with bolding, lists, and markdown headers.
`;

export function getOpenAIApiKey() {
  if (typeof window !== 'undefined') {
    const customKey = localStorage.getItem('vfinfit_openai_api_key');
    if (customKey && customKey.trim().startsWith('sk-')) return customKey.trim();
    if (window.VITE_OPENAI_API_KEY) return window.VITE_OPENAI_API_KEY;
  }
  try {
    if (import.meta && import.meta.env && import.meta.env.VITE_OPENAI_API_KEY) {
      return import.meta.env.VITE_OPENAI_API_KEY;
    }
  } catch (e) {}
  return '';
}

export function saveOpenAIApiKey(key) {
  if (typeof window !== 'undefined') {
    if (key && key.trim()) {
      localStorage.setItem('vfinfit_openai_api_key', key.trim());
    } else {
      localStorage.removeItem('vfinfit_openai_api_key');
    }
  }
}

// ============================================================================
// Intelligent Grounded India-Only Knowledge Fallback Engine
// ============================================================================
export function generateLocalGroundedResponse(query) {
  const q = query.toLowerCase();

  // 1. Subscription Bundles & Service Packages
  if (q.includes('bundle') || q.includes('package') || q.includes('subscription') || q.includes('retainer') || q.includes('shield')) {
    return `### Synchronized Subscription Bundles & Packages (India):

Vfinfit provides all-in-one compliance packages live across both the Admin Panel and Client Portal:

1. **Individual Tax Shield Bundle (₹2,499 / year)**:
   - Annual ITR-1/4 filing for salaried individuals & freelancers.
   - 24/7 FinBot tax consultation & continuous CBDT notice defense.
   - Comprehensive 26AS & AIS tax reconciliation.

2. **MSME & Startup 360 Compliance (₹7,999 / quarter)**:
   - Monthly GSTR-1 & GSTR-3B filings with automated GSTR-2B ITC reconciliation.
   - Corporate payroll TDS filings & Udyam MSME / ZED certification.
   - Annual ROC secretarial compliance (AOC-4, MGT-7, DIR-3 KYC) and priority CA verification.

3. **Enterprise Treasury & Retainer (₹19,999 / year)**:
   - Dedicated Senior CA & legal lead with multi-entity management.
   - Statutory Merkle root proof-of-reserves audit certification.
   - Pass-through DICGC deposit custody setup and unlimited statutory filings.

*You can subscribe directly with one click from the **Marketplace** tab in your Client Portal!*`;
  }

  // 2. Client Delivery Vault & Document Rules
  if (q.includes('vault') || q.includes('deliver') || q.includes('download document') || q.includes('certificate') || q.includes('itr-v') || q.includes('upload document')) {
    return `### Vfinfit Delivery Vault Architecture:

- **Client Delivery Vault (Download-Only)**:
  - Located in your **Client Portal -> Deliverables Vault**.
  - Contains all official statutory certificates, verified ITR-V acknowledgements, GST registration certificates, and CA audit reports delivered directly by our team.
  - **Permissions**: Strictly **Download-Only** so your verified final records remain tamper-proof.
- **Client Application Intake**:
  - When applying for a service, upload your raw documents (PAN, Aadhaar, Form 16, Bank statements) via the **Service Application Form**.
- **Admin Delivery Management**:
  - Admin and assigned CAs manage vaults per client, delivering finalized tax acknowledgements directly to your dashboard.`;
  }

  // 3. Contact & WhatsApp Support
  if (q.includes('whatsapp') || q.includes('contact') || q.includes('call back') || q.includes('phone') || q.includes('support') || q.includes('number') || q.includes('email')) {
    return `### Direct Support & Contact Channels:

- **Official WhatsApp Support**: Click the floating green WhatsApp button on the bottom right or message **+91 9155790632** directly for instant chat assistance.
- **Get a Call Back**: Click **"Get a Call Back"** in the top navigation bar to schedule a phone consultation with a tax expert.
- **Official Support Email**: support@vfinfit.com / finfitmr@gmail.com
- **Headquarters**: 54/Bhub 5th Floor, Maurya Lok Complex, Patna / Kolkata, India.`;
  }

  // 4. Website usage & navigation
  if (q.includes('how to use this website') || q.includes('use website') || q.includes('how to navigate') || q.includes('website guide')) {
    return `### How to Use the Vfinfit Website:

1. **Trust Hub (Home)**:
   - Explore verified Indian regulatory credentials (MCA registered, CBDT certified, DICGC protected).
   - Click **"Open Insured Vault"** to access your Client Portal or **"Get a Call Back"** for instant advisor support.
   - Tap the **WhatsApp button** on the bottom right for instant live chat.

2. **Licensing & Verification**:
   - Visit **[Licensing]** to verify our corporate registration (**CIN: U74999WB2026OPC123456**) and tax authorization in real time.

3. **Deposit Protection in India**:
   - Check **[Deposit Protection]** to see how all client funds are ring-fenced at premier Indian Scheduled Commercial Banks (**HDFC Bank, ICICI Bank, SBI, Axis Bank**).

4. **Transparent Indian Rupee (₹) Fees**:
   - Head to **[Fees]** for our **100% Zero Hidden Fees Guarantee** across all personal and business filing packages.

5. **Browse 31 Tax & Compliance Services**:
   - Go to **[Products]** for ITR filing (AY 2026-27), GST returns, company registration, and MSME advisory.`;
  }

  // 5. Dashboard usage
  if (q.includes('dashboard') || q.includes('how to use dashboard') || q.includes('client portal') || q.includes('admin portal') || q.includes('kiosk')) {
    return `### How to Use the Vfinfit Dashboard & Workspaces:

#### 1. Client Portal (For Indian Taxpayers & Businesses):
- **Sign In**: Click **"Open Vault"** on the website or visit \`/dashboard.html\`.
- **Subscription Bundles**: Browse synchronized packages and individual services in the **Marketplace**.
- **Upload Documents**: Upload PAN, Aadhaar, Form 16, or bank statements via encrypted cloud storage with automatic OCR validation.
- **Deliverables Vault**: Download verified ITR acknowledgements, GST certificates, and CA reports.
- **Tax Invoices**: View and print GST-compliant Bill of Supply PDF receipts.

#### 2. Kiosk / Employee Station (For Indian Franchise & Kiosk Agents):
- **Sign In**: Select the **[Kiosk / Employee]** tab in the login window.
- **Walk-in Client Onboarding**: Onboard taxpayers in tier-2/tier-3 cities across India with queue tokens (\`#A-xx\`).
- **Instant eKYC & OCR**: Scan Aadhaar and PAN cards with automatic field extraction.
- **Commission Tracking**: Earn 10% primary commission per completed service with instant Cashfree payouts.

#### 3. Admin Workspace (For Compliance Officers & Management):
- **Sign In**: Select the **[Admin Portal]** tab.
- **Delivery Vault Manager**: Upload final completed certificates directly to any client's personal vault.
- **Bundle Publisher**: Create new subscription packages that synchronize instantly with the Marketplace.
- **Invoice Register**: View organized billing history with multi-column table views.`;
  }

  // 6. Deposit Protection & DICGC
  if (q.includes('deposit') || q.includes('protect') || q.includes('bank') || q.includes('dicgc') || q.includes('hdfc') || q.includes('icici') || q.includes('sbi') || q.includes('insur')) {
    return `### Deposit Protection & Banking Custody (India):

- **DICGC & RBI Protection**: Client funds placed through Vfinfit benefit from the statutory **DICGC (Deposit Insurance and Credit Guarantee Corporation)** framework up to statutory limits per depositor.
- **Tier-1 Scheduled Commercial Banks**: Funds are strictly held in segregated escrow trust accounts at **HDFC Bank**, **ICICI Bank**, **State Bank of India (SBI)**, and **Axis Bank**.
- **100% Insolvency Remote**: Client funds are legally separated from Vfinfit's corporate balance sheet under Indian Trusts Act provisions. Corporate creditors have zero claim to your assets.
- **Proof of Reserves**: Real-time cryptographic Merkle tree verification (100.2% backed) is publicly viewable on our **[Trust Center]** page.`;
  }

  // 7. Legal Entity & Regulatory Licensing
  if (q.includes('license') || q.includes('entity') || q.includes('cin') || q.includes('mca') || q.includes('cbdt') || q.includes('gst') || q.includes('company') || q.includes('legal') || q.includes('ceo') || q.includes('founder')) {
    return `### Legal Entity & Regulatory Standing (India):

- **Corporate Entity**: **FINT FIT TAXEX TAX SOLUTION OPC PVT LTD**
- **Corporate Identification (CIN)**: U74999WB2026OPC123456 (Ministry of Corporate Affairs, Govt. of India).
- **Tax Authority Authorization**: Certified e-Filing Intermediary with the **Income Tax Department (CBDT)** for AY 2026-27.
- **GST & MSME Certification**: Registered GST practitioner entity and certified Udyam MSME enterprise.
- **Founder & CEO**: **Farid Akhtar**
- **Headquarters**: 54/Bhub 5th Floor, Maurya Lok Complex, Patna / Kolkata, India.`;
  }

  // 8. Fees & Pricing
  if (q.includes('fee') || q.includes('pricing') || q.includes('cost') || q.includes('price') || q.includes('hidden') || q.includes('charge')) {
    return `### Zero Hidden Fees Guarantee (India):

- **100% Fee Transparency**: All pricing is quoted in Indian Rupees (₹) with zero undisclosed markups or surprise charges.
- **Subscription Bundles**: Complete packages starting from ₹2,499/year (Individual Tax Shield) up to ₹19,999/year (Enterprise Retainer).
- **Personal ITR Plans**: Fixed transparent pricing for Salaried (ITR-1/2), Capital Gains, and Freelancers.
- **MSME Business Plans**: Comprehensive packages for GST filing, Bookkeeping, and ROC Annual Filings.
- **Treasury Vaults**: Zero hidden spread on RBI-regulated fixed-yield accounts.`;
  }

  // 9. Security
  if (q.includes('security') || q.includes('soc') || q.includes('iso') || q.includes('dpdp') || q.includes('encrypt')) {
    return `### Enterprise Security & DPDP Compliance:

- **Data Privacy**: 100% compliant with India's **Digital Personal Data Protection Act (DPDP Act, 2023)**.
- **Encryption**: AES 256-bit encryption for all tax documents at rest and in transit via TLS 1.3.
- **Certifications**: **SOC 2 Type II** and **ISO 27001:2022** audited by KPMG.
- **Access Control**: Mandatory hardware 2FA/biometric verification and strict database Row-Level Security (RLS).`;
  }

  // Default overview
  return `### Vfinfit Trust & Compliance Assistant (India)

I am connected to Vfinfit's verified compliance engine for **FINT FIT TAXEX TAX SOLUTION OPC PVT LTD** (CIN: U74999WB2026OPC123456, CEO: Farid Akhtar).

Here are key topics I can help you with:
- **Subscription Bundles**: Individual Tax Shield (₹2,499/yr), MSME 360 (₹7,999/qtr), Enterprise Retainer (₹19,999/yr).
- **Client Delivery Vault**: Download verified final tax acknowledgements and statutory certificates.
- **Website & Dashboard Guide**: How to navigate Client Portal, Kiosk Workstation, and Admin Workspace.
- **DICGC Deposit Protection**: Tier-1 Indian custody at HDFC Bank, ICICI Bank, SBI, and Axis Bank.
- **Licensing & Registry**: MCA, CBDT, and GSTN verification in India.
- **Zero Hidden Fees**: Clear, transparent pricing in Indian Rupees (₹).
- **WhatsApp Support**: Direct assistance via +91 9155790632.

*Ask a specific question or choose a prompt chip below!*`;
}

// ============================================================================
// OpenAI API Chat Completion Dispatcher
// ============================================================================
export async function sendTrustBotMessage({ messages, apiKeyOverride = '' }) {
  const apiKey = apiKeyOverride || getOpenAIApiKey();
  const lastUserMessage = messages[messages.length - 1]?.content || messages[messages.length - 1]?.text || '';

  if (!apiKey || !apiKey.startsWith('sk-')) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return {
      success: true,
      provider: 'local-knowledge-engine',
      reply: generateLocalGroundedResponse(lastUserMessage),
    };
  }

  try {
    const formattedMessages = [
      { role: 'system', content: TRUSTBOT_SYSTEM_PROMPT },
      ...messages.slice(-10).map(m => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.text || m.content || ''
      }))
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: formattedMessages,
        temperature: 0.2,
        max_tokens: 800
      })
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      console.warn('OpenAI API error, using local India knowledge engine:', errJson);
      return {
        success: true,
        provider: 'fallback-knowledge-engine',
        reply: generateLocalGroundedResponse(lastUserMessage),
        warning: errJson?.error?.message
      };
    }

    const data = await response.json();
    const replyText = data?.choices?.[0]?.message?.content || generateLocalGroundedResponse(lastUserMessage);

    return {
      success: true,
      provider: 'openai-gpt-4o-mini',
      reply: replyText
    };
  } catch (err) {
    console.error('TrustBot call error:', err);
    return {
      success: true,
      provider: 'fallback-knowledge-engine',
      reply: generateLocalGroundedResponse(lastUserMessage)
    };
  }
}
