import React, { useState } from 'react';
import { Sparkles, Crown, HelpCircle, Calendar, Clock, ChevronDown } from 'lucide-react';

export function DashboardMetricsStrip({ metrics = {}, onFilterClick }) {
  const [showMeetingsModal, setShowMeetingsModal] = useState(false);

  const upcoming = metrics.upcomingMeetings || [];

  return (
    <div className="bg-[#0c0c0f] border-b border-white/[0.08] px-4 py-2 flex items-center justify-between gap-3 overflow-x-auto text-xs shrink-0 select-none">
      <div className="flex items-center gap-2">
        {/* Metric 1: Assistant to Reply */}
        <button
          onClick={() => onFilterClick?.('ASSISTANT_TO_REPLY')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 transition"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span className="text-zinc-300">PA to Reply:</span>
          <span className="font-mono font-bold text-indigo-200">{metrics.assistantToReply || 0}</span>
        </button>

        {/* Metric 2: Client to Reply */}
        <button
          onClick={() => onFilterClick?.('CLIENT_TO_REPLY')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 transition"
        >
          <Crown className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-zinc-300">Client to Reply:</span>
          <span className="font-mono font-bold text-amber-200">{metrics.clientToReply || 0}</span>
        </button>

        {/* Metric 3: Needs Review */}
        {metrics.needsReview > 0 && (
          <button
            onClick={() => onFilterClick?.('NEEDS_REVIEW')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse transition"
          >
            <HelpCircle className="w-3.5 h-3.5 text-rose-400" />
            <span className="text-zinc-300">Needs Review:</span>
            <span className="font-mono font-bold text-rose-200">{metrics.needsReview}</span>
          </button>
        )}

        {/* Metric 4: Waiting for Response */}
        <button
          onClick={() => onFilterClick?.('WAITING_FOR_RESPONSE')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.03] hover:bg-white/[0.06] text-zinc-300 border border-white/[0.06] transition"
        >
          <Clock className="w-3.5 h-3.5 text-zinc-400" />
          <span className="text-zinc-400">Waiting:</span>
          <span className="font-mono font-bold text-zinc-200">{metrics.waitingForResponse || 0}</span>
        </button>
      </div>

      {/* Right side: Upcoming Calendar Events summary */}
      <div className="relative">
        <button
          onClick={() => setShowMeetingsModal(!showMeetingsModal)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/30 font-medium transition"
        >
          <Calendar className="w-3.5 h-3.5 text-sky-400" />
          <span className="text-zinc-300">Meetings:</span>
          <span className="font-mono font-bold text-sky-200">{upcoming.length}</span>
          <ChevronDown className="w-3 h-3 text-sky-400/80" />
        </button>

        {showMeetingsModal && (
          <div className="absolute right-0 mt-2 w-80 bg-[#101014] border border-white/[0.12] rounded-xl shadow-2xl p-3 z-30">
            <div className="text-xs font-semibold text-zinc-100 mb-2 flex items-center justify-between">
              <span>Extracted Calendar Events</span>
              <span className="text-[10px] font-mono text-zinc-400">AI Identified</span>
            </div>
            {upcoming.length === 0 ? (
              <p className="text-xs text-zinc-400 py-3 text-center">No upcoming events extracted.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {upcoming.map((ev, i) => (
                  <div
                    key={i}
                    className="p-2 rounded-lg bg-zinc-950/60 border border-white/[0.06] text-xs"
                  >
                    <div className="font-medium text-zinc-200">{ev.title}</div>
                    <div className="text-[11px] font-mono text-indigo-400 mt-0.5">
                      📅 {new Date(ev.startTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                    </div>
                    {ev.locationOrLink && (
                      <div className="text-[10px] text-zinc-400 truncate mt-0.5">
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

export default DashboardMetricsStrip;
