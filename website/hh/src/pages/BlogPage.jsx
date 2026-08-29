import React, { useState, useEffect, useRef } from 'react';
import { Clock, BookOpen, MessageSquare, Send, ChevronUp, Share2, Bookmark } from 'lucide-react';

const blogPost = {
  title: 'How Vfinfit\'s Deposit Protection Actually Works: A Technical Deep-Dive',
  author: 'Vfinfit Compliance Team',
  date: 'August 29, 2026',
  readTime: '12 min read',
  category: 'Trust Infrastructure',
  content: [
    { type: 'p', text: 'In an industry where "your funds are safe" has become meaningless marketing copy, we believe transparency demands technical specificity. This article explains — line by line — how Vfinfit\'s deposit protection architecture works, why your money cannot be touched by corporate operations, and how government insurance applies.' },
    { type: 'h2', text: '1. Statutory Trust Architecture' },
    { type: 'p', text: 'Every rupee, dollar, and pound deposited through Vfinfit is held in what regulators call a "statutory trust" — a legally ring-fenced account at a Tier-1 bank that is completely separate from Vfinfit\'s corporate accounts. Under FCA CASS 7 rules and US banking law, these funds cannot be used as collateral, lent out, or mixed with company money under any circumstances.' },
    { type: 'p', text: 'Our primary custodian for USD deposits is JPMorgan Chase (FDIC member since 1933, Total Assets: $3.9T). For GBP deposits, we use Barclays PLC (FSCS member, Total Assets: £1.5T). Each custodian relationship is audited quarterly by independent auditors.' },
    { type: 'h2', text: '2. Pass-Through FDIC/FSCS Insurance' },
    { type: 'p', text: 'When your funds sit in a JPMorgan statutory trust account, FDIC pass-through insurance applies. This means each eligible depositor is covered up to $250,000 — the insurance "looks through" Vfinfit\'s omnibus account to the underlying beneficial owner (you).' },
    { type: 'p', text: 'Similarly, for UK deposits at Barclays, FSCS protection covers up to £85,000 per depositor. This is government-backed insurance — not a private guarantee. If the custodian bank fails, the government insurance fund pays you directly.' },
    { type: 'h2', text: '3. Zero Corporate Contagion' },
    { type: 'p', text: 'Perhaps the most critical question: "What happens if Vfinfit itself goes bankrupt?" The answer is legally simple: nothing happens to your money. Because client funds are held off-balance-sheet in statutory trusts, they are not available to Vfinfit\'s creditors in any insolvency proceeding.' },
    { type: 'p', text: 'An independent insolvency practitioner would distribute all client funds back to their rightful owners — with zero haircut. This is not a promise; it\'s a legal requirement enforced by banking regulators.' },
    { type: 'h2', text: '4. Real-Time Verification' },
    { type: 'p', text: 'We publish a cryptographic Proof of Reserves every month, independently attested by our auditor. You can verify the custody key hash on our Trust Center page at any time. Additionally, our Regulatory Verifier tool allows you to check our active licenses, insurance certificates, and SOC 2 audit status in real-time.' },
    { type: 'h2', text: '5. The Bottom Line' },
    { type: 'p', text: 'Trust isn\'t a design choice at Vfinfit — it\'s an engineering discipline. Every architectural decision, from statutory trust structuring to zero-knowledge document storage, is designed to make your money provably safer than it was yesterday. We believe this level of transparency should be the industry standard, not the exception.' },
  ],
};

export default function BlogPage() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [aiInput, setAiInput] = useState('');
  const [aiResponses, setAiResponses] = useState([]);
  const contentRef = useRef(null);

  // Scroll progress
  useEffect(() => {
    const handleScroll = () => {
      if (!contentRef.current) return;
      const el = contentRef.current;
      const rect = el.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      const totalScrollable = el.scrollHeight - windowHeight;
      const scrolled = Math.max(0, -rect.top);
      setScrollProgress(Math.min(1, scrolled / totalScrollable));
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleAiSubmit = (e) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    setAiResponses(prev => [
      ...prev,
      { q: aiInput, a: 'Vfinfit\'s statutory trust architecture ring-fences your money with Tier-1 bank custodians (JPMorgan Chase / Barclays PLC). Pass-through FDIC ($250k) and FSCS (£85k) insurance applies directly to you.' }
    ]);
    setAiInput('');
  };

  return (
    <div className="text-slate-900 bg-white">
      {/* Blog 5 — Scroll progress bar */}
      <div className="fixed top-0 left-0 right-0 h-[3px] z-[60]">
        <div
          className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-75"
          style={{ width: `${scrollProgress * 100}%` }}
        />
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 pb-28" ref={contentRef}>
        
        {/* Article header with cropped logo */}
        <div className="space-y-4 mb-10">
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200">
            {blogPost.category}
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-slate-900 leading-tight">
            {blogPost.title}
          </h1>
          <div className="flex items-center gap-4 text-xs text-slate-500 font-medium">
            <span className="flex items-center gap-2">
              <img src="/logo.jpg" alt="Vfinfit" className="w-6 h-6 rounded-full object-cover border border-slate-200" />
              <strong className="text-slate-900">{blogPost.author}</strong>
            </span>
            <span>{blogPost.date}</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> {blogPost.readTime}
            </span>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button className="px-3.5 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors flex items-center gap-1.5 shadow-sm">
              <Share2 className="w-3.5 h-3.5" /> Share
            </button>
            <button className="px-3.5 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors flex items-center gap-1.5 shadow-sm">
              <Bookmark className="w-3.5 h-3.5" /> Save
            </button>
          </div>
        </div>

        {/* Article content */}
        <article className="prose prose-slate prose-sm max-w-none space-y-5">
          {blogPost.content.map((block, i) => {
            if (block.type === 'h2') {
              return <h2 key={i} className="text-2xl font-black text-slate-900 mt-10 mb-3 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-600 flex-shrink-0" />
                {block.text}
              </h2>;
            }
            return <p key={i} className="text-sm md:text-base text-slate-700 leading-relaxed font-medium">{block.text}</p>;
          })}
        </article>

        {/* AI Input section (Light Mode) */}
        <div className="mt-16 border-t border-slate-200 pt-8 space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-blue-600" />
            Ask FinBot AI about this article
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Have a question about deposit protection? FinBot can explain any section in plain language.
          </p>

          {aiResponses.length > 0 && (
            <div className="space-y-3">
              {aiResponses.map((r, i) => (
                <div key={i} className="space-y-2">
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm text-blue-900 font-bold">
                    {r.q}
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm text-slate-700 leading-relaxed font-medium">
                    {r.a}
                  </div>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAiSubmit} className="flex gap-2">
            <input
              type="text"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder="e.g. How does pass-through FDIC insurance work?"
              className="flex-1 px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
            />
            <button
              type="submit"
              className="px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors shadow-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
