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

  const delegationNote =
    thread?.clientResolution?.note || thread?.clientResolution?.clientNote;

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
    <div className="surface-card mt-6 rounded-xl p-4 sm:p-5 relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-indigo-500/35 via-violet-500/35 to-transparent" />

      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-400" />
          <h3 className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-300">
            AI Reply Composer
          </h3>
        </div>

        {/* Tone Selector Pills (Scrollable horizontally without wrapping/crowding) */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full py-0.5">
          {TONE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTone(opt.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer shrink-0 whitespace-nowrap ${
                tone === opt.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white/[0.04] text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.08] border border-white/[0.06]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Client Delegation Guidance Banner if present */}
      {delegationNote && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-indigo-500/[0.08] border border-indigo-500/20 text-xs text-indigo-200">
          <strong>Executive Guidance:</strong> "{delegationNote}"
        </div>
      )}

      {/* Optional Prompt Instruction Input + Generate Button */}
      <div className="flex flex-col sm:flex-row gap-2 mb-3">
        <input
          type="text"
          value={customInstructions}
          onChange={(e) => setCustomInstructions(e.target.value)}
          placeholder="Optional: Add specific guidance (e.g., 'Offer Tuesday at 3pm EST')..."
          className="flex-1 rounded-lg border border-white/[0.09] bg-zinc-950/80 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/60"
        />
        <button
          type="button"
          onClick={handleGenerateDraft}
          disabled={isDrafting}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition disabled:opacity-50 cursor-pointer shrink-0"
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
        <div className="mb-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleSendReply} className="space-y-3">
        <textarea
          rows={5}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Click 'Generate AI Draft' above or compose your reply..."
          className="w-full rounded-xl border border-white/[0.09] bg-zinc-950/80 p-3 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/60 leading-relaxed font-sans"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
            <input
              type="checkbox"
              checked={markResolved}
              onChange={(e) => setMarkResolved(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-900 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Mark thread as Resolved on send
            </span>
          </label>

          <button
            type="submit"
            disabled={isSending || !body.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-zinc-100 hover:bg-white text-zinc-950 shadow-xs transition disabled:opacity-50 cursor-pointer min-h-[40px] w-full sm:w-auto"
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
