import React from 'react';

const SEGMENT_STYLES = {
  'Action Required': 'text-amber-300/90 border-amber-500/20 bg-amber-500/[0.05]',
  ACTION_REQUIRED: 'text-amber-300/90 border-amber-500/20 bg-amber-500/[0.05]',
  Waiting: 'text-sky-300/90 border-sky-500/20 bg-sky-500/[0.05]',
  WAITING_FOR_RESPONSE: 'text-sky-300/90 border-sky-500/20 bg-sky-500/[0.05]',
  Meetings: 'text-indigo-300/90 border-indigo-500/20 bg-indigo-500/[0.05]',
  MEETINGS_APPOINTMENTS: 'text-indigo-300/90 border-indigo-500/20 bg-indigo-500/[0.05]',
  Important: 'text-rose-300/90 border-rose-500/20 bg-rose-500/[0.05]',
  IMPORTANT: 'text-rose-300/90 border-rose-500/20 bg-rose-500/[0.05]',
  General: 'text-zinc-400 border-white/[0.07] bg-white/[0.03]',
  GENERAL: 'text-zinc-400 border-white/[0.07] bg-white/[0.03]'
};

const DISPLAY_LABELS = {
  ACTION_REQUIRED: 'Action Required',
  WAITING_FOR_RESPONSE: 'Waiting',
  MEETINGS_APPOINTMENTS: 'Meetings',
  IMPORTANT: 'Important',
  GENERAL: 'General'
};

export function SegmentChip({ segment, label, children, className = '', size = 'sm' }) {
  const raw = segment || label || children || 'General';
  const text = typeof raw === 'string' ? raw : 'General';
  const display = DISPLAY_LABELS[text] || text;
  const style = SEGMENT_STYLES[text] || SEGMENT_STYLES[display] || SEGMENT_STYLES.General;

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10.5px] font-medium border tracking-tight ${style} ${className}`}
    >
      {display}
    </span>
  );
}

export default SegmentChip;
