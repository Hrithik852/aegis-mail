import React from 'react';

export function ConfidenceMeter({ confidence, confidenceScore, score, showLabel = true }) {
  const raw = confidence ?? confidenceScore ?? score ?? 0.85;
  const normalized = raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
  const isLow = normalized < 70;

  return (
    <div className="inline-flex items-center gap-2">
      {showLabel && (
        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
          Confidence
        </span>
      )}
      <div className="w-14 h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isLow ? 'bg-rose-400' : 'bg-emerald-400'
          }`}
          style={{ width: `${Math.min(100, Math.max(5, normalized))}%` }}
        />
      </div>
      <span
        className={`font-mono text-[11px] font-medium ${
          isLow ? 'text-rose-400' : 'text-zinc-300'
        }`}
      >
        {normalized}%
      </span>
    </div>
  );
}

export default ConfidenceMeter;
