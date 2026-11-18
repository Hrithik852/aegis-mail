import React from 'react';
import { Star, MailOpen, Mail, ArrowLeft } from 'lucide-react';
import AITriagePanel from './AITriagePanel';
import MessageTimeline from './MessageTimeline';
import AIReplyComposer from './AIReplyComposer';
import SegmentChip from '../ui/SegmentChip';
import EmptyState from '../ui/EmptyState';

export function ThreadInspector({
  thread,
  messages = [],
  loading = false,
  onClassify,
  onToggleStar,
  onToggleRead,
  onToggleImportant,
  onToggleUnread,
  onReanalyze,
  isReanalyzing = false,
  onThreadUpdated,
  onBack
}) {
  const handleToggleStar = onToggleStar || onToggleImportant;
  const handleToggleRead = onToggleRead || onToggleUnread;

  if (loading) {
    return (
      <div className="h-full flex flex-col bg-[#09090b] p-8 space-y-4">
        <div className="h-8 w-2/3 rounded-lg bg-white/[0.04] animate-pulse" />
        <div className="h-36 rounded-2xl bg-white/[0.03] animate-pulse" />
        <div className="h-64 rounded-2xl bg-white/[0.03] animate-pulse" />
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="h-full flex items-center justify-center bg-[#09090b] p-8">
        <EmptyState
          title="Select a conversation"
          description="Choose any email thread from the middle pane to inspect AI triage telemetry, conversation history, and draft a reply."
        />
      </div>
    );
  }

  const participants = thread.participants || [];
  const segments = thread.aiTriage?.segments || [];

  return (
    <div className="h-full flex flex-col bg-[#09090b] overflow-hidden">
      {/* Sticky Minimal Header */}
      <header className="shrink-0 px-4 sm:px-7 py-3.5 sm:py-5 border-b border-white/[0.06] bg-[#0b0b0e]/90 backdrop-blur-md safe-top">
        <div className="flex items-start justify-between gap-3 sm:gap-4">
          <div className="flex items-start gap-2.5 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="md:hidden mt-0.5 p-1.5 -ml-1 rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:text-white hover:bg-white/[0.08] transition shrink-0 cursor-pointer"
                aria-label="Back to thread list"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold tracking-[-0.02em] text-zinc-100 leading-snug break-words">
                {thread.subject}
              </h1>

              <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:gap-2">
                {participants.map((p, idx) => (
                  <span
                    key={p.email || idx}
                    className="text-xs text-zinc-400 bg-white/[0.03] border border-white/[0.06] px-2 py-0.5 rounded-md truncate max-w-[180px]"
                  >
                    {p.name || p.email}
                  </span>
                ))}
                {segments.map((seg) => (
                  <SegmentChip key={seg} segment={seg} />
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {handleToggleStar && (
              <button
                type="button"
                onClick={() => handleToggleStar(!thread.isStarred)}
                className="p-2 rounded-lg border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.06] text-zinc-400 hover:text-amber-400 transition cursor-pointer"
                title="Toggle Star"
              >
                <Star
                  className={`w-4 h-4 ${
                    thread.isStarred ? 'text-amber-400 fill-amber-400' : ''
                  }`}
                />
              </button>
            )}

            {handleToggleRead && (
              <button
                type="button"
                onClick={() => handleToggleRead(!thread.isUnread)}
                className="p-2 rounded-lg border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.06] text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
                title={thread.isUnread ? 'Mark as Read' : 'Mark as Unread'}
              >
                {thread.isUnread ? (
                  <MailOpen className="w-4 h-4" />
                ) : (
                  <Mail className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Single Smooth Scrollable Canvas for Triage + Messages + Reply Composer */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-7 py-5 sm:py-6 space-y-6 pb-20 safe-bottom">
        <AITriagePanel
          thread={thread}
          onClassify={onClassify}
          onReanalyze={onReanalyze}
          isReanalyzing={isReanalyzing}
        />

        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
              Conversation Timeline ({messages.length})
            </span>
          </div>
          <MessageTimeline messages={messages} />
        </div>

        <AIReplyComposer
          thread={thread}
          onReplySent={() => {
            if (onThreadUpdated) onThreadUpdated();
          }}
        />
      </div>
    </div>
  );
}

export default ThreadInspector;
