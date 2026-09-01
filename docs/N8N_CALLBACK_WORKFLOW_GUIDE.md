# ⚡ n8n Workflow Guide: Vfinfit Call Back Leads $\rightarrow$ Google Sheet $\rightarrow$ WhatsApp

This workflow automatically captures **"Get a Call Back"** leads from the Vfinfit platform, saves each record to **Google Sheets**, and sends a rich-text WhatsApp lead notification directly to your phone (**`+91 9905358035`**).

---

## 📁 Workflow File
- **JSON File**: [`ai-agent/n8n/vfinfit-callback-to-sheets-and-whatsapp.json`](file:///c:/Users/variz/Desktop/INTERSHIP/finfit/ai-agent/n8n/vfinfit-callback-to-sheets-and-whatsapp.json)

---

## 🚀 1-Minute Import Instructions

### 1. Import into n8n
1. Open your n8n dashboard (e.g. `http://localhost:5678` or `https://app.n8n.cloud`).
2. In the top right corner of the canvas, click **`...`** (Menu) $\rightarrow$ **Import from File**.
3. Select `ai-agent/n8n/vfinfit-callback-to-sheets-and-whatsapp.json` (or copy/paste the JSON contents).

---

### 2. Connect Your Google Sheet
1. Create a Google Sheet titled **"Vfinfit Call Back Leads"** with headers in Row 1:
   `Timestamp | Name | Phone | Topic | Preferred Time | Source | Status | Client WhatsApp Link`
2. Double-click the **Append to Google Sheet** node in n8n.
3. Select your Google Sheets OAuth2 credential and choose your spreadsheet.

---

### 3. Configure WhatsApp Dispatch
The workflow comes pre-configured with the lead message formatted for **`+91 9905358035`**.
- In the **Send WhatsApp to 9905358035** node:
  - If using **Meta WhatsApp Cloud API**: Fill in your `WHATSAPP_PHONE_NUMBER_ID` and Bearer Token.
  - If using **UltraMsg / Twilio / Evolution API / Green API**: Replace the URL with your gateway's send-message endpoint (the JSON payload is automatically formatted).

---

### 4. Activate & Copy Webhook URL
1. Toggle the workflow to **Active** (top right switch in n8n).
2. Copy the **Production Webhook URL** from the *Webhook - Get a Call Back* node:
   `https://your-n8n-instance/webhook/vfinfit-callback-lead`
3. Save it in your browser or `.env`:
   - In browser console: `localStorage.setItem('vfinfit_google_sheet_webhook', 'YOUR_N8N_WEBHOOK_URL')`
   - Or in `website/.env`: `VITE_GOOGLE_SHEET_WEBHOOK="YOUR_N8N_WEBHOOK_URL"`

---

## 📱 Incoming WhatsApp Message Sample
```text
🚨 *NEW VFINFIT CALL BACK LEAD* 🚨

👤 *Client Name:* Ananya Sharma
📞 *Phone Number:* +91 9876543210
📋 *Topic:* Tax & ITR Filing Support (AY 2026-27)
⏰ *Preferred Time:* Immediate (Within 15 mins)
📅 *Received:* 01-Sep-2026, 10:05 AM
🌐 *Source:* Vfinfit Web Platform

👉 *Click to Chat with Client:* https://wa.me/919876543210

_Dispatched automatically via Vfinfit n8n Lead Engine._
```
