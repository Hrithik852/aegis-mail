import React, { useState } from 'react';
import { Sparkles, RotateCcw, Calendar, ArrowRight } from 'lucide-react';
import ResponsibilityBadge from '../ui/ResponsibilityBadge';
import ConfidenceMeter from '../ui/ConfidenceMeter';

const RESPONSIBILITY_OPTIONS = [
  { value: 'ASSISTANT_TO_REPLY', label: 'PA Action' },
  { value: 'CLIENT_TO_REPLY', label: 'Executive Decision' },
  { value: 'NEEDS_REVIEW', label: 'Needs Review' },
  { value: 'NO_REPLY_NEEDED', label: 'Handled / FYI' }
];

export function AITriagePanel({
  thread,
  triage: propTriage,
  onClassify,
  onOverride,
  onUpdateClassification,
  onReanalyze,
  isReanalyzing = false
}) {
  const [busyOverride, setBusyOverride] = useState(false);

  const triage = propTriage || thread?.aiTriage || {};
  const responsibility = triage.responsibility || 'NEEDS_REVIEW';

  const handleResponsibilityChange = async (e) => {
    const nextValue = e.target.value;
    const handler = onClassify || onOverride || onUpdateClassification;
    if (!handler) return;

    setBusyOverride(true);
    try {
      await handler(nextValue);
    } finally {
      setBusyOverride(false);
    }
  };

  return (
    <section className="surface-card rounded-2xl p-5 mb-6 relative overflow-hidden">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 mb-3.5 border-b border-white/[0.06]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Triage Intelligence</span>
          </div>
          <ResponsibilityBadge responsibility={responsibility} />
          <ConfidenceMeter confidence={triage.confidence} showLabel={false} />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={responsibility}
            onChange={handleResponsibilityChange}
            disabled={busyOverride}
            aria-label="Override classification"
            className="rounded-lg bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.09] px-2.5 py-1 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 transition cursor-pointer"
          >
            {RESPONSIBILITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-zinc-900 text-zinc-100">
                Route: {opt.label}
              </option>
            ))}
          </select>

          {onReanalyze && (
            <button
              type="button"
              onClick={onReanalyze}
              disabled={isReanalyzing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-white/[0.03] hover:bg-white/[0.07] text-zinc-400 hover:text-zinc-200 border border-white/[0.07] transition disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isReanalyzing ? 'animate-spin text-indigo-400' : ''}`} />
              <span>Re-analyze</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Executive Summary (Generous Typography) */}
      <p className="text-[13.5px] text-zinc-200 leading-relaxed">
        {triage.summary || thread?.snippet || 'No AI summary available.'}
      </p>

      {/* Bespoke Inline Decision Pill (Replaces Boxy Warning Alert) */}
      {triage.whyClientNeeded && (
        <div className="mt-3.5 callout-inline px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)] shrink-0" />
            <span className="text-xs text-amber-100/90 leading-snug">
              <strong className="font-medium text-amber-300 mr-1.5">
                Executive Input:
              </strong>
              {triage.whyClientNeeded}
            </span>
          </div>
        </div>
      )}

      {/* Extracted Meeting Pill (If present) */}
      {triage.extractedEvent?.title && (
        <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-500/[0.08] border border-indigo-500/20 text-xs text-indigo-200">
          <Calendar className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span className="font-medium">{triage.extractedEvent.title}</span>
          {triage.extractedEvent.startTime && (
            <>
              <ArrowRight className="w-3 h-3 text-indigo-400/60" />
              <span className="font-mono text-[11px] text-indigo-300">
                {new Date(triage.extractedEvent.startTime).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </>
          )}
        </div>
      )}
    </section>
  );
}

export default AITriagePanel;
