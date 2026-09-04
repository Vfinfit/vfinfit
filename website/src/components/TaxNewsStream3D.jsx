import React, { useState, useEffect } from 'react';
import { Clock, ChevronRight } from 'lucide-react';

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
  const [lastUpdated, setLastUpdated] = useState('Today, 08:00 AM');
  const [nextRunStr, setNextRunStr] = useState('Tomorrow, 08:00 AM IST');

  // Automatically fetch fresh tax circulars from backend /api/tax-news
  const fetchAutomatedNews = async (force = false) => {
    try {
      setIsLoading(true);
      const url = force ? '/api/tax-news?refresh=true' : '/api/tax-news';
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data?.news && Array.isArray(data.news) && data.news.length > 0) {
          setNews(data.news);
          if (data.updated_at) {
            const d = new Date(data.updated_at);
            setLastUpdated(`Today, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
          }
        }
      }
    } catch (err) {
      console.warn("Backend tax news fetch notice:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch from automated backend
    fetchAutomatedNews();

    // Next run calculation (8:00 AM IST daily)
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
    </>
  );
}
