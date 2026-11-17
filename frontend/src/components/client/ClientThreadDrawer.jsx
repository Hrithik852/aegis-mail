import React, { useEffect, useState } from 'react';
import { X, Mail } from 'lucide-react';
import { apiRequest } from '../../services/api.client';
import MessageTimeline from '../assistant/MessageTimeline';

export function ClientThreadDrawer({ threadId, onClose }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!threadId) return;
    let isMounted = true;
    setLoading(true);
    setError(null);

    apiRequest(`/threads/${threadId}`)
      .then((res) => {
        if (!isMounted) return;
        const payload = res?.data || res;
        setDetail(payload);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || 'Could not load thread messages.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [threadId]);

  if (!threadId) return null;

  const thread = detail?.thread || detail;
  const messages = detail?.messages || thread?.messages || [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-950 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-semibold">
            <Mail className="w-4 h-4 text-violet-500" />
            <span className="truncate max-w-md">
              {thread?.subject || 'Original Email Thread'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading && (
            <div className="text-sm text-slate-500 dark:text-slate-400 animate-pulse">
              Loading full conversation history...
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm">
              {error}
            </div>
          )}

          {!loading && !error && (
            <MessageTimeline messages={messages} />
          )}
        </div>
      </div>
    </div>
  );
}

export default ClientThreadDrawer;
