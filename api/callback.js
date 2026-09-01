// Vercel Serverless Function to relay Call Back leads to n8n Webhook / Google Sheets
export default async function handler(req, res) {
  // Set CORS headers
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
    const webhookUrls = [
      process.env.N8N_CALLBACK_WEBHOOK_URL,
      "https://rebuilt-penalize-dangle.ngrok-free.dev/webhook-test/vfinfit-callback-lead",
      "https://rebuilt-penalize-dangle.ngrok-free.dev/webhook/vfinfit-callback-lead"
    ].filter(Boolean);

    await Promise.allSettled(
      webhookUrls.map(url =>
        fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(lead)
        })
      )
    );

    return res.status(200).json({
      success: true,
      message: "Lead received and forwarded to n8n automation pipeline",
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("[api/callback] Error processing lead:", error);
    return res.status(500).json({ error: "Failed to process lead" });
  }
}
