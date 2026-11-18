import React, { useState } from 'react';
import { Sparkles, X, Send, ArrowUpRight } from 'lucide-react';
import { apiRequest } from '../../services/api.client';

const SAMPLE_QUESTIONS = [
  'Which emails urgently need the Client to reply today?',
  'Summarize all upcoming meetings and dinner invites.',
  'Are there any pending term sheet or board voting deadlines?'
];

export function AskAIDrawer({ isOpen, onClose, onSelectThread }) {
  const [question, setQuestion] = useState('');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleAsk = async (queryText) => {
    const q = (queryText ?? question).trim();
    if (!q || loading) return;

    setQuestion('');
    setHistory((prev) => [...prev, { role: 'user', text: q }]);
    setLoading(true);

    try {
      const res = await apiRequest('/ai/ask', {
        method: 'POST',
        body: JSON.stringify({ question: q })
      });
      const payload = res?.data || res;
      setHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: payload.answer,
          referencedThreads: payload.referencedThreads || []
        }
      ]);
    } catch (err) {
      setHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err.message || 'Unable to query inbox right now.',
          referencedThreads: []
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
      <div className="relative w-full sm:max-w-md md:max-w-lg bg-[#0c0c0f] h-[100dvh] shadow-2xl border-l border-white/[0.08] flex flex-col safe-top safe-bottom">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/[0.07] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-zinc-100 truncate">
                Ask Inbox Copilot
              </h2>
              <p className="font-mono text-[10px] text-zinc-500 truncate">
                Natural language Q&A across all triaged threads
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] transition cursor-pointer shrink-0"
            aria-label="Close Ask AI Drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Chat Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          {history.length === 0 && (
            <div className="space-y-2">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-zinc-500">
                Try asking:
              </p>
              {SAMPLE_QUESTIONS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => handleAsk(sample)}
                  className="w-full text-left text-xs p-3 rounded-xl border border-white/[0.07] hover:border-indigo-500/50 bg-white/[0.02] hover:bg-indigo-500/[0.04] text-zinc-300 transition cursor-pointer"
                >
                  "{sample}"
                </button>
              ))}
            </div>
          )}

          {history.map((item, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${
                item.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                  item.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-zinc-900 text-zinc-200 border border-white/[0.08]'
                }`}
              >
                {item.text}
              </div>

              {item.referencedThreads?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.referencedThreads.map((t) => (
                    <button
                      key={t._id}
                      type="button"
                      onClick={() => {
                        if (onSelectThread) onSelectThread(t._id);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/20 cursor-pointer"
                    >
                      <span className="truncate max-w-[180px]">{t.subject}</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="font-mono text-xs text-zinc-500 animate-pulse">
              Analyzing workspace threads with Gemini...
            </div>
          )}
        </div>

        {/* Input Footer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk();
          }}
          className="p-3 sm:p-4 border-t border-white/[0.07] flex items-center gap-2 safe-bottom shrink-0 bg-[#0c0c0f]"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything about your inbox..."
            className="flex-1 rounded-xl border border-white/[0.09] bg-zinc-950/80 px-3.5 py-2 sm:py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500 min-h-[40px] sm:min-h-0"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="p-2 sm:p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center shrink-0"
            aria-label="Send question"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

export default AskAIDrawer;
