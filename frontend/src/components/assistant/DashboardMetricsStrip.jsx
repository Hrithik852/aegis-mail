import React, { useState } from 'react';
import { Calendar, Clock, ArrowUpRight, X } from 'lucide-react';

export function DashboardMetricsStrip({
  metrics = {},
  activeResponsibility,
  onSelectResponsibility,
  onFilterClick,
  onSelectThread
}) {
  const [showMeetings, setShowMeetings] = useState(false);

  const counts = metrics?.counts || metrics?.byResponsibility || metrics || {};
  const paCount = counts.ASSISTANT_TO_REPLY ?? metrics?.assistantToReply ?? counts.paToReply ?? 0;
  const clientCount = counts.CLIENT_TO_REPLY ?? metrics?.clientToReply ?? 0;
  const reviewCount = counts.NEEDS_REVIEW ?? metrics?.needsReview ?? 0;
  const waitingCount = counts.WAITING_FOR_RESPONSE ?? metrics?.waitingForResponse ?? 0;
  const upcomingEvents = metrics?.upcomingMeetings || metrics?.upcomingEvents || metrics?.meetings || [];

  const pills = [
    {
      id: 'ASSISTANT_TO_REPLY',
      label: 'PA Action',
      count: paCount,
      dot: 'bg-indigo-400',
      activeRing: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-200'
    },
    {
      id: 'CLIENT_TO_REPLY',
      label: 'Executive',
      count: clientCount,
      dot: 'bg-amber-400',
      activeRing: 'border-amber-500/40 bg-amber-500/10 text-amber-200'
    },
    {
      id: 'NEEDS_REVIEW',
      label: 'Review',
      count: reviewCount,
      dot: 'bg-rose-400',
      activeRing: 'border-rose-500/40 bg-rose-500/10 text-rose-200'
    },
    {
      id: 'WAITING_FOR_RESPONSE',
      label: 'Waiting',
      count: waitingCount,
      dot: 'bg-zinc-400',
      activeRing: 'border-white/[0.12] bg-white/[0.06] text-zinc-200'
    }
  ];

  const handlePillClick = (id) => {
    if (onFilterClick) onFilterClick(id);
    if (onSelectResponsibility) {
      onSelectResponsibility(activeResponsibility === id ? null : id);
    }
  };

  return (
    <div className="relative z-30 shrink-0 px-3 sm:px-4 py-2 sm:py-2.5 border-b border-white/[0.06] bg-[#0b0b0e] flex items-center justify-between gap-2 overflow-hidden">
      {/* Left: Horizontally scrollable telemetry pills on mobile */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink min-w-0 py-0.5">
        {pills.map((pill) => {
          const isActive = activeResponsibility === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => handlePillClick(pill.id)}
              className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer shrink-0 ${
                isActive
                  ? pill.activeRing
                  : 'border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${pill.dot}`} />
              <span className="whitespace-nowrap">{pill.label}</span>
              <span className="font-mono text-[11px] font-semibold text-zinc-200 ml-0.5">
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Right: Unclipped Downward Meetings Popover (Bottom sheet on mobile) */}
      <div className="relative shrink-0">
        <button
          type="button"
          aria-label="Meetings"
          onClick={() => setShowMeetings((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
            showMeetings
              ? 'bg-indigo-500/15 text-indigo-200 border-indigo-500/40'
              : 'bg-white/[0.02] hover:bg-white/[0.05] text-zinc-300 border-white/[0.07]'
          }`}
        >
          <Calendar className="w-3.5 h-3.5 text-indigo-400" />
          <span className="whitespace-nowrap hidden xs:inline sm:inline">Meetings</span>
          <span className="font-mono text-[11px] px-1.5 rounded bg-indigo-500/20 text-indigo-300">
            {upcomingEvents.length}
          </span>
        </button>

        {showMeetings && (
          <>
            <div
              className="fixed inset-0 z-40 bg-black/60 md:bg-transparent"
              onClick={() => setShowMeetings(false)}
            />
            {/* Desktop Popover (md+) */}
            <div className="hidden md:block absolute right-0 top-full mt-2 w-80 rounded-xl bg-[#121217] border border-white/[0.12] shadow-[0_20px_50px_rgba(0,0,0,0.8)] p-3.5 z-50">
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-white/[0.06]">
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                  Upcoming Extracted Meetings
                </span>
                <span className="font-mono text-[10px] text-indigo-400">
                  {upcomingEvents.length} Scheduled
                </span>
              </div>

              {upcomingEvents.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">
                  No upcoming calendar events detected.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {upcomingEvents.map((ev, idx) => {
                    const tId = ev.threadId || ev._id;
                    return (
                      <div
                        key={tId || idx}
                        onClick={() => {
                          if (tId && onSelectThread) onSelectThread(tId);
                          setShowMeetings(false);
                        }}
                        className="group p-2.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.05] hover:border-indigo-500/30 transition cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-medium text-zinc-100 group-hover:text-white leading-snug">
                            {ev.title || ev.subject}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-indigo-400 shrink-0" />
                        </div>
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-indigo-400 mt-1.5">
                          <Clock className="w-3 h-3" />
                          <span>
                            {ev.dateText ||
                              (ev.startTime
                                ? new Date(ev.startTime).toLocaleString([], {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })
                                : 'Time TBD')}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mobile Bottom Sheet (< md) */}
            <div className="md:hidden fixed inset-x-0 bottom-0 max-h-[75dvh] rounded-t-2xl bg-[#121217] border-t border-white/[0.15] shadow-[0_-10px_40px_rgba(0,0,0,0.8)] p-4 z-50 flex flex-col safe-bottom">
              <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-3 shrink-0" />
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-white/[0.06] shrink-0">
                <span className="font-mono text-xs uppercase tracking-wider text-zinc-300 font-semibold">
                  Upcoming Meetings
                </span>
                <button
                  type="button"
                  onClick={() => setShowMeetings(false)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200"
                  aria-label="Close meetings sheet"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {upcomingEvents.length === 0 ? (
                <p className="text-xs text-zinc-500 py-6 text-center">
                  No upcoming calendar events detected.
                </p>
              ) : (
                <div className="space-y-2 overflow-y-auto pr-1 pb-4">
                  {upcomingEvents.map((ev, idx) => {
                    const tId = ev.threadId || ev._id;
                    return (
                      <div
                        key={tId || idx}
                        onClick={() => {
                          if (tId && onSelectThread) onSelectThread(tId);
                          setShowMeetings(false);
                        }}
                        className="group p-3 rounded-lg bg-white/[0.03] active:bg-white/[0.08] border border-white/[0.07] transition cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-medium text-zinc-100 leading-snug">
                            {ev.title || ev.subject}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                        </div>
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-indigo-400 mt-1.5">
                          <Clock className="w-3 h-3" />
                          <span>
                            {ev.dateText ||
                              (ev.startTime
                                ? new Date(ev.startTime).toLocaleString([], {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })
                                : 'Time TBD')}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default DashboardMetricsStrip;
