import React from 'react';

const FORMAT_LABELS = {
  ACTION_REQUIRED: 'Action Required',
  WAITING_FOR_RESPONSE: 'Waiting',
  MEETINGS: 'Meetings',
  MEETINGS_APPOINTMENTS: 'Meetings & Calls',
  IMPORTANT: 'Important',
  GENERAL: 'General'
};

export function SegmentChip({ segment, label, children, className = '' }) {
  const raw = String(segment || label || children || 'General');
  const display =
    FORMAT_LABELS[raw.toUpperCase()] ||
    raw
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium text-zinc-400 bg-white/[0.03] border border-white/[0.06] ${className}`}
    >
      {display}
    </span>
  );
}

export default SegmentChip;
