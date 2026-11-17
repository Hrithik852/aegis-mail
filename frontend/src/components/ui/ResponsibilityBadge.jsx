import React from 'react';
import { Sparkles, Crown, CheckCircle2, HelpCircle } from 'lucide-react';

const BADGE_CONFIG = {
  ASSISTANT_TO_REPLY: {
    label: 'Assistant to Reply',
    icon: Sparkles,
    classes:
      'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800',
  },
  CLIENT_TO_REPLY: {
    label: 'Client to Reply',
    icon: Crown,
    classes:
      'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800',
  },
  NO_REPLY_NEEDED: {
    label: 'No Reply Needed',
    icon: CheckCircle2,
    classes:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800',
  },
  NEEDS_REVIEW: {
    label: 'Needs Review',
    icon: HelpCircle,
    classes:
      'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800',
  },
};

export function ResponsibilityBadge({ responsibility, size = 'sm' }) {
  const config = BADGE_CONFIG[responsibility] || BADGE_CONFIG.NEEDS_REVIEW;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium border rounded-full ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs'
      } ${config.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
