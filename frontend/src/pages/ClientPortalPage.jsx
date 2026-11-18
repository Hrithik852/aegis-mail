import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api.client';
import PrototypeRoleSwitcherBar from '../components/layout/PrototypeRoleSwitcherBar';
import ClientWelcomeHeader from '../components/client/ClientWelcomeHeader';
import ClientDecisionCard from '../components/client/ClientDecisionCard';
import ClientThreadDrawer from '../components/client/ClientThreadDrawer';
import EmptyState from '../components/ui/EmptyState';

export function ClientPortalPage({ onOpenConnectModal }) {
  const { user } = useAuth();
  const [threads, setThreads] = useState([]);
  const [stats, setStats] = useState({ needInputCount: 0, handledByPACount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [inspectThreadId, setInspectThreadId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchClientFeed = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest('/client/threads');
      const items = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.threads)
        ? res.threads
        : [];
      setThreads(items);
      setStats({
        needInputCount: res?.stats?.needInputCount ?? items.length,
        handledByPACount: res?.stats?.handledByPACount ?? 0
      });
    } catch (err) {
      setError(err.message || 'Failed to load executive feed.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClientFeed();
  }, [fetchClientFeed]);

  const handleMarkHandled = async (threadId) => {
    setThreads((prev) => prev.filter((t) => t._id !== threadId));
    setStats((prev) => ({
      needInputCount: Math.max(0, prev.needInputCount - 1),
      handledByPACount: prev.handledByPACount + 1
    }));

    try {
      await apiRequest(`/client/threads/${threadId}/action`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'MARK_HANDLED' })
      });
      showToast('Marked as handled and cleared from your briefing.');
    } catch (err) {
      fetchClientFeed();
      setError(err.message || 'Could not mark thread handled.');
    }
  };

  const handleDelegate = async (threadId, clientNote) => {
    setThreads((prev) => prev.filter((t) => t._id !== threadId));
    setStats((prev) => ({
      needInputCount: Math.max(0, prev.needInputCount - 1),
      handledByPACount: prev.handledByPACount + 1
    }));

    try {
      await apiRequest(`/client/threads/${threadId}/action`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'DELEGATE_TO_ASSISTANT',
          clientNote
        })
      });
      showToast('Dispatched to Assistant with your instructions.');
    } catch (err) {
      fetchClientFeed();
      setError(err.message || 'Could not delegate thread.');
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col">
      <PrototypeRoleSwitcherBar
        onSyncComplete={fetchClientFeed}
        onSelectThread={(id) => setInspectThreadId(id)}
        onOpenConnectModal={onOpenConnectModal}
      />

      {toast && (
        <div className="fixed bottom-5 left-4 right-4 sm:left-auto sm:right-6 z-50 surface-glass flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-zinc-100 text-xs font-medium shadow-2xl safe-bottom max-w-md sm:ml-auto">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10 safe-bottom">
        <ClientWelcomeHeader
          userName={user?.name || 'Elena'}
          needInputCount={stats.needInputCount}
          handledByPACount={stats.handledByPACount}
          onRefresh={fetchClientFeed}
          isRefreshing={loading}
        />

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-44 rounded-xl surface-card p-6 animate-pulse"
              />
            ))}
          </div>
        ) : threads.length === 0 ? (
          <EmptyState
            title="Zero Executive Bottlenecks"
            description="No threads require your personal decision right now. Your Assistant and AI Triage have the inbox under control."
          />
        ) : (
          <div className="space-y-4">
            {threads.map((thread) => (
              <ClientDecisionCard
                key={thread._id}
                thread={thread}
                onMarkHandled={handleMarkHandled}
                onDelegate={handleDelegate}
                onInspectThread={(id) => setInspectThreadId(id)}
              />
            ))}
          </div>
        )}
      </main>

      <ClientThreadDrawer
        threadId={inspectThreadId}
        onClose={() => setInspectThreadId(null)}
      />
    </div>
  );
}

export default ClientPortalPage;
