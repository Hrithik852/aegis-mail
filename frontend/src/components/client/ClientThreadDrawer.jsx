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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-[#0c0c0f] h-full shadow-2xl border-l border-white/[0.08] flex flex-col">
        <div className="px-6 py-4 border-b border-white/[0.07] flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-zinc-100 font-medium text-sm">
            <Mail className="w-4 h-4 text-indigo-400" />
            <span className="truncate max-w-md">
              {thread?.subject || 'Original Thread History'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.05] cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading && (
            <div className="font-mono text-xs text-zinc-500 animate-pulse">
              Loading full conversation timeline...
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {error}
            </div>
          )}

          {!loading && !error && <MessageTimeline messages={messages} />}
        </div>
      </div>
    </div>
  );
}

export default ClientThreadDrawer;
