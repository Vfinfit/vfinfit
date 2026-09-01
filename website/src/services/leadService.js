import { supabase } from './supabaseAuth';

// Configured lead recipient phone number (India format)
export const LEAD_WHATSAPP_NUMBER = "919905358035";

// Default or custom Google Sheet Webhook URL
export const getGoogleSheetWebhook = () => {
  return localStorage.getItem('vfinfit_google_sheet_webhook') || 
         import.meta.env.VITE_GOOGLE_SHEET_WEBHOOK || 
         "https://script.google.com/macros/s/AKfycbz_finfit_default_lead_relay/exec";
};

/**
 * Formats a clean, professional WhatsApp lead alert message
 */
export function formatLeadWhatsAppMessage({ name, phone, topic, preferredTime, timestamp }) {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const clientWaLink = cleanPhone.length >= 10 ? `https://wa.me/91${cleanPhone.slice(-10)}` : 'N/A';
  const timeStr = timestamp || new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  return `🚨 *NEW VFINFIT CALL BACK LEAD* 🚨

👤 *Client Name:* ${name}
📞 *Contact Number:* ${phone}
📋 *Topic:* ${topic}
⏰ *Preferred Time:* ${preferredTime || 'Immediate'}
📅 *Date & Time:* ${timeStr}

👉 *Click to Chat with Client:* ${clientWaLink}

_Dispatched automatically via Vfinfit Lead Engine._`;
}

/**
 * Dispatches callback lead to:
 * 1. Supabase Database (callback_requests & notification tables)
 * 2. Google Sheet (via Webhook / Apps Script relay)
 * 3. WhatsApp (direct payload to +91 9905358035)
 */
export async function submitCallbackLead({ name, phone, topic, preferredTime }) {
  const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const leadData = {
    id: crypto.randomUUID(),
    name,
    phone,
    topic,
    preferred_time: preferredTime,
    status: 'PENDING',
    created_at: new Date().toISOString(),
    formatted_time: timestamp
  };

  const results = {
    supabase: false,
    googleSheet: false,
    whatsappUrl: ''
  };

  // 1. Save to Supabase (callback_requests & notification)
  try {
    const { error: notifErr } = await supabase.from("notification").insert({
      id: leadData.id,
      title: `Call Back: ${name}`,
      message: `${name} (${phone}) requested callback regarding ${topic}. Preference: ${preferredTime}.`,
      type: "CALLBACK_REQUEST",
      is_read: false,
      updated_at: leadData.created_at
    });

    // Also attempt inserting into callback_requests table if schema exists
    try {
      await supabase.from("callback_requests").insert(leadData);
    } catch (e) {}

    if (!notifErr) results.supabase = true;
  } catch (err) {
    console.warn("Supabase lead insertion error:", err);
  }

  // 2. Save to Google Sheet via Webhook
  const sheetWebhook = getGoogleSheetWebhook();
  if (sheetWebhook) {
    try {
      const payload = {
        Timestamp: timestamp,
        Name: name,
        Phone: phone,
        Topic: topic,
        PreferredTime: preferredTime || 'Immediate',
        Source: 'Vfinfit Website Call Back Form',
        Status: 'New Lead'
      };

      await fetch(sheetWebhook, {
        method: 'POST',
        mode: 'no-cors', // Standard Google Apps Script cross-origin POST
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      results.googleSheet = true;
    } catch (sheetErr) {
      console.warn("Google Sheet webhook dispatch error:", sheetErr);
    }
  }

  // 3. Generate WhatsApp Link for 9905358035
  const waMessage = formatLeadWhatsAppMessage({ name, phone, topic, preferredTime, timestamp });
  results.whatsappUrl = `https://wa.me/${LEAD_WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;

  // Also log locally in Lead Register for offline recovery
  try {
    const existing = JSON.parse(localStorage.getItem('vfinfit_callback_leads') || '[]');
    existing.unshift(leadData);
    localStorage.setItem('vfinfit_callback_leads', JSON.stringify(existing.slice(0, 100)));
  } catch (e) {}

  return results;
}
