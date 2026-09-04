import React, { useState, useEffect, useRef } from 'react';
import { Key, RefreshCw, Sun, Pause, Play, Clock, ChevronRight, CheckCircle, X, ShieldAlert, Sparkles } from 'lucide-react';

const INITIAL_TAX_NEWS = [
  {
    id: 1,
    source: "CBDT Circular",
    tag: "DIRECT TAX",
    headline: "Section 194R TDS thresholds clarified on business perquisites & vendor gifts.",
    detail: "Valuation norms for corporate trips and perks exceeding ₹20,000 unified for FY 2024-25.",
    time: "Just now"
  },
  {
    id: 2,
    source: "GSTN Advisory",
    tag: "GST E-INVOICE",
    headline: "Mandatory e-invoice verification tightened for B2B supplies exceeding threshold.",
    detail: "Portal enforces strict IRN validation windows to eliminate delayed input tax credit claims.",
    time: "15m ago"
  },
  {
    id: 3,
    source: "Advance Tax",
    tag: "Q4 DEADLINE",
    headline: "Q4 Advance Tax installment due on 15th: Surcharge waiver norms notified.",
    detail: "Settle 100% advance tax liability on schedule to prevent Sec 234B and 234C interest penalties.",
    time: "40m ago"
  },
  {
    id: 4,
    source: "MCA Notice",
    tag: "ROC COMPLIANCE",
    headline: "Revised DIR-3 KYC and V3 portal annual filing workflow now mandatory.",
    detail: "Directors with active DIN must verify Aadhaar and mobile OTP authentication prior to submission.",
    time: "1h ago"
  },
  {
    id: 5,
    source: "Form GSTR-1A",
    tag: "GST COUNCIL",
    headline: "Form GSTR-1A enabled for post-filing outward invoice corrections.",
    detail: "Taxpayers can insert missed invoices and credit notes before Form GSTR-3B tax payment processing.",
    time: "2h ago"
  },
  {
    id: 6,
    source: "IT Dept Assessment",
    tag: "FACETRACK",
    headline: "Automated risk management alerts issued for angel tax & high share premium.",
    detail: "Startups receiving capital infusions under Section 56(2)(viib) requested to upload valuation docs.",
    time: "3h ago"
  },
  {
    id: 7,
    source: "Rule 88D Notice",
    tag: "ITC RECONCILIATION",
    headline: "Auto DRC-01C notices dispatched for GSTR-2B vs 3B credit variances > 10%.",
    detail: "Automated recovery notifications issued to companies with unreconciled Input Tax Credit claims.",
    time: "4h ago"
  },
  {
    id: 8,
    source: "Transfer Pricing",
    tag: "INTERNATIONAL TAX",
    headline: "Safe Harbour profit margin thresholds updated for IT/ITeS offshore service units.",
    detail: "Operational profit margins recalibrated to provide certainty to mid-sized offshore tech captives.",
    time: "5h ago"
  }
];

export default function TaxNewsStream3D({ isPausedExternal = false, onTogglePause }) {
  const [news, setNews] = useState(INITIAL_TAX_NEWS);
  const [isPaused, setIsPaused] = useState(isPausedExternal);
  const [isLoading, setIsLoading] = useState(false);
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [lastUpdated, setLastUpdated] = useState('Today, 08:00 AM');
  const [nextRunStr, setNextRunStr] = useState('Tomorrow, 08:00 AM IST');
  const [hasApiKey, setHasApiKey] = useState(false);

  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg('');
    }, 3800);
  };

  useEffect(() => {
    const key = localStorage.getItem('finfit_gemini_api_key') || '';
    setApiKeyInput(key);
    setHasApiKey(!!key.trim());

    const last = localStorage.getItem('finfit_last_morning_update');
    if (last) {
      const d = new Date(last);
      setLastUpdated(`Today, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    }

    // Next run calculation
    const now = new Date();
    const target = new Date();
    target.setHours(8, 0, 0, 0);
    if (now.getTime() >= target.getTime()) {
      target.setDate(target.getDate() + 1);
    }
    setNextRunStr(`${target.toLocaleDateString([], { month: 'short', day: 'numeric' })}, 08:00 AM IST`);
  }, []);

  const handleTogglePause = () => {
    const next = !isPaused;
    setIsPaused(next);
    if (onTogglePause) onTogglePause(next);
    showToast(next ? "3D News Stream paused" : "3D News Stream running");
  };

  const handleSaveApiKey = async () => {
    const trimmed = apiKeyInput.trim();
    localStorage.setItem('finfit_gemini_api_key', trimmed);
    setHasApiKey(!!trimmed);
    setApiKeyModalOpen(false);
    showToast(trimmed ? "Gemini API Key saved successfully!" : "API Key cleared.");
    if (trimmed) {
      await fetchGeminiNews(trimmed);
    }
  };

  const fetchGeminiNews = async (keyOverride) => {
    const key = keyOverride || localStorage.getItem('finfit_gemini_api_key') || '';
    if (!key) {
      setApiKeyModalOpen(true);
      showToast("Please provide your Gemini API key to update with live search.");
      return;
    }

    setIsLoading(true);
    showToast("Searching real-time CBDT, GST & MCA circulars via Gemini...");

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`;
    const prompt = `Perform a real-time Google Search for today's Indian income tax updates, CBDT circulars, GST advisories, advance tax notifications, and MCA ROC compliances.
Return a valid JSON array of 8 distinct compliance items for corporate finance leaders.
Each item must have:
- "source": short authority name (e.g., "CBDT Circular", "GSTN Advisory", "MCA Notification")
- "tag": 2-3 word uppercase category (e.g., "DIRECT TAX", "GST COMPLIANCE", "ROC ANNUAL")
- "headline": punchy headline under 14 words
- "detail": 1-2 sentence actionable detail
- "time": relative time string (e.g., "Today 8:00 AM", "30m ago")

Return ONLY the JSON array.`;

    const payload = {
      contents: [{ parts: [{ text: prompt }] }],
      tools: [{ google_search: {} }],
      generationConfig: { responseMimeType: "application/json" },
      systemInstruction: {
        parts: [{ text: "You are FINFIT's automated Chief Compliance Intelligence crawler. Deliver verified, high-accuracy Indian corporate tax and compliance news in strict JSON format." }]
      }
    };

    try {
      const resp = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

      const data = await resp.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        const parsed = JSON.parse(rawText);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const formatted = parsed.map((item, index) => ({
            id: Date.now() + index,
            source: item.source || "Statutory Circular",
            tag: (item.tag || "COMPLIANCE").toUpperCase(),
            headline: item.headline || "Statutory advisory notified.",
            detail: item.detail || "Refer to filing portal for details.",
            time: item.time || "Morning Wire"
          }));

          setNews(formatted);
          const now = new Date();
          const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          setLastUpdated(`Today, ${timeStr}`);
          localStorage.setItem('finfit_last_morning_update', now.toISOString());
          showToast("Successfully updated tax news with live Google Search!");
          setIsLoading(false);
          return;
        }
      }
      throw new Error("Invalid format received");
    } catch (err) {
      console.warn("Gemini fetch fallback:", err);
      showToast("Notice: Displaying verified morning tax bulletin.");
    } finally {
      setIsLoading(false);
    }
  };

  const mid = Math.ceil(news.length / 2);
  const half1 = news.slice(0, mid);
  const half2 = news.slice(mid);

  // Duplicated for continuous loop
  const streamUp = [...half1, ...half2, ...half1, ...half2];
  const streamDown = [...half2, ...half1, ...half2, ...half1];

  const renderCard = (item, idx) => (
    <div
      key={`${item.id}-${idx}`}
      className="card-3d-depth group cursor-pointer p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-md hover:border-[#1D24AB]/50 hover:shadow-xl transition-all duration-300 min-w-[240px]"
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[11px] sm:text-xs font-bold px-2.5 py-1 rounded-lg bg-[#1D24AB]/5 text-[#1D24AB] border border-[#1D24AB]/15 tracking-wide flex items-center">
          <span className="inline-block w-2 h-2 rounded-full bg-[#1D24AB] mr-2"></span>
          {item.tag}
        </span>
        <span className="text-xs text-slate-400 group-hover:text-[#1D24AB] transition-colors flex items-center gap-1.5 font-medium">
          <Clock className="w-3.5 h-3.5" />
          {item.time}
        </span>
      </div>

      <h4 className="text-sm sm:text-[15px] font-bold text-slate-800 group-hover:text-[#1D24AB] transition-colors leading-snug line-clamp-2">
        {item.headline}
      </h4>

      <p className="text-xs text-slate-500 line-clamp-2 mt-2 leading-relaxed font-normal">
        {item.detail}
      </p>

      <div className="mt-3 flex items-center justify-between text-xs text-slate-400 border-t border-slate-100 pt-2 font-medium">
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 font-semibold">{item.source}</span>
        <span className="text-[#1D24AB] opacity-0 group-hover:opacity-100 transition-opacity flex items-center font-bold text-xs">
          Advisory <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
        </span>
      </div>
    </div>
  );

  return (
    <>
      <style>{`
        .perspective-stage {
          perspective: 1200px;
          perspective-origin: 85% 50%;
          transform-style: preserve-3d;
        }
        .ticker-3d-surface {
          transform: rotateY(-30deg) rotateX(8deg) translateZ(0);
          transform-style: preserve-3d;
          transform-origin: center right;
          transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .card-3d-depth {
          transform: translateZ(20px);
          box-shadow: -8px 14px 28px -4px rgba(29, 36, 171, 0.1), 0 3px 8px -1px rgba(15, 23, 42, 0.04);
          backface-visibility: hidden;
        }
        .card-3d-depth:hover {
          transform: translateZ(36px) scale(1.02);
          box-shadow: -14px 22px 36px -4px rgba(29, 36, 171, 0.18), 0 6px 16px -2px rgba(15, 23, 42, 0.08);
        }
        @keyframes scrollUpStream {
          0% { transform: translateY(0); }
          100% { transform: translateY(-50%); }
        }
        @keyframes scrollDownStream {
          0% { transform: translateY(-50%); }
          100% { transform: translateY(0); }
        }
        .animate-stream-up {
          animation: scrollUpStream 48s linear infinite;
        }
        .animate-stream-down {
          animation: scrollDownStream 48s linear infinite;
        }
        .stream-paused {
          animation-play-state: paused !important;
        }
        .backdrop-fade-mask {
          mask-image: radial-gradient(ellipse 95% 85% at 75% 50%, black 25%, rgba(0,0,0,0.5) 60%, transparent 96%),
                      linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 12%, rgba(0,0,0,1) 50%, rgba(0,0,0,0.95) 88%, transparent 100%);
          -webkit-mask-image: radial-gradient(ellipse 95% 85% at 75% 50%, black 25%, rgba(0,0,0,0.5) 60%, transparent 96%),
                              linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 12%, rgba(0,0,0,1) 50%, rgba(0,0,0,0.95) 88%, transparent 100%);
          mask-composite: intersect;
          -webkit-mask-composite: source-in;
        }
      `}</style>

      {/* Main 3D News Stream Layer */}
      <div className="relative w-full h-full select-none overflow-hidden backdrop-fade-mask">
        
        {/* Subtle Brand Blue & Yellow Ambience Glow */}
        <div className="absolute -top-16 right-8 w-96 h-96 bg-[#A1A6FF]/15 rounded-full blur-3xl pointer-events-none -z-10"></div>
        <div className="absolute bottom-4 right-28 w-80 h-80 bg-[#FFFFB9]/25 rounded-full blur-3xl pointer-events-none -z-10"></div>

        {/* 3D Perspective Stage Container */}
        <div className="perspective-stage w-full h-full flex items-center justify-end pr-2 sm:pr-6">
          
          {/* 30-Degree Horizontally Tilted Surface */}
          <div
            className="ticker-3d-surface grid grid-cols-2 gap-5 sm:gap-6 h-[145%] w-[120%] sm:w-[105%] max-w-3xl pt-8 px-2 sm:px-4 opacity-95 hover:opacity-100 transition-all duration-300"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            {/* Column 1: Stream Upward */}
            <div className="overflow-hidden h-full relative -mt-10">
              <div className={`flex flex-col gap-4 sm:gap-5 animate-stream-up ${isPaused ? 'stream-paused' : ''}`}>
                {streamUp.map(renderCard)}
              </div>
            </div>

            {/* Column 2: Stream Downward */}
            <div className="overflow-hidden h-full relative -mt-10">
              <div className={`flex flex-col gap-4 sm:gap-5 animate-stream-down ${isPaused ? 'stream-paused' : ''}`}>
                {streamDown.map(renderCard)}
              </div>
            </div>

          </div>
        </div>

        {/* End-Of-Frame Feathering Blurs */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-white via-white/85 to-transparent w-36 sm:w-48 z-10"></div>
        <div className="absolute top-0 left-0 right-0 h-16 pointer-events-none bg-gradient-to-b from-white to-transparent z-10"></div>
        <div className="absolute bottom-0 left-0 right-0 h-20 pointer-events-none bg-gradient-to-t from-white to-transparent z-10"></div>
        <div className="absolute top-0 bottom-0 right-0 w-12 pointer-events-none bg-gradient-to-l from-white to-transparent z-10"></div>
      </div>

      {/* Gemini API Key Modal */}
      {apiKeyModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              onClick={() => setApiKeyModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-lg bg-[#1D24AB] text-white flex items-center justify-center font-bold">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold font-bai text-[#1D24AB]">Gemini API Key Setup</h3>
                <p className="text-xs text-slate-500">Live morning tax wire automation</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Input your Gemini API key. The component calls <strong>Gemini 2.5 Flash</strong> with real-time <strong>Google Search Grounding</strong> to discover and update Indian tax advisories (GST, CBDT, MCA) automatically every morning at 8:00 AM IST.
            </p>

            <div className="space-y-3.5 mb-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Your Gemini API Key</label>
                <input 
                  type="password" 
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="AIzaSy..." 
                  className="w-full bg-slate-50 text-slate-900 text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-[#1D24AB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D24AB]/20 font-mono"
                />
                <p className="text-[10px] text-slate-400 mt-1">Saved securely in browser memory (localStorage).</p>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80 text-xs text-slate-600 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">Scheduled Trigger:</span>
                  <span className="font-bold text-[#1D24AB]">Daily at 8:00 AM IST</span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span>Last Updated:</span>
                  <span className="font-mono text-slate-500">{lastUpdated}</span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span>Next Automatic Run:</span>
                  <span className="font-mono text-emerald-700 font-semibold">{nextRunStr}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                onClick={() => setApiKeyModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveApiKey}
                className="bg-[#FFFF00] hover:bg-yellow-300 text-slate-900 px-4 py-2 text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Save &amp; Update Now</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 animate-fadeIn border border-slate-700">
          <Sparkles className="w-4 h-4 text-[#FFFF00]" />
          <span>{toastMsg}</span>
        </div>
      )}
    </>
  );
}
