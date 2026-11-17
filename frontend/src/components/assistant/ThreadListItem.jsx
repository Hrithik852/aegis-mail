import React from 'react';
import { Star, CornerDownRight } from 'lucide-react';
import ResponsibilityBadge from '../ui/ResponsibilityBadge';

export function ThreadListItem({
  thread,
  isSelected,
  selected,
  onSelect,
  onClick
}) {
  const active = Boolean(isSelected ?? selected);
  const handleSelect = () => {
    if (onSelect) onSelect(thread._id || thread);
    else if (onClick) onClick(thread._id || thread);
  };

  const triage = thread?.aiTriage || {};
  const primarySender =
    thread?.participants?.[0]?.name ||
    thread?.senderName ||
    thread?.from?.name ||
    'External Sender';
  const summary = triage.summary || thread?.snippet || '';
  const delegationNote =
    thread?.clientResolution?.action === 'DELEGATE_TO_ASSISTANT'
      ? thread?.clientResolution?.note
      : null;

  return (
    <div
      onClick={handleSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleSelect();
      }}
      className={`group relative px-5 py-4 border-b border-white/[0.05] transition cursor-pointer select-none ${
        active ? 'bg-white/[0.055]' : 'hover:bg-white/[0.025]'
      }`}
    >
      {active && (
        <div className="absolute left-0 inset-y-0 w-[2.5px] bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.9)]" />
      )}

      {/* Row 1: Sender + Responsibility Pill + Date */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          {thread?.isUnread && (
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
          )}
          <span
            className={`text-xs truncate ${
              thread?.isUnread ? 'font-semibold text-zinc-100' : 'font-medium text-zinc-400'
            }`}
          >
            {primarySender}
          </span>
          {thread?.isStarred && (
            <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ResponsibilityBadge responsibility={triage.responsibility} />
          <span className="font-mono text-[11px] text-zinc-500">
            {new Date(thread?.lastMessageAt || thread?.updatedAt || Date.now()).toLocaleDateString(
              'en-US',
              { month: 'short', day: 'numeric' }
            )}
          </span>
        </div>
      </div>

      {/* Row 2: Clean Subject Line */}
      <h4
        className={`text-[13.5px] truncate mb-1 tracking-[-0.01em] ${
          thread?.isUnread ? 'font-semibold text-zinc-100' : 'font-medium text-zinc-300'
        }`}
      >
        {thread?.subject}
      </h4>

      {/* Row 3: Single-line Airy Summary */}
      <p className="text-xs text-zinc-500 line-clamp-1 leading-relaxed">
        {summary}
      </p>

      {/* Optional Executive Delegation Banner */}
      {delegationNote && (
        <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-500/[0.08] border border-indigo-500/20 text-[11px] text-indigo-300 max-w-full">
          <CornerDownRight className="w-3 h-3 text-indigo-400 shrink-0" />
          <span className="truncate">
            <strong>Executive Note:</strong> {delegationNote}
          </span>
        </div>
      )}
    </div>
  );
}

export default ThreadListItem;
