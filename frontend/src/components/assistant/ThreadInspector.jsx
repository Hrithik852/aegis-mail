import React from 'react';
import { Star, MailOpen, Mail } from 'lucide-react';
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
  onThreadUpdated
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
      <header className="shrink-0 px-7 py-5 border-b border-white/[0.06] bg-[#0b0b0e]/90 backdrop-blur-md">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-[-0.02em] text-zinc-100 leading-snug">
              {thread.subject}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              {participants.map((p, idx) => (
                <span
                  key={p.email || idx}
                  className="text-xs text-zinc-400 bg-white/[0.03] border border-white/[0.06] px-2 py-0.5 rounded-md"
                >
                  {p.name || p.email}
                </span>
              ))}
              {segments.map((seg) => (
                <SegmentChip key={seg} segment={seg} />
              ))}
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
      <div className="flex-1 min-h-0 overflow-y-auto px-7 py-6 space-y-6 pb-16">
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
