// A single server-owned callback relay. Never accept destination URLs from a browser.
const { randomUUID } = require('node:crypto');

const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const sheetSafe = value => /^[=+\-@\t\r]/.test(String(value)) ? "'" + value : value;

async function post(url, payload, headers = {}) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('Webhook must use HTTPS');
  const response = await fetch(parsed, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(payload), signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Delivery returned HTTP ' + response.status);
  return response;
}

async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }
  const origin = req.headers?.origin;
  const trusted = (process.env.TRUSTED_ORIGINS || '').split(',').map(v => v.trim()).filter(Boolean);
  const host = req.headers?.['x-forwarded-host'] || req.headers?.host;
  if (origin) {
    try {
      if (new URL(origin).host !== host && !trusted.includes(origin)) {
        return res.status(403).json({ success: false, error: 'Origin not allowed' });
      }
    } catch { return res.status(403).json({ success: false, error: 'Origin not allowed' }); }
  }
  let lead;
  try { lead = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
  catch { return res.status(400).json({ success: false, error: 'Invalid request body' }); }
  if (!lead || typeof lead !== 'object') return res.status(400).json({ success: false, error: 'Invalid request body' });
  const name = text(lead.name || lead.Name, 120);
  const email = text(lead.email || lead.Email, 254).toLowerCase();
  let phone = text(lead.phone || lead.Phone, 40).replace(/\D/g, '');
  if (phone.length === 10) phone = '91' + phone;
  if (name.length < 2 || !/^91[6-9]\d{9}$/.test(phone) || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return res.status(400).json({ success: false, error: 'Enter your name, a valid Indian mobile number and a valid email if provided.' });
  }
  const topic = text(lead.topic || lead.Topic, 240) || 'General consultation';
  const preferredTime = text(lead.preferredTime || lead.PreferredTime, 120) || 'During business hours';
  const timestamp = new Date().toISOString();
  const requestId = /^[0-9a-f-]{36}$/i.test(lead.requestId || '') ? lead.requestId : randomUUID();
  const source = 'Vfinfit website';
  const payload = { RequestId: requestId, Name: name, Email: email, Phone: '+' + phone, Topic: topic, PreferredTime: preferredTime, Timestamp: timestamp, Source: source };
  const channels=process.env.N8N_CALLBACK_WEBHOOK_URL?['workflow']:[...(process.env.GOOGLE_SHEET_WEBHOOK_URL?['sheet']:[]),...(process.env.CALLBACK_ADVISOR_PHONE?['whatsapp']:[])];
  try {
    if(!await require('../ai-agent/server/server/auth-rate-limit').distributedAllowed(req,{scope:'callback',limit:5,windowMs:60000}))return res.status(429).json({success:false,error:'Too many requests. Please try again shortly.'});
    const store=require('../ai-agent/server/server/store').createStore();
    await store.call('/rest/v1/rpc/portal_capture_callback',{method:'POST',body:JSON.stringify({record:{id:requestId,name,email:email||null,phone:'+'+phone,topic,preferred_time:preferredTime,source},delivery_payload:payload,channels})});
  } catch {
    return res.status(503).json({ success: false, error: 'We could not save your callback request. Please try again or call our team.' });
  }
  return res.status(201).json({ success: true, requestId, message: 'Your callback request has been received.' });
}

module.exports = handler;

