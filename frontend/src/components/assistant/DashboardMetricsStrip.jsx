import React, { useState } from 'react';
import { Sparkles, Crown, HelpCircle, Calendar, Clock, ChevronDown } from 'lucide-react';

export function DashboardMetricsStrip({ metrics = {}, onFilterClick }) {
  const [showMeetingsModal, setShowMeetingsModal] = useState(false);

  const upcoming = metrics.upcomingMeetings || [];

  return (
    <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-between gap-3 overflow-x-auto text-xs shrink-0 select-none">
      <div className="flex items-center gap-2">
        {/* Metric 1: Assistant to Reply */}
        <button
          onClick={() => onFilterClick?.('ASSISTANT_TO_REPLY')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-200 border border-indigo-200/80 dark:border-indigo-800 transition"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <span>PA to Reply:</span>
          <span className="font-bold">{metrics.assistantToReply || 0}</span>
        </button>

        {/* Metric 2: Client to Reply */}
        <button
          onClick={() => onFilterClick?.('CLIENT_TO_REPLY')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800 transition"
        >
          <Crown className="w-3.5 h-3.5 text-amber-600" />
          <span>Client to Reply:</span>
          <span className="font-bold">{metrics.clientToReply || 0}</span>
        </button>

        {/* Metric 3: Needs Review */}
        {metrics.needsReview > 0 && (
          <button
            onClick={() => onFilterClick?.('NEEDS_REVIEW')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-200 border border-rose-300 dark:border-rose-800 animate-pulse transition"
          >
            <HelpCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>Needs Review:</span>
            <span className="font-bold">{metrics.needsReview}</span>
          </button>
        )}

        {/* Metric 4: Waiting for Response */}
        <button
          onClick={() => onFilterClick?.('WAITING_FOR_RESPONSE')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition"
        >
          <Clock className="w-3.5 h-3.5 text-slate-500" />
          <span>Waiting:</span>
          <span className="font-bold">{metrics.waitingForResponse || 0}</span>
        </button>
      </div>

      {/* Right side: Upcoming Calendar Events summary */}
      <div className="relative">
        <button
          onClick={() => setShowMeetingsModal(!showMeetingsModal)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-medium transition"
        >
          <Calendar className="w-3.5 h-3.5 text-blue-600" />
          <span>Upcoming Meetings:</span>
          <span className="font-bold">{upcoming.length}</span>
          <ChevronDown className="w-3 h-3 text-blue-400" />
        </button>

        {showMeetingsModal && (
          <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-3 z-30">
            <div className="text-xs font-bold text-slate-900 dark:text-white mb-2 flex items-center justify-between">
              <span>Extracted Calendar Events</span>
              <span className="text-[10px] text-slate-400 font-normal">AI Identified</span>
            </div>
            {upcoming.length === 0 ? (
              <p className="text-xs text-slate-500 py-3 text-center">No upcoming events extracted.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {upcoming.map((ev, i) => (
                  <div
                    key={i}
                    className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 text-xs"
                  >
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{ev.title}</div>
                    <div className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-0.5">
                      📅 {new Date(ev.startTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                    </div>
                    {ev.locationOrLink && (
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        📍 {ev.locationOrLink}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
