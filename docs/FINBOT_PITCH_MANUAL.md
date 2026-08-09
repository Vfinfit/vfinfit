# FINBOT AI ASSISTANT — CEO PITCH & OPERATIONAL MANUAL
**System Version**: 2026.8.0 | **Tagline**: *"Finance Fit. Business Hit."*

---

## 1. Executive Summary & Architecture

FinBot is an autonomous, context-aware AI financial assistant designed specifically for executive control and kiosk franchisee automation at **Mr Finfit**.

```
+-----------------------------------------------------------------------+
|                            USER SURFACES                              |
|  [Admin Dashboard Widget]  |  [Chrome Extension Side Panel]  | [Mobile] |
+-----------------------------------------------------------------------+
                                   |
                                   v
+-----------------------------------------------------------------------+
|                         FINBOT AGENT SERVER                           |
|  - Dual Mode Engine (Supabase Live DB / Demo Mode)                     |
|  - Multi-LLM Provider Loop (OpenAI gpt-4o-mini / Groq / Ollama local) |
|  - Trigram Fuzzy Search & PostgREST RPC Engine                        |
|  - Audio Speech Engine (Browser STT Voice Input + TTS Readout)         |
+-----------------------------------------------------------------------+
                                   |
                                   v
+-----------------------------------------------------------------------+
|                         TOOL CALLING ENGINE                           |
|  get_company_overview    search_clients         get_client_details     |
|  get_client_documents    get_pending_work       get_revenue_report     |
|  calculate_tax_regime    send_client_message    extract_doc_info       |
|  mark_payment_received   create_client          get_employee_report    |
+-----------------------------------------------------------------------+
```

---

## 2. Key Capabilities Showcase

### 🤖 Multi-Provider LLM Engine
- **OpenAI (`gpt-4o-mini`)**: Default high-speed cloud intelligence model.
- **Groq (`llama-3.3-70b-versatile`)**: Ultra-low-latency processing for high-volume pitch demos.
- **Local Ollama (`qwen2.5:7b`)**: 100% offline, privacy-preserved local model for confidential on-premise deployments.

### 🎙️ Native Voice Interaction (STT & TTS)
- **Voice Input (Speech-to-Text)**: Click the microphone icon in the chat composer bar to dictate queries hands-free.
- **Voice Readout (Text-to-Speech)**: Click the speaker icon to toggle automated voice responses for multi-tasking executive oversight.

### 🔍 Typo-Tolerant Trigram Search
- FinBot handles misspelled client names, partial first names (e.g. *"variz"* for *"Varij Singh"*), or loose queries without asking tedious clarification questions.

---

## 3. Top 15 High-Impact Pitch Prompts for CEO Demos

Here is the exact curated list of prompts to demonstrate FinBot's full power to the CEO or investors during pitches:

### 📊 Executive Financial Insights & Reports
1. **`Give me a complete company overview and revenue breakdown.`**
   * *Demonstrates*: Overall client count, active kiosk agents, total billed vs. collected revenue, and pending dues.
2. **`How much revenue was collected in July 2026 compared to pending dues?`**
   * *Demonstrates*: Month-specific calendar filtering and outstanding invoice tracking.
3. **`Show me the workload report for all kiosk agents.`**
   * *Demonstrates*: Franchisee client acquisition metrics and pending filing counts per agent.

### 🔍 Client Directory & Deep File Inspection
4. **`Search for client Variz and show me all documents they uploaded.`**
   * *Demonstrates*: Fuzzy trigram name matching + direct 1-hour presigned download links for Aadhaar, PAN, and signatures.
5. **`List all clients who have missing identity proof documents.`**
   * *Demonstrates*: Compliance auditing over customer document schemas.
6. **`Get full client details for Rahul Sharma including billed and paid totals.`**
   * *Demonstrates*: Single-profile aggregation across services, payments, and tasks.

### 🧮 Tax Calculation & Compliance Engines
7. **`Compare Old vs New Tax Regime for ₹12,50,000 income with ₹1.5L 80C deductions.`**
   * *Demonstrates*: Live execution of the `calculate_tax_regime` tool with exact tax liability, rebate rules, cess calculation, and savings recommendation.
8. **`Extract PAN and Aadhaar numbers from this raw text string: "Client PAN is ABCDE1234F and Aadhaar 234567890123".`**
   * *Demonstrates*: Automated pattern recognition via `extract_doc_info`.

### ⚡ Operational Actions & Workflow Automation
9. **`Mark payment received for Varij Singh via UPI.`**
   * *Demonstrates*: Autonomous payment state mutation + automated PDF payment receipt dispatch via Resend email.
10. **`Create a new client named Vikram Malhotra with phone 9876543210.`**
    * *Demonstrates*: Direct client registration with automated duplicate protection.
11. **`Assign task "Review GST Audit Report" to Agent Ramesh.`**
    * *Demonstrates*: Natural language task creation and notification dispatch.
12. **`Send WhatsApp status update to client Anita Roy that her ITR filing is completed.`**
    * *Demonstrates*: Automated client communication payload delivery.

### 🏪 Kiosk Network & Operational Assistance
13. **`Show me all registered kiosks in Kharar and Patna with their lifetime revenue.`**
    * *Demonstrates*: Regional network monitoring and revenue tracking.
14. **`What filings are currently pending review in the admin queue?`**
    * *Demonstrates*: Queue management and bottleneck detection.
15. **`What are the pricing tiers for CA Certification and GST Returns?`**
    * *Demonstrates*: Real-time service catalogue and pricing resolution.

---

## 4. Security & Governance

- **Role-Gated Access Control**: Enforces staff-only authorization via Supabase JWT session claims or static shared key (`FINBOT_SHARED_KEY`).
- **Honest Failure Protocol**: When the backend is offline, FinBot explicitly states backend unavailability instead of fabricating fake customer data or financial metrics.
- **Data Protection**: All file download links expire after 60 minutes; authorization headers and sensitive credentials are auto-redacted in logs.
