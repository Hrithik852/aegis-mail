import React from 'react';

const BADGE_CONFIG = {
  CLIENT_TO_REPLY: {
    label: 'Executive Decision',
    dot: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]',
    style: 'text-amber-300 bg-amber-400/[0.07] border-amber-400/20'
  },
  ASSISTANT_TO_REPLY: {
    label: 'PA Action',
    dot: 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.8)]',
    style: 'text-indigo-300 bg-indigo-400/[0.07] border-indigo-400/20'
  },
  NEEDS_REVIEW: {
    label: 'Triage Review',
    dot: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.8)]',
    style: 'text-rose-300 bg-rose-400/[0.07] border-rose-400/20'
  },
  NO_REPLY_NEEDED: {
    label: 'Handled / FYI',
    dot: 'bg-emerald-400/80',
    style: 'text-zinc-400 bg-white/[0.03] border-white/[0.07]'
  }
};

export function ResponsibilityBadge({
  responsibility,
  value,
  status,
  className = ''
}) {
  const key = responsibility || value || status || 'NEEDS_REVIEW';
  const cfg = BADGE_CONFIG[key] || BADGE_CONFIG.NEEDS_REVIEW;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border tracking-tight shrink-0 ${cfg.style} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      <span>{cfg.label}</span>
    </span>
  );
}

export default ResponsibilityBadge;
