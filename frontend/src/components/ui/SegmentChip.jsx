import React from 'react';
import { AlertCircle, Clock, Calendar, Star, Tag } from 'lucide-react';

const SEGMENT_CONFIG = {
  ACTION_REQUIRED: {
    label: 'Action Required',
    icon: AlertCircle,
    classes: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900',
  },
  WAITING_FOR_RESPONSE: {
    label: 'Waiting',
    icon: Clock,
    classes: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
  },
  MEETINGS_APPOINTMENTS: {
    label: 'Meeting',
    icon: Calendar,
    classes: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900',
  },
  IMPORTANT: {
    label: 'Important',
    icon: Star,
    classes: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-900',
  },
  GENERAL: {
    label: 'General',
    icon: Tag,
    classes: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
};

export function SegmentChip({ segment, size = 'sm' }) {
  const config = SEGMENT_CONFIG[segment] || SEGMENT_CONFIG.GENERAL;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 border rounded-md font-medium shrink-0 ${
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${config.classes}`}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}

export default SegmentChip;
