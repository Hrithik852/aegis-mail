import React, { useState } from 'react';
import { Check, CornerUpRight, ArrowUpRight, Calendar } from 'lucide-react';
import SegmentChip from '../ui/SegmentChip';
import DelegateToAssistantForm from './DelegateToAssistantForm';

export function ClientDecisionCard({
  thread,
  onMarkHandled,
  onDelegate,
  onInspectThread
}) {
  const [showDelegateForm, setShowDelegateForm] = useState(false);
  const [busyAction, setBusyAction] = useState(null);

  const triage = thread.aiTriage || {};
  const summary =
    triage.summary ||
    thread.snippet ||
    'Executive review requested for this conversation.';
  const whyClientNeeded =
    triage.whyClientNeeded ||
    triage.reasoning ||
    'Requires direct executive sign-off or strategic decision.';
  const segments = triage.segments || thread.segments || (triage.segment ? [triage.segment] : ['Important']);
  const primarySender =
    thread.participants?.[0]?.name ||
    thread.senderName ||
    thread.from?.name ||
    'External Contact';
  const primaryEmail =
    thread.participants?.[0]?.email ||
    thread.senderEmail ||
    thread.from?.email ||
    '';

  const rawConfidence = triage.confidence ?? triage.confidenceScore;
  const confidencePct = rawConfidence
    ? `${Math.round(rawConfidence <= 1 ? rawConfidence * 100 : rawConfidence)}%`
    : null;

  const extractedEvent = triage.extractedEvent || triage.extractedEvents?.[0];

  const handleMarkDone = async () => {
    setBusyAction('MARK_HANDLED');
    try {
      await onMarkHandled(thread._id);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelegateSubmit = async (note) => {
    setBusyAction('DELEGATE');
    try {
      await onDelegate(thread._id, note);
      setShowDelegateForm(false);
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <article className="surface-card rounded-xl p-4 sm:p-6 relative overflow-hidden group">
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-indigo-500/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-xs min-w-0">
          <div className="w-5 h-5 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-[10px] font-medium text-zinc-300 shrink-0">
            {primarySender.charAt(0).toUpperCase()}
          </div>
          <span className="font-medium text-zinc-200 truncate">{primarySender}</span>
          {primaryEmail && (
            <span className="text-zinc-500 hidden sm:inline truncate max-w-[160px]">{primaryEmail}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          {segments.map((seg) => (
            <SegmentChip key={seg} segment={seg} />
          ))}
          {confidencePct && (
            <span className="font-mono text-[11px] text-zinc-500 px-1.5 py-0.5 rounded bg-white/[0.02]">
              AI {confidencePct}
            </span>
          )}
          <span className="font-mono text-[11px] text-zinc-500">
            {new Date(thread.lastMessageAt || thread.updatedAt || Date.now()).toLocaleDateString(
              'en-US',
              { month: 'short', day: 'numeric' }
            )}
          </span>
        </div>
      </div>

      <h2 className="text-base sm:text-[17px] font-semibold tracking-[-0.015em] text-zinc-100 mb-2 break-words">
        {thread.subject}
      </h2>

      <p className="text-[13.5px] text-zinc-400 leading-relaxed mb-4 break-words">
        {summary}
      </p>

      <div className="pl-3.5 py-1.5 border-l-2 border-amber-400/70 bg-gradient-to-r from-amber-500/[0.06] to-transparent rounded-r-lg mb-4">
        <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-amber-400/90 mb-0.5">
          Why Your Decision Is Needed
        </div>
        <p className="text-xs text-zinc-200 leading-relaxed break-words">
          {whyClientNeeded}
        </p>
      </div>

      {extractedEvent?.title && (
        <div className="mb-4 inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-indigo-500/[0.08] border border-indigo-500/20 text-indigo-300 text-xs max-w-full">
          <Calendar className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span className="truncate">{extractedEvent.title}</span>
          {extractedEvent.startTime && (
            <span className="font-mono text-[11px] text-indigo-300/70 shrink-0">
              • {new Date(extractedEvent.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      )}

      <div className="pt-3.5 mt-2 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleMarkDone}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-medium bg-zinc-100 hover:bg-white text-zinc-950 shadow-xs transition disabled:opacity-50 cursor-pointer w-full sm:w-auto min-h-[40px] sm:min-h-0"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{busyAction === 'MARK_HANDLED' ? 'Resolving...' : 'Mark Handled'}</span>
            <kbd className="px-1 py-0.5 text-[10px] font-mono bg-zinc-900/10 text-zinc-700 rounded kbd-key">
              E
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setShowDelegateForm((prev) => !prev)}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 border border-white/[0.08] transition disabled:opacity-50 cursor-pointer w-full sm:w-auto min-h-[40px] sm:min-h-0"
          >
            <CornerUpRight className="w-3.5 h-3.5 text-indigo-400" />
            <span>Delegate to PA</span>
            <kbd className="kbd-key">D</kbd>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onInspectThread(thread._id)}
          className="inline-flex items-center justify-center sm:justify-start gap-1 px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] transition cursor-pointer w-full sm:w-auto"
        >
          <span>Inspect thread</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {showDelegateForm && (
        <DelegateToAssistantForm
          onSubmit={handleDelegateSubmit}
          onCancel={() => setShowDelegateForm(false)}
          isSubmitting={busyAction === 'DELEGATE'}
        />
      )}
    </article>
  );
}

export default ClientDecisionCard;
