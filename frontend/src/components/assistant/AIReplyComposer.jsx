import React, { useState } from 'react';
import { Sparkles, Send, CheckCircle2, RotateCcw } from 'lucide-react';
import { apiRequest } from '../../services/api.client';

const TONE_OPTIONS = [
  { id: 'CONCISE_EXECUTIVE', label: 'Concise Executive' },
  { id: 'WARM_DIPLOMATIC', label: 'Warm & Diplomatic' },
  { id: 'FIRM_DECLINE', label: 'Polite Decline' },
  { id: 'SCHEDULE_CONFIRM', label: 'Confirm Scheduling' }
];

export function AIReplyComposer({ thread, onReplySent }) {
  const [body, setBody] = useState('');
  const [tone, setTone] = useState('CONCISE_EXECUTIVE');
  const [customInstructions, setCustomInstructions] = useState('');
  const [isDrafting, setIsDrafting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [markResolved, setMarkResolved] = useState(true);
  const [error, setError] = useState(null);

  const delegationNote = thread?.clientResolution?.note || thread?.clientResolution?.clientNote;

  const handleGenerateDraft = async () => {
    if (!thread?._id) return;
    setIsDrafting(true);
    setError(null);
    try {
      const res = await apiRequest(`/threads/${thread._id}/draft-reply`, {
        method: 'POST',
        body: JSON.stringify({ tone, customInstructions })
      });
      const payload = res?.data || res;
      setBody(payload.draft || '');
    } catch (err) {
      setError(err.message || 'Failed to generate AI draft.');
    } finally {
      setIsDrafting(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!body.trim() || !thread?._id) return;
    setIsSending(true);
    setError(null);
    try {
      const res = await apiRequest(`/threads/${thread._id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ body, markResolved })
      });
      setBody('');
      setCustomInstructions('');
      if (onReplySent) {
        onReplySent(res?.data || res);
      }
    } catch (err) {
      setError(err.message || 'Failed to send reply.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-violet-500" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            AI Reply Composer
          </h3>
        </div>

        {/* Tone Selector Pills */}
        <div className="flex flex-wrap items-center gap-1">
          {TONE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTone(opt.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                tone === opt.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Client Delegation Guidance Banner if present */}
      {delegationNote && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-violet-500/10 border border-violet-500/20 text-xs text-violet-700 dark:text-violet-300">
          <strong>Using Executive Guidance:</strong> "{delegationNote}"
        </div>
      )}

      {/* Optional Prompt Instruction Input + Generate Button */}
      <div className="flex flex-col sm:flex-row gap-2 mb-3">
        <input
          type="text"
          value={customInstructions}
          onChange={(e) => setCustomInstructions(e.target.value)}
          placeholder="Optional: Add specific guidance (e.g., 'Offer Tuesday at 3pm EST')..."
          className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
        <button
          type="button"
          onClick={handleGenerateDraft}
          disabled={isDrafting}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white transition disabled:opacity-50 cursor-pointer shrink-0"
        >
          {isDrafting ? (
            <>
              <RotateCcw className="w-3.5 h-3.5 animate-spin" />
              <span>Drafting...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>{body ? 'Regenerate Draft' : 'Generate AI Draft'}</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="mb-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleSendReply} className="space-y-3">
        <textarea
          rows={5}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Click 'Generate AI Draft' above or write your reply directly..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={markResolved}
              onChange={(e) => setMarkResolved(e.target.checked)}
              className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
            />
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Mark thread as Resolved on send
            </span>
          </label>

          <button
            type="submit"
            disabled={isSending || !body.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isSending ? 'Sending...' : 'Send Reply'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default AIReplyComposer;
