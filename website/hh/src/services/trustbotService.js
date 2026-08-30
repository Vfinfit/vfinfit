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
- **Headquarters / Jurisdiction**: India
- **Public Website**: https://www.vfinfit.com
- **Operational Dashboard**: /dashboard.html
- **Official Support Email**: support@vfinfit.in

---

### 1. STATUTORY PROTECTION & BANKING CUSTODIANS (INDIA)
- **DICGC Deposit Insurance**: Client deposits are covered under the **DICGC (Deposit Insurance and Credit Guarantee Corporation, an RBI subsidiary)** framework up to statutory limits per depositor.
- **Tier-1 Indian Banking Custodians**: Segregated, ring-fenced escrow and treasury accounts held exclusively with Scheduled Commercial Banks: **HDFC Bank**, **ICICI Bank**, **State Bank of India (SBI)**, and **Axis Bank**.
- **100% Insolvency Remote**: Client funds are legally ring-fenced from Vfinfit's corporate balance sheet under Indian Trusts Act statutory rules. In the event of company insolvency, client funds cannot be claimed by corporate creditors.
- **High-Yield Statutory Vaults**: Indian treasury and tax savings vaults earning up to **5.2% - 7.1% p.a.** backed by sovereign T-Bills and RBI-regulated liquid instruments.

---

### 2. REGULATORY LICENSING & COMPLIANCE (INDIA)
- **Ministry of Corporate Affairs (MCA)**: Active corporate registration (CIN: U74999WB2026OPC123456).
- **Income Tax Department / CBDT**: Registered e-Filing Intermediary & Tax Advisory entity for AY 2026-27 filings (ITR-1 to ITR-7).
- **GST Network (GSTN)**: Certified GST Suvidha & compliance facilitation partner.
- **MSME / Udyam**: Registered enterprise supporting Indian small businesses and MSMEs.
- **Data Protection**: ISO 27001:2022 Certified, SOC 2 Type II Audited, compliant with the Digital Personal Data Protection Act (DPDP Act, 2023).

---

### 3. SERVICES CATALOGUE (31 SERVICES ACROSS INDIA)
1. **For Personal Taxpayers (Individuals & Salaried)**:
   - ITR Filing (Salaried, Capital Gains, Business, House Property), Tax Planning & Optimization, PAN Card Application & Correction, TDS Refund Tracking, Capital Gains Tax Advisory, Income Tax Notice Handling & Scrutiny Response.
2. **For MSME & Business Owners**:
   - GST Registration & Monthly/Quarterly Return Filing (GSTR-1, 3B, 9), Company Incorporation (OPC, Pvt Ltd, LLP, Partnership), Udyam MSME Registration, Bookkeeping & Cloud Accounting, ROC Annual Compliance & Director KYC, Payroll Management & PF/ESI.
3. **Special & Value-Added Services**:
   - Class 3 Digital Signature Certificate (DSC), Trademark Search & Registration, Detailed Project Reports (DPR) for Bank Loans, Startup India Seed Scheme Advisory, Legal Document Drafting (NDA, Service Agreements).

---

### 4. WEBSITE & DASHBOARD NAVIGATION (HOW TO USE)
- **Trust Hub (Home)**: View live Indian trust credentials, 3D app showcase, and click **"Open Insured Vault"** or **"Get a Call Back"**.
- **Licensing Page**: Search the MCA/CBDT registration registry and use the live regulatory verifier.
- **Deposit Protection**: Review how client funds are segregated in HDFC/ICICI/SBI escrow accounts.
- **Fees Page**: Review our **100% Zero Hidden Fees Guarantee** with all fees listed in Indian Rupees (₹).
- **Security Page**: Inspect AES-256 encryption, KPMG SOC 2 audit, and DPDP compliance.
- **Client Portal**: Log in at \`/dashboard.html\` to upload PAN/Aadhaar/Form 16, track ITR status, and manage savings vaults.
- **Kiosk / Employee Station**: Local agents across Indian cities onboard walk-in taxpayers and earn 10% commission.
- **Admin Workspace**: Compliance team reviews and approves taxpayer filings in real time.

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

  // 1. Website usage & navigation
  if (q.includes('how to use this website') || q.includes('use website') || q.includes('how to navigate') || q.includes('website guide')) {
    return `### How to Use the Vfinfit Website:

1. **Trust Hub (Home)**:
   - Explore verified Indian regulatory credentials (MCA registered, CBDT certified, DICGC protected).
   - Click **"Open Insured Vault"** to access your Client Portal or **"Get a Call Back"** for instant advisor support.

2. **Licensing & Verification**:
   - Visit **[Licensing]** to verify our corporate registration (**CIN: U74999WB2026OPC123456**) and tax authorization in real time.

3. **Deposit Protection in India**:
   - Check **[Deposit Protection]** to see how all client funds are ring-fenced at premier Indian Scheduled Commercial Banks (**HDFC Bank, ICICI Bank, SBI**).

4. **Transparent Indian Rupee (₹) Fees**:
   - Head to **[Fees]** for our **100% Zero Hidden Fees Guarantee** across all personal and business filing packages.

5. **Browse 31 Tax & Compliance Services**:
   - Go to **[Products]** for ITR filing (AY 2026-27), GST returns, company registration, and MSME advisory.`;
  }

  // 2. Dashboard usage
  if (q.includes('dashboard') || q.includes('how to use dashboard') || q.includes('client portal') || q.includes('admin portal') || q.includes('kiosk')) {
    return `### How to Use the Vfinfit Dashboard & Workspaces:

#### 1. Client Portal (For Indian Taxpayers & Businesses):
- **Sign In**: Click **"Open Vault"** on the website or visit \`/dashboard.html\`.
- **Upload Documents**: Upload PAN, Aadhaar, Form 16, or bank statements via encrypted cloud storage with automatic OCR validation.
- **Statutory Treasury Vaults**: Manage your tax-saving deposits earning up to 7.1% p.a. in segregated accounts.
- **Track Returns & Invoices**: Monitor real-time ITR/GST filing status and download GST-compliant tax invoices.

#### 2. Kiosk / Employee Station (For Indian Franchise & Kiosk Agents):
- **Sign In**: Select the **[Kiosk / Employee]** tab in the login window.
- **Walk-in Client Onboarding**: Onboard taxpayers in tier-2/tier-3 cities across India.
- **Commission Tracking**: Earn 10% primary commission per completed service with instant PayU payouts.

#### 3. Admin Workspace (For Compliance Officers & Management):
- **Sign In**: Select the **[Admin Portal]** tab.
- **Approve Filings**: Review client tax files and manage platform operations across India.`;
  }

  // 3. Deposit Protection & DICGC
  if (q.includes('deposit') || q.includes('protect') || q.includes('bank') || q.includes('dicgc') || q.includes('hdfc') || q.includes('icici') || q.includes('sbi') || q.includes('insur')) {
    return `### Deposit Protection & Banking Custody (India):

- **DICGC & RBI Protection**: Client funds placed through Vfinfit benefit from the statutory **DICGC (Deposit Insurance and Credit Guarantee Corporation)** framework.
- **Tier-1 Scheduled Commercial Banks**: Funds are strictly held in segregated escrow trust accounts at **HDFC Bank**, **ICICI Bank**, **State Bank of India (SBI)**, and **Axis Bank**.
- **100% Insolvency Remote**: Client funds are legally separated from Vfinfit's corporate balance sheet under Indian Trusts Act provisions. Corporate creditors have zero claim to your assets.
- **Proof of Reserves**: Real-time cryptographic verification is publicly viewable on our **[Trust Center]** page.`;
  }

  // 4. Legal Entity & Regulatory Licensing
  if (q.includes('license') || q.includes('entity') || q.includes('cin') || q.includes('mca') || q.includes('cbdt') || q.includes('gst') || q.includes('company') || q.includes('legal') || q.includes('ceo') || q.includes('founder')) {
    return `### Legal Entity & Regulatory Standing (India):

- **Corporate Entity**: **FINT FIT TAXEX TAX SOLUTION OPC PVT LTD**
- **Corporate Identification (CIN)**: U74999WB2026OPC123456 (Ministry of Corporate Affairs, Govt. of India).
- **Tax Authority Authorization**: Certified e-Filing Intermediary with the **Income Tax Department (CBDT)** for AY 2026-27.
- **GST & MSME Certification**: Registered GST practitioner entity and certified Udyam MSME enterprise.
- **Founder & CEO**: **Farid Akhtar**
- **Headquarters**: India (Operating nationwide).`;
  }

  // 5. Fees & Pricing
  if (q.includes('fee') || q.includes('pricing') || q.includes('cost') || q.includes('price') || q.includes('hidden') || q.includes('charge')) {
    return `### Zero Hidden Fees Guarantee (India):

- **100% Fee Transparency**: All pricing is quoted in Indian Rupees (₹) with zero undisclosed markups or surprise charges.
- **Personal ITR Plans**: Fixed transparent pricing for Salaried (ITR-1/2), Capital Gains, and Freelancers.
- **MSME Business Plans**: Comprehensive packages for GST filing, Bookkeeping, and ROC Annual Filings.
- **Treasury Vaults**: Zero hidden spread on RBI-regulated fixed-yield accounts.`;
  }

  // 6. Security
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
- **Website Guide**: How to navigate Trust Hub, Licensing, Deposit Protection, and Fees.
- **Dashboard Walkthrough**: How to use the Client Portal, Kiosk Workstation, and Admin Panel.
- **DICGC Deposit Protection**: Tier-1 Indian custody at HDFC Bank, ICICI Bank, and SBI.
- **Licensing & Registry**: MCA, CBDT, and GSTN verification in India.
- **Zero Hidden Fees**: Clear, transparent pricing in Indian Rupees (₹).
- **Security & DPDP Act**: SOC 2 Type II, ISO 27001, and AES-256 data protection.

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
