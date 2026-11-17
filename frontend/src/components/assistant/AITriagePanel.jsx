import React, { useState } from 'react';
import { Sparkles, RotateCcw, Calendar, AlertTriangle } from 'lucide-react';
import ResponsibilityBadge from '../ui/ResponsibilityBadge';
import ConfidenceMeter from '../ui/ConfidenceMeter';
import SegmentChip from '../ui/SegmentChip';

const RESPONSIBILITY_OPTIONS = [
  { value: 'ASSISTANT_TO_REPLY', label: 'PA to Reply' },
  { value: 'CLIENT_TO_REPLY', label: 'Client Decision' },
  { value: 'NEEDS_REVIEW', label: 'Needs Review' },
  { value: 'NO_REPLY_NEEDED', label: 'No Reply Needed' }
];

export function AITriagePanel({
  thread,
  triage: propTriage,
  onClassify,
  onOverride,
  onUpdateClassification,
  onReanalyze,
  isReanalyzing = false,
  isUpdating = false
}) {
  const [busyOverride, setBusyOverride] = useState(false);

  const triage = propTriage || thread?.aiTriage || {};
  const responsibility =
    triage.responsibility || thread?.replyResponsibility || 'NEEDS_REVIEW';
  const segments = triage.segments || thread?.segments || [];
  const rawConfidence = triage.confidence ?? triage.confidenceScore ?? 0.85;
  const extractedEvent = triage.extractedEvent || triage.extractedEvents?.[0];

  const handleResponsibilityChange = async (e) => {
    const nextValue = e.target.value;
    const handler = onClassify || onOverride || onUpdateClassification;
    if (!handler) return;

    setBusyOverride(true);
    try {
      await handler(nextValue, segments, 'Manual classification override');
    } finally {
      setBusyOverride(false);
    }
  };

  const reanalyzeHandler = onReanalyze;
  const reanalyzingState = isReanalyzing || isUpdating;

  return (
    <section className="surface-card rounded-xl p-4 sm:p-5 mb-5 relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-indigo-500/40 via-violet-500/40 to-transparent" />

      {/* Top Bar: AI Telemetry + Confidence + Re-analyze + Override Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 mb-3.5 border-b border-white/[0.06]">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>AI Triage</span>
          </div>

          <ResponsibilityBadge responsibility={responsibility} />
          <ConfidenceMeter confidence={rawConfidence} showLabel={false} />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={responsibility}
            onChange={handleResponsibilityChange}
            disabled={busyOverride}
            aria-label="Override responsibility classification"
            className="rounded-lg bg-zinc-900 border border-white/[0.1] px-2.5 py-1 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            {RESPONSIBILITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-zinc-900 text-zinc-100">
                Override: {opt.label}
              </option>
            ))}
          </select>

          {reanalyzeHandler && (
            <button
              type="button"
              onClick={reanalyzeHandler}
              disabled={reanalyzingState}
              title="Re-run Gemini Triage"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 border border-white/[0.08] transition disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${reanalyzingState ? 'animate-spin text-indigo-400' : ''}`} />
              <span className="hidden sm:inline">Re-analyze</span>
            </button>
          )}
        </div>
      </div>

      {/* Distilled Executive Summary */}
      <p className="text-[13px] text-zinc-200 leading-relaxed mb-3">
        {triage.summary || thread?.snippet || 'No AI summary generated yet.'}
      </p>

      {/* Why Client Needed Callout */}
      {triage.whyClientNeeded && (
        <div className="pl-3 py-1 border-l-2 border-amber-400/70 bg-amber-500/[0.05] rounded-r-md mb-3 flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-200/90">
            <strong className="font-mono text-[10px] uppercase tracking-wider text-amber-400 block">
              Executive Bottleneck
            </strong>
            {triage.whyClientNeeded}
          </div>
        </div>
      )}

      {/* Bottom Row: Segments + Extracted Calendar Event */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {segments.map((seg) => (
            <SegmentChip key={seg} segment={seg} />
          ))}
        </div>

        {extractedEvent?.title && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-500/[0.08] border border-indigo-500/20 text-[11px] text-indigo-300">
            <Calendar className="w-3 h-3 text-indigo-400" />
            <span>{extractedEvent.title}</span>
          </div>
        )}
      </div>
    </section>
  );
}

export default AITriagePanel;
