const normalizePhone = value => {
  let phone = String(value || '').replace(/\D/g, '');
  if (phone.length === 10) phone = '91' + phone;
  return phone;
};

async function sendWaAkg({ phone, text, env = process.env, fetchImpl = fetch }) {
  const base = String(env.WA_AKG_BASE_URL || '').replace(/\/$/, '');
  const session = String(env.WA_AKG_SESSION_ID || '').trim();
  const key = String(env.WA_AKG_API_KEY || '').trim();
  const jid = normalizePhone(phone);
  if (!base || !session || !key) return { ok: false, skipped: true, error: 'WA-AKG is not configured.' };
  if (!/^91[6-9]\d{9}$/.test(jid)) return { ok: false, skipped: true, error: 'Recipient phone is invalid.' };
  const url = `${base}/api/messages/${encodeURIComponent(session)}/${encodeURIComponent(jid + '@s.whatsapp.net')}/send`;
  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': key },
      body: JSON.stringify({ message: { text: String(text || '').slice(0, 4096) } }),
      signal: AbortSignal.timeout(12000)
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return { ok: false, error: `WA-AKG HTTP ${response.status}`, response: body };
    return { ok: true, provider: 'wa-akg', id: body.id || body.messageId || body.key?.id || null, response: body };
  } catch (error) { return { ok: false, error: `WA-AKG request failed: ${error.message}` }; }
}

module.exports = { sendWaAkg, normalizePhone };
