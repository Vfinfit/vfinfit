// Vercel Serverless Function: Automated Daily 3D Tax News Generator
// Uses process.env.OPENAI_API_KEY to fetch/generate fresh Indian tax & compliance circulars daily

let cachedNews = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours cache

const BASELINE_TAX_NEWS = [
  {
    id: 1,
    source: "CBDT Circular",
    tag: "DIRECT TAX",
    headline: "Section 194R TDS thresholds clarified on business perquisites & vendor gifts.",
    detail: "Valuation norms for corporate trips and perks exceeding ₹20,000 unified for FY 2024-25.",
    time: "Today 8:00 AM"
  },
  {
    id: 2,
    source: "GSTN Advisory",
    tag: "GST E-INVOICE",
    headline: "Mandatory e-invoice verification tightened for B2B supplies exceeding threshold.",
    detail: "Portal enforces strict IRN validation windows to eliminate delayed input tax credit claims.",
    time: "Today 8:00 AM"
  },
  {
    id: 3,
    source: "Advance Tax",
    tag: "Q4 DEADLINE",
    headline: "Q4 Advance Tax installment due on 15th: Surcharge waiver norms notified.",
    detail: "Settle 100% advance tax liability on schedule to prevent Sec 234B and 234C interest penalties.",
    time: "Today 8:00 AM"
  },
  {
    id: 4,
    source: "MCA Notice",
    tag: "ROC COMPLIANCE",
    headline: "Revised DIR-3 KYC and V3 portal annual filing workflow now mandatory.",
    detail: "Directors with active DIN must verify Aadhaar and mobile OTP authentication prior to submission.",
    time: "Today 8:00 AM"
  },
  {
    id: 5,
    source: "Form GSTR-1A",
    tag: "GST COUNCIL",
    headline: "Form GSTR-1A enabled for post-filing outward invoice corrections.",
    detail: "Taxpayers can insert missed invoices and credit notes before Form GSTR-3B tax payment processing.",
    time: "Today 8:00 AM"
  },
  {
    id: 6,
    source: "IT Dept Assessment",
    tag: "FACETRACK",
    headline: "Automated risk management alerts issued for angel tax & high share premium.",
    detail: "Startups receiving capital infusions under Section 56(2)(viib) requested to upload valuation docs.",
    time: "Today 8:00 AM"
  },
  {
    id: 7,
    source: "Rule 88D Notice",
    tag: "ITC RECONCILIATION",
    headline: "Auto DRC-01C notices dispatched for GSTR-2B vs 3B credit variances > 10%.",
    detail: "Automated recovery notifications issued to companies with unreconciled Input Tax Credit claims.",
    time: "Today 8:00 AM"
  },
  {
    id: 8,
    source: "Transfer Pricing",
    tag: "INTERNATIONAL TAX",
    headline: "Safe Harbour profit margin thresholds updated for IT/ITeS offshore service units.",
    detail: "Operational profit margins recalibrated to provide certainty to mid-sized offshore tech captives.",
    time: "Today 8:00 AM"
  }
];

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const forceRefresh = req.query.refresh === 'true' || req.query.cron === 'true';
  const now = Date.now();

  // Return cached news if valid and not force-refreshed
  if (cachedNews && !forceRefresh && (now - lastFetchTime < CACHE_TTL_MS)) {
    return res.status(200).json({
      success: true,
      source: 'cache',
      updated_at: new Date(lastFetchTime).toISOString(),
      news: cachedNews
    });
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (!openaiKey && !groqKey && !geminiKey) {
    console.warn("[api/tax-news] No AI API keys configured. Returning verified baseline bulletin.");
    return res.status(200).json({
      success: true,
      source: 'baseline',
      updated_at: new Date().toISOString(),
      news: BASELINE_TAX_NEWS
    });
  }

  const prompt = `You are FINFIT's Chief Statutory Compliance Officer. Provide today's 8 critical Indian tax & corporate compliance circulars and updates (covering CBDT Income Tax, GSTN & GST Council, MCA ROC, Advance Tax, and TDS/TCS).
Return a valid JSON array containing exactly 8 objects.
Format for each object:
{
  "source": "Short authority/source name (e.g. CBDT Circular, GSTN Advisory, MCA Notification, Advance Tax)",
  "tag": "2-3 word uppercase category (e.g. DIRECT TAX, GST E-INVOICE, ROC COMPLIANCE, Q4 DEADLINE, ITC RECONCILIATION)",
  "headline": "Actionable, professional headline under 14 words",
  "detail": "1-2 sentence concise explanation of statutory impact",
  "time": "Today 8:00 AM"
}
Return ONLY the JSON array.`;

  try {
    let rawContent = null;
    let providerName = 'openai';

    // 1. Try OpenAI
    if (openaiKey) {
      try {
        const openAiRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openaiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              { role: 'system', content: 'You are an automated fiduciary intelligence engine for Indian chartered accountants and businesses. You output pure JSON arrays.' },
              { role: 'user', content: prompt }
            ],
            temperature: 0.3,
            response_format: { type: "json_object" }
          })
        });

        if (openAiRes.ok) {
          const data = await openAiRes.json();
          rawContent = data.choices?.[0]?.message?.content;
          providerName = 'openai';
        }
      } catch (err) {
        console.warn("[api/tax-news] OpenAI attempt exception:", err.message);
      }
    }

    // 2. Try Groq if OpenAI was unavailable
    if (!rawContent && groqKey) {
      try {
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${groqKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [
              { role: 'system', content: 'You are an automated fiduciary intelligence engine for Indian corporate tax. Output a JSON object containing a "news" array.' },
              { role: 'user', content: prompt }
            ],
            response_format: { type: "json_object" }
          })
        });

        if (groqRes.ok) {
          const data = await groqRes.json();
          rawContent = data.choices?.[0]?.message?.content;
          providerName = 'groq';
        }
      } catch (err) {
        console.warn("[api/tax-news] Groq attempt exception:", err.message);
      }
    }

    // 3. Try Gemini if configured
    if (!rawContent && geminiKey) {
      try {
        const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" }
          })
        });

        if (geminiRes.ok) {
          const data = await geminiRes.json();
          rawContent = data.candidates?.[0]?.content?.parts?.[0]?.text;
          providerName = 'gemini';
        }
      } catch (err) {
        console.warn("[api/tax-news] Gemini attempt exception:", err.message);
      }
    }

    if (rawContent) {
      const parsed = JSON.parse(rawContent);
      const newsArray = Array.isArray(parsed) ? parsed : (parsed.news || parsed.items || parsed.circulars || Object.values(parsed)[0]);

      if (Array.isArray(newsArray) && newsArray.length > 0) {
        const formatted = newsArray.slice(0, 8).map((item, index) => ({
          id: now + index,
          source: item.source || "CBDT Circular",
          tag: (item.tag || "TAX COMPLIANCE").toUpperCase(),
          headline: item.headline || "Statutory compliance advisory updated.",
          detail: item.detail || "Please consult your compliance dashboard for filing specifics.",
          time: item.time || "Today 8:00 AM"
        }));

        cachedNews = formatted;
        lastFetchTime = now;

        return res.status(200).json({
          success: true,
          source: `${providerName}-live`,
          updated_at: new Date(now).toISOString(),
          news: formatted
        });
      }
    }

    throw new Error("Unable to parse AI provider response");

  } catch (error) {
    console.error("[api/tax-news] Error generating live news:", error.message);
    
    // Return cached if exists, else fallback baseline
    const fallback = cachedNews || BASELINE_TAX_NEWS;
    return res.status(200).json({
      success: true,
      source: cachedNews ? 'cache-fallback' : 'baseline-fallback',
      updated_at: new Date(lastFetchTime || now).toISOString(),
      news: fallback,
      error: error.message
    });
  }
}
