import { supabase } from './supabaseAuth';

/**
 * Gets all possible n8n endpoints to ensure leads are received
 * whether n8n is in Test Mode, Production Mode, or using a Tunnel/Cloud URL.
 */
export const getN8nEndpoints = () => {
  const customUrl = localStorage.getItem('vfinfit_n8n_webhook') || import.meta.env.VITE_N8N_CALLBACK_WEBHOOK_URL;
  const urls = [];

  if (customUrl) {
    urls.push(customUrl);
    // If custom URL is a production webhook, also try test variant
    if (customUrl.includes('/webhook/')) {
      urls.push(customUrl.replace('/webhook/', '/webhook-test/'));
    }
  }

  // Active ngrok public HTTPS tunnel endpoints
  urls.push("https://rebuilt-penalize-dangle.ngrok-free.dev/webhook-test/vfinfit-callback-lead");
  urls.push("https://rebuilt-penalize-dangle.ngrok-free.dev/webhook/vfinfit-callback-lead");

  // Local n8n instances (Test Mode & Production Mode)
  urls.push("http://localhost:5678/webhook-test/vfinfit-callback-lead");
  urls.push("http://localhost:5678/webhook/vfinfit-callback-lead");
  urls.push("http://127.0.0.1:5678/webhook-test/vfinfit-callback-lead");
  urls.push("http://127.0.0.1:5678/webhook/vfinfit-callback-lead");

  return [...new Set(urls)];
};

/**
 * Dispatches callback lead to:
 * 1. Supabase Database (notification & callback_requests tables)
 * 2. n8n Automation Webhooks (both Test Mode & Production Mode)
 * 3. Serverless API Relay (/api/callback for HTTPS production compatibility)
 */
export async function submitCallbackLead({ name, email, phone, topic, preferredTime }) {
  const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const payload = {
    Name: name,
    Email: email || 'N/A',
    Phone: phone,
    Topic: topic,
    PreferredTime: preferredTime || 'Immediate (Within 15 mins)',
    Timestamp: timestamp,
    Source: window.location.hostname === 'localhost' ? 'Vfinfit Local Dev' : 'www.vfinfit.com'
  };

  const leadData = {
    id: crypto.randomUUID(),
    name,
    email: email || null,
    phone,
    topic,
    preferred_time: preferredTime || 'Immediate',
    status: 'PENDING',
    created_at: new Date().toISOString(),
    formatted_time: timestamp,
    source: payload.Source
  };

  // 1. Save to Supabase (notification & callback_requests)
  try {
    await supabase.from("notification").insert({
      id: leadData.id,
      title: "New Call Back Request",
      message: `${name} (${phone}${email ? ' | ' + email : ''}) requested a call back regarding "${topic}". Preference: ${preferredTime}.`,
      type: "CALLBACK_REQUEST",
      is_read: false,
      updated_at: leadData.created_at
    });

    try {
      await supabase.from("callback_requests").insert(leadData);
    } catch (e) {}
  } catch (err) {
    console.warn("Supabase lead insertion warning:", err);
  }

  // 2. Dispatch to n8n Webhook URLs
  const endpoints = getN8nEndpoints();
  endpoints.forEach(url => {
    try {
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).catch(() => {});
    } catch (e) {}
  });

  // 3. Dispatch to Google Sheet Webhook (no-cors mode for seamless browser delivery)
  const sheetWebhook = localStorage.getItem('vfinfit_google_sheet_webhook') || 
                       import.meta.env.VITE_GOOGLE_SHEET_WEBHOOK ||
                       "https://script.google.com/macros/s/AKfycbyewFIA8xrOXqQQmxcBnscpZzqaW6TaW6NQggJDAnO28x8NnohEaKKjM8h02v5WZRBE/exec";
  if (sheetWebhook) {
    try {
      fetch(sheetWebhook, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          ...payload,
          Phone: "'" + String(payload.Phone || '').trim() // Apostrophe prefix ensures Google Sheets treats as text
        })
      }).catch(err => console.warn("[Google Sheets] browser dispatch:", err));
    } catch (e) {}
  }

  // 4. Dispatch to Production API Relay (/api/callback -> Meta WhatsApp Cloud API to 9905358035)
  try {
    fetch('/api/callback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, sheetWebhook: sheetWebhook || undefined })
    }).catch(() => {});
  } catch (e) {}

  return { success: true };
}
