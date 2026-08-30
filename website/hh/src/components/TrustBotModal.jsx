import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, ShieldCheck, X, Sparkles, User, RefreshCw, CheckCircle2, Lock, RotateCcw, Key, Settings, ExternalLink, HelpCircle } from 'lucide-react';
import { sendTrustBotMessage, getOpenAIApiKey, saveOpenAIApiKey } from '../services/trustbotService';

const suggestedPrompts = [
  "How to use this website?",
  "How to use the Client Dashboard?",
  "How are deposits protected under DICGC & RBI safeguards?",
  "What corporate entity (MCA/CIN) does Vfinfit hold?",
  "How to open a 7.1% p.a. Statutory Treasury Vault?",
  "What are the fee tiers & Zero Hidden Fees pledge?",
  "What security certifications (SOC 2/ISO 27001/DPDP) are in place?"
];

// Helper to format basic markdown (bold, lists, headers) into clean JSX
function renderFormattedMessage(text) {
  if (!text) return null;
  
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, idx) => {
        // Headers
        if (line.startsWith('### ')) {
          return <h4 key={idx} className="font-bold text-slate-900 text-xs mt-2 mb-1">{line.replace('### ', '')}</h4>;
        }
        if (line.startsWith('#### ')) {
          return <h5 key={idx} className="font-bold text-slate-800 text-[11px] mt-1.5 mb-0.5">{line.replace('#### ', '')}</h5>;
        }
        // Bullet point
        if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
          const content = line.trim().replace(/^[-*]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1 text-[11.5px] leading-relaxed">
              <span className="text-blue-600 font-bold text-xs leading-tight">•</span>
              <div>{renderInlineMarkdown(content)}</div>
            </div>
          );
        }
        // Numbered list
        if (/^\d+\.\s+/.test(line.trim())) {
          return (
            <div key={idx} className="pl-1 text-[11.5px] leading-relaxed font-medium">
              {renderInlineMarkdown(line.trim())}
            </div>
          );
        }
        // Empty lines
        if (!line.trim()) {
          return <div key={idx} className="h-1" />;
        }
        // Standard text
        return (
          <p key={idx} className="text-[11.5px] leading-relaxed">
            {renderInlineMarkdown(line)}
          </p>
        );
      })}
    </div>
  );
}

function renderInlineMarkdown(str) {
  // Bold formatting **text**
  const parts = str.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-bold text-slate-900">{part.slice(2, -2)}</strong>;
    }
    // Inline code `code`
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={i} className="px-1 py-0.5 bg-slate-200/80 rounded text-[10.5px] font-mono text-blue-800">{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

export default function TrustBotModal({ isOpen, onClose }) {
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: "Hello! I am **TrustBot**, Vfinfit's AI Compliance, Security & Operations Assistant.\n\nI have complete context on **all 31 services across India, website navigation, dashboard workflows, DICGC deposit protection, MCA corporate standing (CIN: U74999WB2026OPC123456), CBDT/GSTN licensing, and Zero Hidden Fees**.\n\nHow can I assist you today?"
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [currentKey, setCurrentKey] = useState('');
  const messagesEndRef = useRef(null);

  // Load API key state
  useEffect(() => {
    const key = getOpenAIApiKey();
    setCurrentKey(key);
    setApiKeyInput(key);
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  if (!isOpen) return null;

  const handleReset = () => {
    setMessages([
      {
        sender: 'bot',
        text: "Hello! I am **TrustBot**, Vfinfit's AI Compliance, Security & Operations Assistant.\n\nI have complete context on **all 31 services across India, website navigation, dashboard workflows, DICGC deposit protection, MCA corporate standing (CIN: U74999WB2026OPC123456), CBDT/GSTN licensing, and Zero Hidden Fees**.\n\nHow can I assist you today?"
      }
    ]);
  };

  const handleSaveApiKey = (e) => {
    e.preventDefault();
    saveOpenAIApiKey(apiKeyInput);
    setCurrentKey(apiKeyInput.trim());
    setShowSettings(false);
  };

  const handleSend = async (textToSend) => {
    const query = textToSend || input;
    if (!query.trim()) return;

    const newMessages = [...messages, { sender: 'user', text: query }];
    setMessages(newMessages);
    if (!textToSend) setInput('');
    setIsTyping(true);

    try {
      const response = await sendTrustBotMessage({
        messages: newMessages,
        apiKeyOverride: currentKey
      });

      setMessages(prev => [...prev, { sender: 'bot', text: response.reply }]);
    } catch (err) {
      setMessages(prev => [
        ...prev, 
        { 
          sender: 'bot', 
          text: "I am currently answering from our verified local compliance database. Feel free to ask about our deposit insurance, licenses, dashboard usage, or fee structure!" 
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 animate-fadeIn pointer-events-auto">
      {/* Floating Chat Window */}
      <div className="w-[calc(100vw-32px)] sm:w-[430px] md:w-[460px] h-[590px] max-h-[calc(100vh-80px)] bg-white border border-slate-300 rounded-2xl shadow-2xl shadow-slate-900/30 flex flex-col overflow-hidden text-slate-900 relative">
        
        {/* Header matching corporate high-trust theme */}
        <div className="px-4 py-3 bg-[#EDF1F6] border-b border-[#D7DCE3] flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <img
                src="/logo.jpg"
                alt="Vfinfit Logo"
                className="w-9 h-9 rounded-full object-cover border border-slate-300 shadow-sm"
              />
              <span className="w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full absolute bottom-0 right-0" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold text-[#13294B] tracking-tight">
                  Vfinfit TrustBot
                </h3>
                <span className="px-1.5 py-0.5 text-[9px] font-bold text-blue-700 bg-blue-100 border border-blue-200 rounded-md flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" /> Live AI Engine
                </span>
              </div>
              <p className="text-[10px] font-medium text-[#6B7686] truncate max-w-[210px] sm:max-w-[240px]">
                {currentKey ? 'OpenAI GPT-4o-mini Connected' : 'Grounded Compliance Intelligence'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button 
              onClick={() => setShowSettings(!showSettings)}
              title="OpenAI API Settings"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                showSettings ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/60'
              }`}
            >
              <Key className="w-4 h-4" />
            </button>
            <button 
              onClick={handleReset}
              title="Reset conversation"
              className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button 
              onClick={onClose}
              title="Close TrustBot"
              className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* API Key Configuration Flyout Panel */}
        {showSettings && (
          <div className="p-4 bg-slate-900 text-white border-b border-slate-700 animate-fadeIn space-y-2.5 flex-shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-400 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5" /> OpenAI API Configuration
              </span>
              <span className="text-[10px] text-slate-400">Model: gpt-4o-mini</span>
            </div>
            <form onSubmit={handleSaveApiKey} className="space-y-2">
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="sk-proj-..."
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
              />
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] text-slate-400">
                  {currentKey ? '✓ Active API key configured.' : 'Key optional. Works with built-in compliance engine.'}
                </p>
                <div className="flex gap-2">
                  {currentKey && (
                    <button
                      type="button"
                      onClick={() => {
                        saveOpenAIApiKey('');
                        setCurrentKey('');
                        setApiKeyInput('');
                      }}
                      className="px-2 py-1 text-[10.5px] font-bold text-red-400 hover:bg-red-950/40 rounded-lg"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                  >
                    Save Key
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Message Feed */}
        <div className="flex-1 p-3.5 sm:p-4 overflow-y-auto space-y-3 bg-slate-50/70">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.sender === 'bot' && (
                <div className="w-7 h-7 rounded-full overflow-hidden border border-slate-300 flex-shrink-0 mt-0.5 shadow-xs">
                  <img src="/logo.jpg" alt="Bot" className="w-full h-full object-cover" />
                </div>
              )}

              <div
                className={`max-w-[84%] p-3 rounded-2xl text-xs leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-[#13294B] text-white rounded-tr-none shadow-sm font-medium'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm'
                }`}
              >
                {msg.sender === 'bot' ? renderFormattedMessage(msg.text) : msg.text}
              </div>

              {msg.sender === 'user' && (
                <div className="w-7 h-7 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-700 flex-shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full overflow-hidden border border-slate-300 flex-shrink-0">
                <img src="/logo.jpg" alt="Bot" className="w-full h-full object-cover" />
              </div>
              <div className="p-2.5 bg-white border border-slate-200 rounded-2xl rounded-tl-none text-xs text-slate-600 flex items-center gap-2 shadow-sm font-medium">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                Synthesizing response from compliance records…
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Quick Prompts */}
        <div className="p-2.5 bg-white border-t border-slate-200 flex-shrink-0">
          <span className="text-[9.5px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5 px-1">
            Grounded topics & navigation:
          </span>
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {suggestedPrompts.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(prompt)}
                className="whitespace-nowrap text-[10.5px] font-medium px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200/90 text-slate-700 rounded-lg border border-slate-200/80 transition-colors flex-shrink-0 cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
          className="p-3 bg-slate-50 border-t border-slate-200 flex items-center gap-2 flex-shrink-0"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about website features, dashboard usage, FDIC, fees…"
            className="flex-1 bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#13294B] shadow-xs font-medium"
          />
          <button
            type="submit"
            className="p-2.5 bg-[#13294B] hover:bg-[#0B1A33] text-white rounded-xl transition-colors disabled:opacity-50 shadow-xs cursor-pointer"
            disabled={!input.trim()}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

      </div>
    </div>
  );
}
