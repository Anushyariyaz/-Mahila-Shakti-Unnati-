/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useRef } from 'react';
import { chatWithAssistant } from '../services/geminiService';
import { useAuth } from '../contexts/AuthContext';
import { MessageSquare, Send, Sparkles, User, Bot, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface ChatMessage {
    id: string;
    text: string;
    sender: 'user' | 'bot';
}

export default function HelperAI() {
  const { currentGroup } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', text: 'Namaste! I am your Mahila-Shakti assistant. Ask me questions like "How much has Anita saved?" or "Who is eligible for a loan?"', sender: 'bot' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading || !currentGroup) return;

    const userMessage: ChatMessage = { id: Date.now().toString(), text: input, sender: 'user' };
    setMessages(prev => [...prev, userMessage]);
    const messageToSend = input;
    setInput('');
    setLoading(true);

    try {
        const response = await chatWithAssistant(currentGroup.id, messageToSend);
        const botMessage: ChatMessage = { id: (Date.now() + 1).toString(), text: response || 'I understood that.', sender: 'bot' };
        setMessages(prev => [...prev, botMessage]);
    } catch (err) {
        setMessages(prev => [...prev, { id: Date.now().toString(), text: 'Sorry, I hit a snag. Please try again.', sender: 'bot' }]);
    } finally {
        setLoading(false);
    }
  };

  const quickPrompts = [
    "How much have we saved total?",
    "Who is eligible for a loan?",
    "Show savings consistency insight",
  ];

  return (
    <div className="flex flex-col bg-slate-50 min-h-screen pb-24">
      <header className="p-4 bg-white border-b border-slate-100 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-100">
                  <Sparkles size={20} />
              </div>
              <div>
                  <h1 className="font-bold text-slate-800 leading-tight">Shakti Assistant</h1>
                  <div className="flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">AI Powered</span>
                  </div>
              </div>
          </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          <AnimatePresence>
            {messages.map((msg) => (
                <motion.div 
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={cn(
                    "flex max-w-[85%] items-end gap-2",
                    msg.sender === 'user' ? "ml-auto flex-row-reverse" : ""
                  )}
                >
                    <div className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                        msg.sender === 'user' ? "bg-slate-200 text-slate-600" : "bg-indigo-100 text-indigo-600"
                    )}>
                        {msg.sender === 'user' ? <User size={14} /> : <Bot size={14} />}
                    </div>
                    <div className={cn(
                        "p-3 rounded-2xl text-sm leading-relaxed",
                        msg.sender === 'user' ? "bg-indigo-600 text-white rounded-br-none" : "bg-white text-slate-700 shadow-sm border border-slate-100 rounded-bl-none"
                    )}>
                        {msg.text}
                    </div>
                </motion.div>
            ))}
          </AnimatePresence>
          {loading && (
            <div className="flex items-center gap-2 text-indigo-600">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-xs font-medium italic">Thinking...</span>
            </div>
          )}
      </div>

      <div className="p-4 bg-white border-t border-slate-100 sticky bottom-16">
          <div className="flex gap-2 overflow-x-auto pb-3 -mx-2 px-2 no-scrollbar">
              {quickPrompts.map(p => (
                  <button 
                    key={p}
                    onClick={() => setInput(p)}
                    className="whitespace-nowrap px-4 py-1.5 bg-slate-50 text-slate-600 text-xs rounded-full border border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                  >
                      {p}
                  </button>
              ))}
          </div>
          <div className="flex gap-2 items-center bg-slate-50 p-2 rounded-2xl border border-slate-200 shadow-inner">
              <input 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask Shakti anything..."
                className="flex-1 bg-transparent border-none outline-none text-sm px-2 py-2"
              />
              <button 
                onClick={handleSend}
                disabled={!input.trim() || loading}
                className={cn(
                    "p-2 rounded-xl transition-all",
                    input.trim() ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100 scale-100" : "text-slate-300 scale-90"
                )}
              >
                  <Send size={18} />
              </button>
          </div>
      </div>
    </div>
  );
}
