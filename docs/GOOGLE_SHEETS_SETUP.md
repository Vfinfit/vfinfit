# 📊 Google Sheets Auto-Sync Setup for Vfinfit Call Back Leads

Follow these quick 1-minute steps to connect any Google Sheet to automatically record all incoming "Get a Call Back" leads in real-time.

---

### Step 1: Open Google Sheets
1. Create a new Google Sheet at [sheets.new](https://sheets.new) (name it **"Vfinfit Call Back Leads"**).
2. Set up row 1 headers in Columns A to F:
   | A | B | C | D | E | F |
   | :--- | :--- | :--- | :--- | :--- | :--- |
   | **Timestamp** | **Name** | **Phone** | **Topic** | **Preferred Time** | **Source** |

---

### Step 2: Add Google Apps Script
1. In your Google Sheet menu, click **Extensions** $\rightarrow$ **Apps Script**.
2. Replace all code in `Code.gs` with the following:

```javascript
function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var data = JSON.parse(e.postData.contents);
    
    sheet.appendRow([
      data.Timestamp || new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      data.Name || '',
      data.Phone || '',
      data.Topic || '',
      data.PreferredTime || 'Immediate',
      data.Source || 'Vfinfit Website'
    ]);
    
    return ContentService.createTextOutput(JSON.stringify({ status: "SUCCESS" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "ERROR", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
```

---

### Step 3: Deploy as Web App
1. Click the blue **Deploy** button (top right) $\rightarrow$ **New deployment**.
2. Click the gear icon ($\mathbf{⚙}$) next to "Select type" $\rightarrow$ choose **Web app**.
3. Fill in:
   - **Description**: `Vfinfit Lead Webhook`
   - **Execute as**: `Me (your email)`
   - **Who has access**: **`Anyone`** *(Important: ensures the website can send leads without login)*
4. Click **Deploy**, authorize permissions, and copy the **Web app URL**.

---

### Step 4: Connect to Vfinfit
Set the Web App URL in your browser or `.env`:
- In browser console: `localStorage.setItem('vfinfit_google_sheet_webhook', 'YOUR_COPIED_URL')`
- Or add `VITE_GOOGLE_SHEET_WEBHOOK="YOUR_COPIED_URL"` in `website/.env`.

All future call back requests will automatically insert rows into your Google Sheet and alert **`+91 9905358035`** via WhatsApp!
