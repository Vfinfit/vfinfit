/** Save one callback request through the server; failures remain visible in the form. */
export async function submitCallbackLead({ name, email, phone, topic, preferredTime, consent, hp_field, requestId }) {
  const response = await fetch('/api/callback', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      email,
      phone,
      topic,
      preferredTime,
      consent: consent === true || consent === 'on' || consent === 'true',
      hp_field,
      source: 'Vfinfit Website',
      requestId: requestId || crypto.randomUUID()
    }),
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success !== true) {
    throw new Error(result?.error || 'Unable to submit your request right now. Please try again.');
  }
  return result;
}

