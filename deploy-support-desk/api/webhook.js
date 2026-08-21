export default async function handler(req, res) {
  // Allow cross-origin requests from any mobile/desktop browser
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Meta Webhook Verification (GET)
  if (req.method === 'GET') {
    const mode = req.query?.['hub.mode'];
    const challenge = req.query?.['hub.challenge'];

    if (mode === 'subscribe') {
      return res.status(200).send(challenge);
    }
    return res.status(200).send("Meta Webhook Endpoint Active");
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    let payload = req.body || {};
    if (typeof payload === 'string') {
      try { payload = JSON.parse(payload); } catch (e) {}
    }
    const { ticketId, employeeName, whatsappNumber, employeeRole, requestCategory, priority, roleCustomization, issueDescription } = payload;

    // 1. Forward to local n8n if accessible on local machine
    fetch('http://localhost:5678/webhook/support-ticket', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(() => null);

    // 2. Prepare default structured WhatsApp notification text
    let summaryText = `🚨 *VFinFit Support Ticket Alert*\n\n📌 *Ticket ID:* ${ticketId || 'TKT-2026'}\n👤 *Employee:* ${employeeName || 'Staff Member'} (${employeeRole || 'AGENT'})\n📱 *Phone:* ${whatsappNumber || 'N/A'}\n⚡ *Priority:* ${priority || 'MEDIUM'}\n\n💡 *Role Customizations Requested:*\n${roleCustomization || 'None requested'}\n\n📝 *Technical Support Description:*\n${issueDescription || 'No description provided'}`;

    // 3. OpenAI GPT-4o-mini Summarization (if API key available)
    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (openaiApiKey && openaiApiKey.startsWith("sk-")) {
      try {
        const aiRes = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${openaiApiKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: "You are the VFinFit AI Assistant. Summarize employee technical support tickets and role customization requests into a clean, concise WhatsApp alert message with emojis."
              },
              {
                role: "user",
                content: `Ticket ID: ${ticketId}\nEmployee: ${employeeName}\nRole: ${employeeRole}\nPhone: ${whatsappNumber}\nCategory: ${requestCategory}\nPriority: ${priority}\nRole Customization Requested: ${roleCustomization}\nTechnical Issue: ${issueDescription}`
              }
            ],
            temperature: 0.3
          })
        });
        if (aiRes.ok) {
          const aiJson = await aiRes.json();
          if (aiJson.choices?.[0]?.message?.content) {
            summaryText = aiJson.choices[0].message.content;
          }
        }
      } catch (e) {
        console.warn("OpenAI summarize fallback:", e);
      }
    }

    // 4. Dispatch directly to Meta WhatsApp Cloud API
    const metaToken = process.env.META_WHATSAPP_CLOUD_API_TOKEN || "EAGHzvnfwkT8BSUihsQosd0zmi6PXlWlDCL9zZCIkWfg9ptmmDjamLjd3zHJB5lxZBXYjKGP8y2E1M5R0mE5V6YjTi9MHV5XL35FybmZBHCiT8mTXfWt2zd74EwkzHIs3GqI5Q4wdTLkKt6X46ZCmdKhHeCGpig9KPUfhZAEYKidcGtRxA2K7Dt6JdevjblGZAVZBQZDZD";
    const phoneId = process.env.META_WHATSAPP_PHONE_NUMBER_ID || "1178601808679132";


    const recipientPhone = "919905358035";

    const waRes = await fetch(`https://graph.facebook.com/v18.0/${phoneId}/messages`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${metaToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: recipientPhone,
        type: "text",
        text: {
          preview_url: false,
          body: summaryText
        }
      })
    });

    const waJson = await waRes.json().catch(() => null);

    return res.status(200).json({
      ok: true,
      ticketId,
      whatsappDelivered: waRes.ok,
      metaResponse: waJson
    });
  } catch (error) {
    console.error("Webhook processing error:", error);
    return res.status(500).json({ error: error.message });
  }
}
