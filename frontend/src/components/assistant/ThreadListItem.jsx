import React from 'react';
import { Star, MessageSquare } from 'lucide-react';
import { ResponsibilityBadge } from '../ui/ResponsibilityBadge';
import { SegmentChip } from '../ui/SegmentChip';

export function ThreadListItem({ thread, isSelected, onClick }) {
  const sender = thread.participants?.find((p) => p.roleInThread === 'SENDER') || thread.participants?.[0];
  const dateFormatted = thread.lastMessageAt
    ? new Date(thread.lastMessageAt).toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
      })
    : '';

  const isDelegatedByClient =
    thread.clientResolution?.actionState === 'DELEGATED_TO_ASSISTANT';

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className={`p-3 border-b border-slate-200/80 dark:border-slate-800 cursor-pointer transition text-left select-none relative ${
        isSelected
          ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-l-4 border-l-indigo-600'
          : thread.isUnread
          ? 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/40'
          : 'bg-slate-50/50 dark:bg-slate-900/60 hover:bg-slate-100/50 text-slate-600 dark:text-slate-400'
      }`}
    >
      {/* Top Row: Sender + Star + Date */}
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5 truncate">
          {thread.isUnread && (
            <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" title="Unread" />
          )}
          <span
            className={`text-xs truncate ${
              thread.isUnread
                ? 'font-bold text-slate-900 dark:text-white'
                : 'font-medium text-slate-700 dark:text-slate-300'
            }`}
          >
            {sender?.name || sender?.email || 'Unknown Sender'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {thread.isImportant && <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />}
          <span className="text-[11px] text-slate-400">{dateFormatted}</span>
        </div>
      </div>

      {/* Middle Row: Subject Line */}
      <div
        className={`text-xs truncate mb-1.5 ${
          thread.isUnread
            ? 'font-semibold text-slate-900 dark:text-slate-100'
            : 'text-slate-700 dark:text-slate-300'
        }`}
      >
        {thread.subject}
      </div>

      {/* AI Summary / Snippet preview */}
      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mb-2 leading-relaxed">
        {thread.aiTriage?.summary ? (
          <span>
            <strong className="text-violet-600 dark:text-violet-400 font-medium">✨ AI: </strong>
            {thread.aiTriage.summary}
          </span>
        ) : (
          thread.snippet || 'No preview available'
        )}
      </p>

      {/* Client Delegation Note Callout */}
      {isDelegatedByClient && (
        <div className="mb-2 p-1.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[10px] text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
          <MessageSquare className="w-3 h-3 text-amber-600 shrink-0" />
          <span className="truncate">
            Client Note: "{thread.clientResolution.clientNote || 'Please handle this.'}"
          </span>
        </div>
      )}

      {/* Badges footer */}
      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/60">
        <ResponsibilityBadge responsibility={thread.replyResponsibility} size="sm" />
        <div className="flex items-center gap-1 overflow-hidden">
          {(thread.segments || []).slice(0, 1).map((seg) => (
            <SegmentChip key={seg} segment={seg} size="sm" />
          ))}
          {thread.messageCount > 1 && (
            <span className="text-[10px] text-slate-400 shrink-0">
              {thread.messageCount} msgs
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
