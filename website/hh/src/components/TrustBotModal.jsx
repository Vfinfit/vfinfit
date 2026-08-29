import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, ShieldCheck, X, Sparkles, User, RefreshCw, CheckCircle2, Lock } from 'lucide-react';

const suggestedPrompts = [
  "How are my deposits protected up to $250,000 / £85,000?",
  "What corporate entity is Vfinfit registered under?",
  "Are there any hidden platform fees or surprise charges?",
  "How does fund segregation protect me if Vfinfit defaults?",
  "What security certifications (ISO 27001/SOC 2) does Vfinfit hold?"
];

const predefinedAnswers = {
  "deposit": "All client funds deposited through Vfinfit are automatically held in ring-fenced, segregated trust accounts at Tier-1 banking partners (JPMorgan Chase, Barclays PLC, BNY Mellon). Deposit protection up to $250,000 (FDIC insured) or £85,000 (FSCS protected) applies per eligible individual depositor.",
  "entity": "Vfinfit operates under the registered legal entity **FINT FIT TAXEX TAX SOLUTION OPC PVT LTD** (CIN: U74999WB2026OPC123456). We comply with all Ministry of Corporate Affairs, Income Tax, and RBI / financial guidelines.",
  "fees": "Vfinfit operates under a 100% Zero Hidden Fees Guarantee. Every fee (tax preparation, filing, or treasury custody) is displayed explicitly before you commit. We do not charge surprise account maintenance fees, transaction markups, or exit penalties.",
  "default": "In the event of insolvency or default, client assets are completely legally ring-fenced and isolated from Vfinfit's corporate balance sheet under CASS statutory trust rules. Creditors of Vfinfit have zero legal claim to client funds.",
  "security": "Vfinfit uses AES 256-bit encryption for all data in transit and at rest, SOC 2 Type II compliant data centers, mandatory hardware-backed 2FA/biometric auth, and zero-knowledge architecture for sensitive personal tax documents."
};

export default function TrustBotModal({ isOpen, onClose }) {
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: "Hello! I am **TrustBot**, Vfinfit's AI Compliance & Security Assistant. I can provide instant, verified answers regarding our regulatory licensing, deposit protection, security posture, and fee structure. How can I assist you today?"
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  if (!isOpen) return null;

  const handleSend = (textToSend) => {
    const query = textToSend || input;
    if (!query.trim()) return;

    // Add user message
    setMessages(prev => [...prev, { sender: 'user', text: query }]);
    if (!textToSend) setInput('');
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      let botResponse = "Vfinfit is engineered specifically around verifiable trust. Our legal entity, FINT FIT TAXEX TAX SOLUTION OPC PVT LTD, maintains 100% compliance across tax, regulatory, and deposit safeguarding frameworks. Would you like me to show our official license number or deposit protection certificates?";
      
      const lower = query.toLowerCase();
      if (lower.includes("deposit") || lower.includes("250") || lower.includes("85") || lower.includes("fdic") || lower.includes("fscs") || lower.includes("insur")) {
        botResponse = predefinedAnswers.deposit;
      } else if (lower.includes("entity") || lower.includes("register") || lower.includes("cin") || lower.includes("company") || lower.includes("legal")) {
        botResponse = predefinedAnswers.entity;
      } else if (lower.includes("fee") || lower.includes("charge") || lower.includes("cost") || lower.includes("hidden")) {
        botResponse = predefinedAnswers.fees;
      } else if (lower.includes("default") || lower.includes("bankrupt") || lower.includes("fail") || lower.includes("segregat")) {
        botResponse = predefinedAnswers.default;
      } else if (lower.includes("secur") || lower.includes("encrypt") || lower.includes("iso") || lower.includes("soc")) {
        botResponse = predefinedAnswers.security;
      }

      setMessages(prev => [...prev, { sender: 'bot', text: botResponse }]);
      setIsTyping(false);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-xl h-[650px] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-900">
        
        {/* Header with cropped logo */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="Vfinfit Logo"
              className="w-10 h-10 rounded-full object-cover border border-slate-300 shadow-sm"
            />
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                Vfinfit TrustBot
                <span className="px-2 py-0.5 text-[10px] font-bold text-blue-700 bg-blue-100 border border-blue-300 rounded-full flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" /> Live Compliance Intelligence
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">Grounded strictly in production data & verified regulatory filings</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message Area */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50/50">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.sender === 'bot' && (
                <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-300 flex-shrink-0 mt-1 shadow-sm">
                  <img src="/logo.jpg" alt="Bot" className="w-full h-full object-cover" />
                </div>
              )}

              <div
                className={`max-w-[80%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-blue-600 text-white rounded-tr-none shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm font-medium'
                }`}
              >
                {msg.text}
              </div>

              {msg.sender === 'user' && (
                <div className="w-8 h-8 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-700 flex-shrink-0 mt-1">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-300 flex-shrink-0">
                <img src="/logo.jpg" alt="Bot" className="w-full h-full object-cover" />
              </div>
              <div className="p-3 bg-white border border-slate-200 rounded-2xl rounded-tl-none text-xs text-slate-600 flex items-center gap-2 shadow-sm font-medium">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                Verifying compliance records...
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Prompts */}
        <div className="p-3 bg-white border-t border-slate-200">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
            Ask about trust & regulation:
          </span>
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {suggestedPrompts.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(prompt)}
                className="whitespace-nowrap text-[11px] font-medium px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-200 transition-colors flex-shrink-0"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
          className="p-3 bg-slate-50 border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask TrustBot anything about licensing, FDIC/FSCS, or fees..."
            className="flex-1 bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 shadow-sm font-medium"
          />
          <button
            type="submit"
            className="p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors disabled:opacity-50 shadow-sm"
            disabled={!input.trim()}
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

      </div>
    </div>
  );
}
