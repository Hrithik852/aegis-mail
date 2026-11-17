import React from 'react';
import { Star, CornerDownRight } from 'lucide-react';
import ResponsibilityBadge from '../ui/ResponsibilityBadge';
import SegmentChip from '../ui/SegmentChip';

export function ThreadListItem({
  thread,
  isSelected,
  selected,
  onSelect,
  onClick
}) {
  const active = Boolean(isSelected ?? selected);
  const handleSelect = () => {
    if (onClick) onClick(thread);
    else if (onSelect) onSelect(thread._id || thread);
  };

  const triage = thread.aiTriage || {};
  const primarySender =
    thread.participants?.find((p) => p.roleInThread === 'SENDER')?.name ||
    thread.participants?.[0]?.name ||
    thread.senderName ||
    thread.from?.name ||
    'External Sender';
  const summary = triage.summary || thread.snippet || '';
  const delegationNote =
    thread.clientResolution?.action === 'DELEGATE_TO_ASSISTANT' ||
    thread.clientResolution?.actionState === 'DELEGATED_TO_ASSISTANT'
      ? thread.clientResolution?.note || thread.clientResolution?.clientNote
      : null;

  const responsibility = triage.responsibility || thread.replyResponsibility || 'NEEDS_REVIEW';
  const segments = triage.segments || thread.segments || [];

  return (
    <div
      onClick={handleSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleSelect();
        }
      }}
      className={`group relative px-4 py-3.5 border-b border-white/[0.06] transition cursor-pointer select-none ${
        active
          ? 'bg-white/[0.06]'
          : 'hover:bg-white/[0.03]'
      }`}
    >
      {/* Active Left Edge Indicator */}
      {active && (
        <div className="absolute left-0 inset-y-0 w-[2px] bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
      )}

      {/* Top Row: Sender + Unread Dot + Timestamp */}
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-2 min-w-0">
          {thread.isUnread && (
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
          )}
          <span
            className={`text-xs truncate ${
              thread.isUnread ? 'font-semibold text-zinc-100' : 'font-medium text-zinc-300'
            }`}
          >
            {primarySender}
          </span>
          {(thread.isStarred || thread.isImportant) && (
            <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
          )}
        </div>

        <span className="font-mono text-[10.5px] text-zinc-500 shrink-0">
          {new Date(thread.lastMessageAt || thread.updatedAt || Date.now()).toLocaleDateString(
            'en-US',
            { month: 'short', day: 'numeric' }
          )}
        </span>
      </div>

      {/* Subject */}
      <div className="text-[13px] font-medium text-zinc-200 truncate mb-1 tracking-[-0.01em]">
        {thread.subject}
      </div>

      {/* AI Distilled Snippet */}
      <p className="text-xs text-zinc-500 line-clamp-1 mb-2.5">
        {summary}
      </p>

      {/* Badges Row */}
      <div className="flex flex-wrap items-center gap-1.5">
        <ResponsibilityBadge responsibility={responsibility} />
        {segments.slice(0, 2).map((seg) => (
          <SegmentChip key={seg} segment={seg} />
        ))}
      </div>

      {/* Executive Delegation Callout if Client Handed Back */}
      {delegationNote && (
        <div className="mt-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-500/[0.08] border border-indigo-500/20 text-[11px] text-indigo-300">
          <CornerDownRight className="w-3 h-3 text-indigo-400 shrink-0" />
          <span className="truncate">
            <strong>Client Note:</strong> {delegationNote}
          </span>
        </div>
      )}
    </div>
  );
}

export default ThreadListItem;
