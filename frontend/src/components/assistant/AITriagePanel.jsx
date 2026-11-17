import React, { useState } from 'react';
import {
  Sparkles,
  Crown,
  Calendar,
  RefreshCw,
  Edit3,
  Check,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { ConfidenceMeter } from '../ui/ConfidenceMeter';
import { ResponsibilityBadge } from '../ui/ResponsibilityBadge';

export function AITriagePanel({ thread, onClassify, onReanalyze, isUpdating = false }) {
  const [isEditing, setIsEditing] = useState(false);
  const [selectedResp, setSelectedResp] = useState(thread?.replyResponsibility);
  const [reasonNote, setReasonNote] = useState('');

  if (!thread) return null;

  const triage = thread.aiTriage || {};
  const isClientNeeded = thread.replyResponsibility === 'CLIENT_TO_REPLY';

  const handleSaveOverride = async () => {
    if (selectedResp) {
      await onClassify(selectedResp, thread.segments, reasonNote);
      setIsEditing(false);
      setReasonNote('');
    }
  };

  return (
    <div className="bg-violet-50/40 dark:bg-violet-950/20 border border-violet-200/80 dark:border-violet-900/60 rounded-xl p-4 space-y-3.5 mb-4 shadow-xs">
      {/* Header Row: Title + Confidence + Re-analyze */}
      <div className="flex items-center justify-between gap-2 border-b border-violet-200/60 dark:border-violet-900/40 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-violet-600 text-white shadow-xs">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-violet-950 dark:text-violet-200 flex items-center gap-1.5">
              <span>AI Triage & Synthesis</span>
              {thread.classificationSource === 'MANUAL_ASSISTANT' && (
                <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  Manual Override
                </span>
              )}
            </h3>
            <div className="text-[10px] text-violet-600 dark:text-violet-400">
              Evaluated with Gemini 2.5 Flash
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ConfidenceMeter score={triage.confidenceScore || 0} />
          <button
            onClick={onReanalyze}
            disabled={isUpdating}
            className="p-1.5 rounded-lg text-violet-700 hover:bg-violet-100 dark:text-violet-300 dark:hover:bg-violet-900/60 transition disabled:opacity-50"
            title="Re-run AI Triage on this thread"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isUpdating ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* AI Summary */}
      <div className="space-y-1">
        <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          Executive Summary
        </div>
        <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
          {triage.summary || 'Summary pending analysis.'}
        </p>
      </div>

      {/* Why Client is Needed (Banner when CLIENT_TO_REPLY) */}
      {isClientNeeded && (
        <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
            <Crown className="w-3.5 h-3.5 text-amber-600" />
            <span>Why Client Reply is Required:</span>
          </div>
          <p className="text-xs text-amber-800 dark:text-amber-300">
            {triage.whyClientNeeded ||
              'Requires CEO governance sign-off or executive authority.'}
          </p>
        </div>
      )}

      {/* Extracted Calendar Events */}
      {triage.extractedEvents && triage.extractedEvents.length > 0 && (
        <div className="space-y-1 pt-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Calendar className="w-3 h-3 text-blue-500" /> Extracted Event / Deadline
          </div>
          <div className="space-y-1.5">
            {triage.extractedEvents.map((ev, i) => (
              <div
                key={i}
                className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-violet-200/50 dark:border-slate-800 text-xs flex items-center justify-between"
              >
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {ev.title}
                  </span>
                  <div className="text-[11px] text-indigo-600 dark:text-indigo-400">
                    📅 {new Date(ev.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                  </div>
                </div>
                {ev.locationOrLink && (
                  <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                    {ev.locationOrLink}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manual Override Bar */}
      <div className="pt-2 border-t border-violet-200/60 dark:border-violet-900/40 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-500 text-[11px] font-medium">Assignment:</span>
          <ResponsibilityBadge responsibility={thread.replyResponsibility} size="sm" />
        </div>

        {!isEditing ? (
          <button
            onClick={() => {
              setSelectedResp(thread.replyResponsibility);
              setIsEditing(true);
            }}
            className="inline-flex items-center gap-1 text-[11px] text-indigo-600 hover:text-indigo-700 font-semibold transition"
          >
            <Edit3 className="w-3 h-3" />
            <span>Override Responsibility</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <select
              value={selectedResp}
              onChange={(e) => setSelectedResp(e.target.value)}
              className="text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-slate-800 dark:text-slate-200"
            >
              <option value="ASSISTANT_TO_REPLY">Assistant to Reply</option>
              <option value="CLIENT_TO_REPLY">Client to Reply</option>
              <option value="NO_REPLY_NEEDED">No Reply Needed</option>
              <option value="NEEDS_REVIEW">Needs Review</option>
            </select>
            <button
              onClick={handleSaveOverride}
              disabled={isUpdating}
              className="px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1"
            >
              <Check className="w-3 h-3" /> Save
            </button>
            <button
              onClick={() => setIsEditing(false)}
              className="px-2 py-1 text-xs text-slate-400 hover:text-slate-600"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
