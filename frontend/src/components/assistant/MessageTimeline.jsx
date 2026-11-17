import React, { useState } from 'react';
import { User, ChevronDown, ChevronUp } from 'lucide-react';

export function MessageTimeline({ messages = [] }) {
  // By default, latest message is expanded, earlier messages are expandable
  const [expandedIndices, setExpandedIndices] = useState(() => {
    const indices = {};
    if (messages.length > 0) {
      indices[messages.length - 1] = true;
    }
    return indices;
  });

  const toggleExpand = (index) => {
    setExpandedIndices((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  if (!messages || messages.length === 0) {
    return <div className="text-xs text-slate-400 py-6 text-center">No message history found.</div>;
  }

  return (
    <div className="space-y-3">
      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
        Conversation History ({messages.length} {messages.length === 1 ? 'Message' : 'Messages'})
      </div>

      <div className="space-y-2.5">
        {messages.map((msg, index) => {
          const isLatest = index === messages.length - 1;
          const isExpanded = expandedIndices[index] ?? isLatest;
          const dateStr = msg.receivedAt
            ? new Date(msg.receivedAt).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : '';

          const roleBadgeClasses =
            msg.sentByRole === 'ASSISTANT'
              ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20'
              : msg.sentByRole === 'CLIENT'
              ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
              : 'bg-white/[0.04] text-zinc-400 border border-white/[0.08]';

          return (
            <div
              key={msg._id || index}
              className={`rounded-xl border transition ${
                isLatest
                  ? 'border-white/[0.12] bg-white/[0.04] shadow-xs'
                  : 'border-white/[0.06] bg-white/[0.015]'
              }`}
            >
              {/* Message Header */}
              <div
                onClick={() => toggleExpand(index)}
                className="p-3 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-xs font-semibold text-zinc-300 shrink-0">
                    {msg.sender?.name ? msg.sender.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-zinc-200">
                        {msg.sender?.name || 'Unknown'}
                      </span>
                      <span className="text-[10px] text-zinc-500">&lt;{msg.sender?.email}&gt;</span>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-medium uppercase ${roleBadgeClasses}`}
                      >
                        {msg.sentByRole || 'EXTERNAL'}
                      </span>
                    </div>
                    {!isExpanded && (
                      <p className="text-[11px] text-zinc-500 truncate max-w-md mt-0.5">
                        {msg.bodyPlain?.substring(0, 80) || msg.body?.substring(0, 80)}...
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10.5px] text-zinc-500">{dateStr}</span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-zinc-500" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-zinc-500" />
                  )}
                </div>
              </div>

              {/* Message Body (Expanded) */}
              {isExpanded && (
                <div className="px-4 pb-4 pt-2 border-t border-white/[0.06] text-xs text-zinc-300 whitespace-pre-wrap font-sans leading-relaxed">
                  {msg.bodyPlain || msg.body}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default MessageTimeline;
