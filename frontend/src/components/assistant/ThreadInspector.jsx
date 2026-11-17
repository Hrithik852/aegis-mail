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

export function ThreadInspector({
  thread,
  messages = [],
  loading = false,
  updating = false,
  onClassify,
  onToggleUnread,
  onToggleImportant,
  onReanalyze,
}) {
  if (!thread) {
    return (
      <div className="h-full flex items-center justify-center p-8 bg-white dark:bg-slate-900">
        <EmptyState
          icon={Mail}
          title="Select a conversation"
          description="Click any email thread from the inbox to inspect messages, AI triage analysis, and delegation options."
        />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-900 overflow-y-auto">
      {/* Top Header & Actions Bar */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 shrink-0 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
              {thread.subject}
            </h1>
            <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500">
              <span>Participants:</span>
              {(thread.participants || []).map((p, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-[11px]"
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
              className={`p-1.5 rounded-lg border transition ${
                thread.isImportant
                  ? 'border-amber-300 bg-amber-50 text-amber-600 dark:bg-amber-950/40'
                  : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:text-amber-500'
              }`}
              title={thread.isImportant ? 'Starred' : 'Star this thread'}
            >
              <Star className={`w-4 h-4 ${thread.isImportant ? 'fill-amber-500 text-amber-500' : ''}`} />
            </button>

            <button
              onClick={onToggleUnread}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition"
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
          <span className="text-[11px] text-slate-400 ml-auto">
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

        {/* Phase 3D AI Reply Composer Placeholder / Teaser */}
        <div className="mt-6 p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50/50 to-purple-50/30 dark:from-indigo-950/20 dark:to-purple-950/10 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                AI Reply Composer (Phase 3D Preview)
              </span>
            </div>
            <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
              Human-Approved Guardrail
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            AI-generated drafts require your explicit review and one-click approval before transmission. Full tone tuning (Professional, Concise, Warm) will activate in Slice 4.
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/50 text-white text-xs font-semibold cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Generate Draft (Phase 3D)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
