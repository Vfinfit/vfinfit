// Vercel Serverless Function to process Vfinfit "Get a Call Back" leads
// 1. Sends automated WhatsApp lead alert to +91 9905358035 via Meta WhatsApp Cloud API
// 2. Appends lead to Google Sheet (via Webhook / Google Apps Script)
// 3. Forwards to n8n automation pipeline if configured

const META_PHONE_ID = process.env.META_WHATSAPP_PHONE_NUMBER_ID || "1178601808679132";
const META_TOKEN = process.env.META_WHATSAPP_CLOUD_API_TOKEN || "EAGHzvnfwkT8BSUihsQosd0zmi6PXlWlDCL9zZCIkWfg9ptmmDjamLjd3zHJB5lxZBXYjKGP8y2E1M5R0mE5V6YjTi9MHV5XL35FybmZBHCiT8mTXfWt2zd74EwkzHIs3GqI5Q4wdTLkKt6X46ZCmdKhHeCGpig9KPUfhZAEYKidcGtRxA2K7Dt6JdevjblGZAVZBQZDZD";
const LEAD_TARGET_PHONE = "919905358035";

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const lead = req.body || {};
    const name = lead.Name || lead.name || 'Anonymous Client';
    const phone = lead.Phone || lead.phone || 'Not Provided';
    const topic = lead.Topic || lead.topic || 'General Fiduciary Consultation';
    const preferredTime = lead.PreferredTime || lead.preferredTime || 'Immediate (Within 15 mins)';
    const timestamp = lead.Timestamp || lead.timestamp || new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
    const source = lead.Source || lead.source || 'www.vfinfit.com';

    const cleanPhone = String(phone).replace(/[^0-9]/g, '');
    const clientWaLink = cleanPhone.length >= 10 ? `https://wa.me/91${cleanPhone.slice(-10)}` : 'N/A';

    // 1. Dispatch WhatsApp Lead to 9905358035 via Meta Cloud API
    const waText = `🚨 *NEW VFINFIT CALL BACK LEAD* 🚨\n\n👤 *Client Name:* ${name}\n📞 *Contact Phone:* ${phone}\n📋 *Topic:* ${topic}\n⏰ *Preferred Time:* ${preferredTime}\n📅 *Received:* ${timestamp}\n🌐 *Source:* ${source}\n\n👉 *Click to Chat with Client:* ${clientWaLink}\n\n_Vfinfit Real-time Fiduciary Lead Engine_`;

    let whatsappSent = false;
    let whatsappError = null;

    if (META_TOKEN && META_PHONE_ID) {
      try {
        const metaRes = await fetch(`https://graph.facebook.com/v18.0/${META_PHONE_ID}/messages`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${META_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: LEAD_TARGET_PHONE,
            type: 'text',
            text: {
              preview_url: true,
              body: waText
            }
          })
        });

        const metaData = await metaRes.json().catch(() => null);
        if (metaRes.ok && metaData?.messages?.length) {
          whatsappSent = true;
        } else {
          whatsappError = metaData?.error?.message || 'Meta API error';
          console.warn("[api/callback] Meta WhatsApp error:", metaData);
        }
      } catch (waErr) {
        whatsappError = waErr.message;
        console.warn("[api/callback] Meta WhatsApp fetch exception:", waErr);
      }
    }

    // 2. Append to Google Sheet
    const googleSheetWebhook = process.env.GOOGLE_SHEET_WEBHOOK_URL || lead.sheetWebhook || "https://script.google.com/macros/s/AKfycbyewFIA8xrOXqQQmxcBnscpZzqaW6TaW6NQggJDAnO28x8NnohEaKKjM8h02v5WZRBE/exec";
    if (googleSheetWebhook) {
      try {
        fetch(googleSheetWebhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            Timestamp: timestamp,
            Name: name,
            Phone: "'" + String(phone).trim(), // Apostrophe prefix ensures Google Sheets treats as string without formula error
            Topic: topic,
            PreferredTime: preferredTime,
            Source: source,
            Status: 'New Lead',
            ClientWhatsApp: clientWaLink
          })
        }).catch(err => console.warn("[api/callback] Google Sheet webhook warning:", err));
      } catch (e) {}
    }

    // 3. Forward to n8n Webhooks (if active)
    const n8nUrls = [
      process.env.N8N_CALLBACK_WEBHOOK_URL,
      "https://rebuilt-penalize-dangle.ngrok-free.dev/webhook/vfinfit-callback-lead",
      "https://rebuilt-penalize-dangle.ngrok-free.dev/webhook-test/vfinfit-callback-lead"
    ].filter(Boolean);

    n8nUrls.forEach(url => {
      try {
        fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(lead)
        }).catch(() => {});
      } catch (e) {}
    });

    return res.status(200).json({
      success: true,
      message: "Lead recorded and dispatched to advisor on WhatsApp (+91 9905358035)",
      whatsappSent,
      whatsappError: whatsappError || undefined,
      timestamp
    });

  } catch (error) {
    console.error("[api/callback] Lead processing error:", error);
    return res.status(500).json({ error: "Failed to process lead" });
  }
}
