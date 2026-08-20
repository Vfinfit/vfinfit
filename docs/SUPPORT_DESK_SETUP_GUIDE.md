# VFinFit Technical Support Desk & n8n WhatsApp Integration Guide

This guide details how to set up the **VFinFit Technical Support Desk** (`support-desk.html`), store employee tickets in **Supabase** / **Google Sheets**, summarize them using **OpenAI API**, and relay instant notifications to your **WhatsApp**.

---

## 1. How to Set Up Credentials in n8n (100% Free - No Paid Plan Needed)

> ⚠️ **Note**: In n8n, the "Variables" menu item is a paid feature, **BUT YOU DO NOT NEED IT!** 
> You can configure all API keys and credentials for 100% FREE using standard n8n node headers or built-in credentials.

### Method A: Directly in Node Headers (Fastest & Easiest)

1. **OpenAI API Key**:
   - Double-click the **Summarize Ticket via OpenAI API** node in your n8n workflow canvas.
   - Expand **Headers** → **Authorization**.
   - Change the value from `=Bearer {{ $env.OPENAI_API_KEY }}` to:
     ```text
     Bearer sk-proj-YOUR_ACTUAL_OPENAI_API_KEY
     ```
   - Replace `sk-proj-YOUR_ACTUAL_OPENAI_API_KEY` with your actual OpenAI API key.

2. **WhatsApp API Token & Recipient Number**:
   - Double-click the **Send WhatsApp Alert** node.
   - Change **Authorization** header to:
     ```text
     Bearer YOUR_ACTUAL_WHATSAPP_TOKEN
     ```
   - Set recipient phone number in the body to your admin phone number (e.g. `919876543210`).

---

### Method B: Native n8n Header Credentials (Free & Secure)

1. In n8n left sidebar, click **Credentials → Create Credential**.
2. Search for **Header Auth**.
3. Create Credential:
   - **Name**: `Header Auth`
   - **Value**: `Bearer sk-proj-YOUR_ACTUAL_OPENAI_API_KEY`
4. Assign this credential to your HTTP nodes!

---

## 2. Webhook & Endpoint Reference

| Environment | Mode | Webhook URL Endpoint |
| :--- | :--- | :--- |
| **Local n8n** | **Production / Active** | `http://localhost:5678/webhook/support-ticket` |
| **Local n8n** | **Test Mode (in n8n GUI)** | `http://localhost:5678/webhook-test/support-ticket` |
| **n8n Cloud (`finfit.app.n8n.cloud`)** | **Test Mode** | `https://finfit.app.n8n.cloud/webhook-test/support-ticket` |
| **n8n Cloud (`finfit.app.n8n.cloud`)** | **Production / Active** | `https://finfit.app.n8n.cloud/webhook/support-ticket` |

---

## 3. Supabase SQL Table Setup

Run the following SQL script in your **Supabase SQL Editor**:

```sql
-- Create the support_tickets table
CREATE TABLE IF NOT EXISTS public.support_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id VARCHAR(50) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    employee_name TEXT NOT NULL,
    whatsapp_number VARCHAR(20) NOT NULL,
    employee_role VARCHAR(50) NOT NULL,
    category VARCHAR(50) NOT NULL,
    priority VARCHAR(20) DEFAULT 'MEDIUM',
    role_customization TEXT,
    issue_description TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'SUBMITTED'
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- Allow insert policy for public ticket insertion
CREATE POLICY "Allow public ticket insertion" 
ON public.support_tickets FOR INSERT 
WITH CHECK (true);

-- Allow reading support tickets
CREATE POLICY "Allow read support tickets" 
ON public.support_tickets FOR SELECT 
USING (true);
```

---

## 4. Webhook Payload Schema Sent by `support-desk.html`

```json
{
  "ticketId": "TKT-2026-8942",
  "createdAt": "2026-08-17T13:51:51.000Z",
  "employeeName": "Variz Singh",
  "whatsappNumber": "+91 98765 43210",
  "employeeRole": "AGENT",
  "requestCategory": "ROLE_CUSTOMIZATION",
  "priority": "HIGH",
  "roleCustomization": "Desired tab views, permissions, or dashboard modifications",
  "issueDescription": "Detailed technical support description / error log",
  "status": "SUBMITTED"
}
```

---

## 5. How the OpenAI WhatsApp Summarization Works

When an employee submits a ticket on `support-desk.html`:
1. The ticket is immediately saved in **Supabase**.
2. A POST request is sent to your **n8n Webhook**.
3. n8n sends the ticket payload to **OpenAI GPT-4o-mini**, which formats a clean WhatsApp alert:
   ```text
   🤖 FinFit Technical Desk Bot
   🚨 New Support Ticket Alert

   📌 Ticket ID: TKT-2026-8942
   👤 Employee: Variz Singh (AGENT)
   📱 WhatsApp: +91 98765 43210
   🎯 Category: Role Customization
   ⚡ Priority: HIGH

   💡 OpenAI Summary & Customizations:
   Employee requests custom access to the GST returns tab and a quick-invoice button on their Agent Kiosk view. Technical issue: invoice calculation delay on low-bandwidth networks.
   ```
4. n8n dispatches this alert directly to your **WhatsApp**!
