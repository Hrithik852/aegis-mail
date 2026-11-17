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
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-950 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-violet-600/10 flex items-center justify-center text-violet-600 dark:text-violet-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Ask Inbox Copilot
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Natural language Q&A across all triaged threads
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close Ask AI Drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Chat Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {history.length === 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Try asking:
              </p>
              {SAMPLE_QUESTIONS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => handleAsk(sample)}
                  className="w-full text-left text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-violet-500/50 bg-slate-50/60 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 transition cursor-pointer"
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
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800'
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
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500/10 border border-violet-500/20 text-[11px] font-medium text-violet-700 dark:text-violet-300 hover:bg-violet-500/20 cursor-pointer"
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
            <div className="text-xs text-slate-400 animate-pulse">
              Analyzing workspace threads...
            </div>
          )}
        </div>

        {/* Input Footer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk();
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything about your inbox..."
            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="p-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-50 cursor-pointer"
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
