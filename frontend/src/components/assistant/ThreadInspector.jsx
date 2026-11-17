import React from 'react';
import {
  Star,
  Mail,
  MailOpen,
  CheckCircle2,
  Clock,
  Sparkles,
  Send,
  CornerUpLeft,
} from 'lucide-react';
import { AITriagePanel } from './AITriagePanel';
import { MessageTimeline } from './MessageTimeline';
import { SegmentChip } from '../ui/SegmentChip';
import { EmptyState } from '../ui/EmptyState';
import AIReplyComposer from './AIReplyComposer';

export function ThreadInspector({
  thread,
  messages = [],
  loading = false,
  updating = false,
  onClassify,
  onToggleUnread,
  onToggleImportant,
  onReanalyze,
  onThreadUpdated,
}) {
  if (!thread) {
    return (
      <div className="h-full flex items-center justify-center p-8 bg-[#09090b]">
        <EmptyState
          icon={Mail}
          title="Select a conversation"
          description="Click any email thread from the inbox to inspect messages, AI triage analysis, and delegation options."
        />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#09090b] text-zinc-100 overflow-y-auto">
      {/* Top Header & Actions Bar */}
      <div className="p-4 border-b border-white/[0.07] shrink-0 space-y-3 surface-glass">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-base font-semibold text-zinc-100 leading-snug">
              {thread.subject}
            </h1>
            <div className="flex items-center gap-2 flex-wrap text-xs text-zinc-400">
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-zinc-500">Participants:</span>
              {(thread.participants || []).map((p, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.07] text-zinc-300 font-medium text-[11px]"
                >
                  {p.name || p.email}
                </span>
              ))}
            </div>
          </div>

          {/* Quick Action Icons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={onToggleImportant}
              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                thread.isImportant
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                  : 'border-white/[0.08] text-zinc-500 hover:text-amber-400 hover:bg-white/[0.03]'
              }`}
              title={thread.isImportant ? 'Starred' : 'Star this thread'}
            >
              <Star className={`w-4 h-4 ${thread.isImportant ? 'fill-amber-400 text-amber-400' : ''}`} />
            </button>

            <button
              onClick={onToggleUnread}
              className="p-1.5 rounded-lg border border-white/[0.08] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.03] transition cursor-pointer"
              title={thread.isUnread ? 'Mark as Read' : 'Mark as Unread'}
            >
              {thread.isUnread ? <MailOpen className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Category segments tags */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {(thread.segments || []).map((seg) => (
            <SegmentChip key={seg} segment={seg} size="sm" />
          ))}
          <span className="font-mono text-[10.5px] text-zinc-500 ml-auto">
            Updated {new Date(thread.lastMessageAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
          </span>
        </div>
      </div>

      {/* Main Body: AI Triage Panel + Message History */}
      <div className="p-4 flex-1 space-y-4">
        {/* Embedded AI Intelligence Card */}
        <AITriagePanel
          thread={thread}
          onClassify={onClassify}
          onReanalyze={onReanalyze}
          isUpdating={updating}
        />

        {/* Chronological Message Timeline */}
        <MessageTimeline messages={messages} />

        {/* Live AI Reply Composer */}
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
