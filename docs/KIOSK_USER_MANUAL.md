# FINFIT CRM — KIOSK OPERATOR USER MANUAL
**System Version**: 2026.8.0 | **Scope**: Kiosk Workstation & Agent Workflows

---

## 1. System Overview & Authentication

Every **Kiosk Operator** in the FinFit ecosystem functions as an authorized regional service desk extending tax, compliance, ITR filing, GST returns, and CA audit services directly to local walk-in clients.

### Signing In & Geolocation Verification
1. Access the staff/agent portal login screen (`index.html?login=1`).
2. Log in using your registered **Kiosk Agent Email** and password.
3. Upon login, allow browser location permissions (`navigator.geolocation`) when prompted.
4. **Location Pin Setup**: If your ISP routes Wi-Fi traffic through a central telecom gateway, navigate to **Kiosks & Agents** and click **Set Pin** -> **Detect Hardware GPS** to calibrate your kiosk's exact physical map coordinates (Latitude/Longitude).

---

## 2. Kiosk Workstation Tabs & Daily Workflow

The Kiosk Workstation consists of four primary operational modules accessible via the top navigation bar:

```
+---------------------+-------------------+------------------+---------------------+
| KIOSK WORKSTATION   | CLIENTS & LEADS   | SUBMIT REQUEST   | COMMISSIONS WALLET  |
+---------------------+-------------------+------------------+---------------------+
```

### 2.1 [TAB 1] Kiosk Workstation (Dashboard)
- **Gold Tier Operator Header**: View your regional rank, active bonus commission percentage (e.g. 12% Gold Tier), and monthly filing progress against target goals.
- **KPI Summary Cards**:
  - **Total Clients**: Count of unique clients registered at your kiosk station.
  - **Approved**: Live count of filings cleared by Admin (`APPROVED` / `COMPLETED`).
  - **Pending**: Requests currently awaiting Admin document review.
  - **Total Requests**: Lifetime filing volume processed at your kiosk.
- **Recent Applications Feed**: Real-time table displaying Client Name, Chosen Service, Filing Fee (₹), and Status Pill.
- **Rejection & Revision Resolution Desk**: Displays filings returned by HQ with specific rejection notes (e.g., *"Blurry Aadhaar scan"*). Click **Re-upload & Fix** to resubmit updated documents directly to the central CA office.

---

### 2.2 [TAB 2] Clients & Leads (Pre-Registration Desk)
- **Add New Lead**: Pre-register prospective clients or walk-in inquiries before formal service application.
- **WhatsApp Document Request Link Generator**: Click **Request Docs** next to any client row. This opens a pre-formatted WhatsApp Web message (`https://wa.me/...`) requesting Aadhaar and PAN card copies directly from the client's phone.
- **Instant QR Checkout**: Click **QR Checkout** to launch a dynamic payment modal.

---

### 2.3 [TAB 3] Submit Client Application & Offline Drafts
- **Walk-in Intake Form**:
  1. **Client Name**: Full legal name.
  2. **Service**: Select filing service (ITR-1/4, GST Registration, CA Audit, etc.).
  3. **Phone & DOB**: Client contact details.
  4. **Document Pickers**: Upload PAN Card and Aadhaar Card files (`.pdf`, `.jpg`, `.png`). *Note: File size must be under 300KB.*
- **Offline Draft Application Saver**:
  - Click **Save Draft Offline** if internet connectivity drops or the client needs to return later with additional documents.
  - Drafts are persisted safely in browser local storage.
  - View, resume, or delete saved applications anytime under **Saved Application Drafts (Offline)**.

---

### 2.4 [TAB 4] Earnings & Commission Wallet
- **Wallet Balances**:
  - **Available Balance**: Withdraw-ready cleared income (₹).
  - **Total Earned**: Cumulative lifetime earnings.
  - **Pending**: Income tied to active unapproved applications.
- **Client Commission Ledger**: Complete breakdown showing Client Name, Chosen Service, Filing Fee Paid, Payment Status, Commission Type (Direct Primary 10% vs Referral Secondary 5%), and Net Income Credited (`+₹500`).
- **Payout Withdrawals**: Submit instant withdrawal requests to transfer available balance to your registered UPI ID or Bank Account via PayU Payouts.

---

## 3. New Advanced Kiosk Features

### 📲 Instant Dynamic UPI QR Code Checkout
1. Click **QR Checkout** on any lead or client entry.
2. A modal generates an instant scan-and-pay UPI QR code (`upi://pay?pa=mrfinfit@payu&pn=MrFinfit...`) customized to the exact service amount.
3. The client scans the code using GPay, PhonePe, Paytm, or BHIM.
4. Click **Confirm Paid** once payment is verified to mark the transaction paid.

### 📢 Kiosk Marketing Flyer Generator
1. Click **Get Marketing Flyer** in the Gold Tier header.
2. Generates a branded, printable promotional banner customized with your Kiosk Name, City, Kiosk ID, List of Offered Services, and Payment QR Code.
3. Click **Print Flyer / PDF** to print physical posters for your storefront.

---

## 4. Integration with Central Admin & FinBot

1. **Admin Approval & Auto-Promotion**: Upon submitting a service request, the application lands in the central Admin queue. Once Admin approves the application:
   - The status updates to `COMPLETED`.
   - The client is auto-promoted to the main Customer Directory.
   - Earned commission is instantly credited to your Kiosk Wallet.
2. **FinBot AI Assistance**: Ask FinBot chat anytime:
   - *"What is my wallet balance?"*
   - *"Show pending applications for my kiosk"*
   - *"Calculate tax for ₹8.5 Lakh income"*
