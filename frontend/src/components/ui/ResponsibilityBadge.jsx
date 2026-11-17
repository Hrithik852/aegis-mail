import React from 'react';

const BADGE_CONFIG = {
  CLIENT_TO_REPLY: {
    label: 'Client Decision',
    dot: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]',
    chip: 'bg-amber-500/[0.08] border-amber-500/25 text-amber-200'
  },
  ASSISTANT_TO_REPLY: {
    label: 'PA to Reply',
    dot: 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.7)]',
    chip: 'bg-indigo-500/[0.08] border-indigo-500/25 text-indigo-200'
  },
  NEEDS_REVIEW: {
    label: 'Needs Review',
    dot: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.7)]',
    chip: 'bg-rose-500/[0.08] border-rose-500/25 text-rose-200'
  },
  NO_REPLY_NEEDED: {
    label: 'FYI / No Reply',
    dot: 'bg-emerald-400',
    chip: 'bg-white/[0.04] border-white/[0.08] text-zinc-400'
  }
};

export function ResponsibilityBadge({
  responsibility,
  value,
  status,
  size = 'sm',
  className = ''
}) {
  const key = responsibility || value || status || 'NEEDS_REVIEW';
  const cfg = BADGE_CONFIG[key] || BADGE_CONFIG.NEEDS_REVIEW;

  const sizeClasses =
    size === 'lg'
      ? 'px-2.5 py-1 text-xs gap-2'
      : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-medium rounded-md border tracking-[-0.01em] shrink-0 ${cfg.chip} ${sizeClasses} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      <span>{cfg.label}</span>
    </span>
  );
}

export default ResponsibilityBadge;
