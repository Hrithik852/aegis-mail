import React from 'react';
import { ShieldCheck, AlertTriangle } from 'lucide-react';

export function ConfidenceMeter({ score = 0, size = 'sm' }) {
  const percentage = Math.round((Number(score) || 0) * 100);
  const isHigh = percentage >= 70;

  const barColor = isHigh ? 'bg-emerald-500' : 'bg-rose-500';
  const textColor = isHigh
    ? 'text-emerald-700 dark:text-emerald-300'
    : 'text-rose-700 dark:text-rose-300';

  return (
    <div className="inline-flex items-center gap-2">
      <div className="w-16 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${Math.min(100, Math.max(5, percentage))}%` }}
        />
      </div>
      <span className={`text-[11px] font-semibold flex items-center gap-1 ${textColor}`}>
        {isHigh ? (
          <ShieldCheck className="w-3.5 h-3.5" />
        ) : (
          <AlertTriangle className="w-3.5 h-3.5" />
        )}
        {percentage}%
      </span>
    </div>
  );
}
