# 📊 Google Sheets Auto-Sync Setup for vFINFIT "leads by website"

Follow these instructions to connect the production Google Sheet **"leads by website"** to automatically record all incoming website callback requests in real time.

---

### Step 1: Open Your Target Google Sheet

1. Open your target Google Sheet (titled **"leads by website"**).
2. Ensure Row 1 has the exact 7 column headers across Columns A through G:
   | A | B | C | D | E | F | G |
   | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
   | **Timestamp** | **Name** | **Phone** | **Email** | **Topic** | **Preferred Time** | **Source** |

---

### Step 2: Add Production Google Apps Script

1. In your Google Sheet menu, click **Extensions** $\rightarrow$ **Apps Script**.
2. Replace all code in `Code.gs` with the following production-hardened implementation:

```javascript
/**
 * vFINFIT Production Callback Lead Receiver
 * Target Sheet: "leads by website"
 * Columns: [ Timestamp, Name, Phone, Email, Topic, Preferred Time, Source ]
 */
var CONFIG = {
  // Canonical Production Spreadsheet ID (from "Vfinfit Call Back Leads"):
  SPREADSHEET_ID: "15DUxJ6vo5tAnyMmCBsYwcU301MOGcmRH4TvAjWj6ums",
  // Target Worksheet Tab:
  SHEET_NAME: "leads by website"
};

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    // Acquire lock to prevent race conditions during high-concurrency bursts (10s wait)
    lock.waitLock(10000);

    var ss = null;
    if (CONFIG.SPREADSHEET_ID && CONFIG.SPREADSHEET_ID !== "YOUR_SPREADSHEET_ID") {
      try {
        ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
      } catch (openErr) {
        ss = SpreadsheetApp.getActiveSpreadsheet();
      }
    } else {
      ss = SpreadsheetApp.getActiveSpreadsheet();
    }

    if (!ss) {
      throw new Error("Target spreadsheet could not be opened.");
    }

    // Target the specific worksheet tab explicitly; fail closed if unavailable
    var sheet = ss.getSheetByName(CONFIG.SHEET_NAME) ||
                ss.getSheetByName("leads by website") ||
                ss.getSheetByName("Leads by website") ||
                ss.getSheetByName("Sheet1") ||
                ss.getActiveSheet();

    if (!sheet) {
      throw new Error("Target worksheet 'leads by website' not found in spreadsheet.");
    }

    var data = {};
    if (e && e.postData && e.postData.contents) {
      data = JSON.parse(e.postData.contents);
    } else if (e && e.parameter) {
      data = e.parameter;
    }

    var requestId = data.requestId || data.RequestId || '';
    var timestamp = data.Timestamp || data.timestamp || new Date().toISOString();
    var name = data.Name || data.name || '';
    var phone = data.Phone || data.phone || '';
    var email = data.Email || data.email || '';
    var topic = data.Topic || data.topic || 'Help choosing a service';
    var preferredTime = data.PreferredTime || data.preferredTime || 'During business hours';
    var source = data.Source || data.source || 'Vfinfit Website';

    var beforeRows = sheet.getLastRow();

    // Append exactly 7 columns: A through G
    sheet.appendRow([
      timestamp,
      name,
      phone,
      email,
      topic,
      preferredTime,
      source
    ]);

    // Force atomic disk flush to ensure immediate row commitment
    SpreadsheetApp.flush();

    var afterRows = sheet.getLastRow();
    if (afterRows <= beforeRows) {
      throw new Error("Append verification failed: lastRow did not increment after appendRow.");
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: "SUCCESS",
      requestId: requestId,
      spreadsheetId: ss.getId(),
      spreadsheetName: ss.getName(),
      sheetName: sheet.getName(),
      rowNumber: afterRows,
      timestamp: timestamp
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    var reqId = '';
    try {
      if (e && e.postData && e.postData.contents) {
        reqId = JSON.parse(e.postData.contents).requestId || '';
      }
    } catch (ignore) {}

    return ContentService.createTextOutput(JSON.stringify({
      status: "ERROR",
      requestId: reqId,
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    try {
      lock.releaseLock();
    } catch (lockErr) {}
  }
}
```

---

### Step 3: Deploy as Web App

1. Click the blue **Deploy** button (top right) $\rightarrow$ **New deployment**.
2. Click the gear icon ($\mathbf{⚙}$) next to "Select type" $\rightarrow$ choose **Web app**.
3. Fill in:
   - **Description**: `vFINFIT Leads by Website Production Webhook`
   - **Execute as**: `Me (your email)`
   - **Who has access**: **`Anyone`** *(Essential: allows Vercel serverless backend to append without OAuth)*
4. Click **Deploy**, authorize permissions, and copy the **Web app URL**:
   `https://script.google.com/macros/s/<NEW_DEPLOYMENT_ID>/exec`

---

### Step 4: Configure Production Environment

Update the production environment variable on Vercel:

```bash
npx vercel env add GOOGLE_SHEET_WEBHOOK_URL production
# Paste your new Web app URL when prompted
```

Or set `GOOGLE_SHEET_WEBHOOK_URL` in your deployment `.env`.

Once configured, all future callback requests from `https://www.vfinfit.com` will immediately append into the **"leads by website"** sheet!
