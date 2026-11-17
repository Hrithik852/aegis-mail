import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Forward,
  Eye,
  Calendar
} from 'lucide-react';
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

  const extractedEvent = triage.extractedEvent || (triage.extractedEvents && triage.extractedEvents[0]);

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
    <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition">
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {primarySender}
          </span>
          {primaryEmail && <span>({primaryEmail})</span>}
          <span>•</span>
          <span>
            {new Date(thread.lastMessageAt || thread.updatedAt || Date.now()).toLocaleDateString(
              undefined,
              { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {segments.map((seg) => (
            <SegmentChip key={seg} segment={seg} />
          ))}
        </div>
      </div>

      {/* Subject */}
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
        {thread.subject}
      </h2>

      {/* AI Executive Summary */}
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
        {summary}
      </p>

      {/* Why Your Reply Is Needed Callout */}
      <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3.5 mb-4 flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed">
          <span className="font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wider block mb-0.5">
            Why Your Input Is Needed
          </span>
          <span className="text-amber-900/90 dark:text-amber-200/90">
            {whyClientNeeded}
          </span>
        </div>
      </div>

      {/* Extracted Meeting / Calendar Pill if present */}
      {extractedEvent?.title && (
        <div className="mb-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-300 text-xs font-medium">
          <Calendar className="w-3.5 h-3.5" />
          <span>
            Proposed Event: <strong>{extractedEvent.title}</strong>
            {extractedEvent.startTime
              ? ` (${new Date(extractedEvent.startTime).toLocaleString()})`
              : ''}
          </span>
        </div>
      )}

      {/* Action Bar */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleMarkDone}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition disabled:opacity-50 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{busyAction === 'MARK_HANDLED' ? 'Marking...' : 'Mark Handled'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDelegateForm((prev) => !prev)}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 transition disabled:opacity-50 cursor-pointer"
          >
            <Forward className="w-4 h-4" />
            <span>Hand Off to PA</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onInspectThread(thread._id)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Read Original Thread</span>
        </button>
      </div>

      {/* Inline Delegation Note Drawer */}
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
