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
              ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
              : msg.sentByRole === 'CLIENT'
              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

          return (
            <div
              key={msg._id || index}
              className={`rounded-xl border transition ${
                isLatest
                  ? 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40'
              }`}
            >
              {/* Message Header */}
              <div
                onClick={() => toggleExpand(index)}
                className="p-3 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                    {msg.sender?.name ? msg.sender.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {msg.sender?.name || 'Unknown'}
                      </span>
                      <span className="text-[10px] text-slate-400">&lt;{msg.sender?.email}&gt;</span>
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded font-semibold uppercase ${roleBadgeClasses}`}
                      >
                        {msg.sentByRole || 'EXTERNAL'}
                      </span>
                    </div>
                    {!isExpanded && (
                      <p className="text-[11px] text-slate-400 truncate max-w-md mt-0.5">
                        {msg.bodyPlain?.substring(0, 80)}...
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">{dateStr}</span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </div>

              {/* Message Body (Expanded) */}
              {isExpanded && (
                <div className="px-4 pb-4 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
                  {msg.bodyPlain}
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
