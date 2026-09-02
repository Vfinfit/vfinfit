import React, { useState } from 'react';
import { useOS } from '../../context/OSContext';
import { Bot, X, Send, Sparkles, AlertCircle, ArrowRight, CheckCircle } from 'lucide-react';

export default function FinBotCopilotDock() {
  const { isFinBotOpen, setIsFinBotOpen, activeRole, askFinBot, setIsTaskModalOpen, setIsSearchOpen } = useOS();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'm1',
      sender: 'bot',
      text: `Hello! I am **FinBot**, your VFinFit AI Copilot. Operating in **${activeRole} Mode** with live, role-permissioned company context.\n\nHow can I help you accelerate your workflow today?`,
      suggestions: ['What needs attention today?', 'Summarize company performance', 'Check delayed applications'],
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);

  if (!isFinBotOpen) return null;

  const handleSend = (textToSend) => {
    const query = textToSend || input;
    if (!query.trim()) return;

    const userMsg = { id: `m_${Date.now()}`, sender: 'user', text: query };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const response = askFinBot(query);
      setMessages((prev) => [
        ...prev,
        {
          id: `m_bot_${Date.now()}`,
          sender: 'bot',
          text: response.answer,
          suggestions: response.suggestions,
        },
      ]);
      setIsTyping(false);
    }, 600);
  };

  const handleSuggestionClick = (sug) => {
    if (sug.includes('Task')) {
      setIsTaskModalOpen(true);
    } else if (sug.includes('Search') || sug.includes('Find')) {
      setIsSearchOpen(true);
    } else {
      handleSend(sug);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 w-96 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col h-[560px] animate-slideUp">
      {/* Copilot Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-900 to-indigo-900 text-white">
        <div className="flex items-center space-x-2.5">
          <div className="p-1.5 bg-blue-500/20 border border-blue-400/30 rounded-lg text-blue-300">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-sm font-bold">FinBot Copilot</span>
              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-blue-500/30 text-blue-200 uppercase">
                {activeRole}
              </span>
            </div>
            <p className="text-[11px] text-blue-200/80">Role-gated AI workspace assistant</p>
          </div>
        </div>
        <button
          onClick={() => setIsFinBotOpen(false)}
          className="p-1 text-blue-200 hover:text-white rounded-lg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/50">
        {messages.map((m) => (
          <div key={m.id} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-blue-600 text-white rounded-br-none shadow-sm'
                  : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none shadow-sm'
              }`}
            >
              <div className="whitespace-pre-line">{m.text}</div>
            </div>

            {/* Suggestions Chips */}
            {m.suggestions && m.suggestions.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {m.suggestions.map((sug, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSuggestionClick(sug)}
                    className="flex items-center space-x-1 px-2.5 py-1 text-[11px] font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200/60 rounded-full transition-all"
                  >
                    <Sparkles className="w-3 h-3 text-blue-500" />
                    <span>{sug}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {isTyping && (
          <div className="flex items-center space-x-1.5 p-2 bg-white rounded-xl border border-slate-200 w-24">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
          </div>
        )}
      </div>

      {/* Safety Notice & Human in the loop */}
      <div className="px-3 py-1 bg-amber-50 border-t border-amber-100 flex items-center text-[10px] text-amber-800">
        <AlertCircle className="w-3 h-3 text-amber-600 mr-1.5 shrink-0" />
        <span>High-impact actions (budget, refunds, status changes) require your explicit review.</span>
      </div>

      {/* Input Box */}
      <div className="p-3 bg-white border-t border-slate-200 flex items-center space-x-2">
        <input
          type="text"
          placeholder={`Ask FinBot about ${activeRole.toLowerCase()} data or workflows...`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
        />
        <button
          onClick={() => handleSend()}
          disabled={!input.trim()}
          className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
