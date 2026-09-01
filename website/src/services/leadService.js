import { supabase } from './supabaseAuth';

// Default or configured n8n Webhook URL
export const getN8nWebhookUrl = () => {
  return localStorage.getItem('vfinfit_n8n_webhook') || 
         import.meta.env.VITE_N8N_CALLBACK_WEBHOOK_URL || 
         "http://localhost:5678/webhook/vfinfit-callback-lead";
};

/**
 * Dispatches callback lead to:
 * 1. Supabase Database (notification & callback_requests tables)
 * 2. n8n Automation Webhook (which appends to Google Sheets and sends WhatsApp alert to 9905358035)
 */
export async function submitCallbackLead({ name, phone, topic, preferredTime }) {
  const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const leadData = {
    id: crypto.randomUUID(),
    name,
    phone,
    topic,
    preferred_time: preferredTime || 'Immediate',
    status: 'PENDING',
    created_at: new Date().toISOString(),
    formatted_time: timestamp,
    source: 'Vfinfit Web Platform'
  };

  // 1. Save to Supabase (notification & callback_requests)
  try {
    await supabase.from("notification").insert({
      id: leadData.id,
      title: "New Call Back Request",
      message: `${name} (${phone}) requested a call back regarding "${topic}". Preference: ${preferredTime}.`,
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

  // 2. Dispatch to n8n Webhook (n8n handles Google Sheets + WhatsApp API in background)
  const webhookUrl = getN8nWebhookUrl();
  if (webhookUrl) {
    try {
      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Name: name,
          Phone: phone,
          Topic: topic,
          PreferredTime: preferredTime || 'Immediate',
          Timestamp: timestamp,
          Source: 'Vfinfit Website Form'
        })
      }).catch(err => console.warn("[n8n] Webhook dispatch warning:", err));
    } catch (n8nErr) {
      console.warn("n8n Webhook dispatch error:", n8nErr);
    }
  }

  return { success: true };
}
