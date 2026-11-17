import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api.client';
import PrototypeRoleSwitcherBar from '../components/layout/PrototypeRoleSwitcherBar';
import ClientWelcomeHeader from '../components/client/ClientWelcomeHeader';
import ClientDecisionCard from '../components/client/ClientDecisionCard';
import ClientThreadDrawer from '../components/client/ClientThreadDrawer';
import SimulateEmailModal from '../components/layout/SimulateEmailModal';
import EmptyState from '../components/ui/EmptyState';

export function ClientPortalPage({ onOpenConnectModal }) {
  const { user } = useAuth();
  const [threads, setThreads] = useState([]);
  const [stats, setStats] = useState({ needInputCount: 0, handledByPACount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [inspectThreadId, setInspectThreadId] = useState(null);
  const [toast, setToast] = useState(null);
  const [isSimulateModalOpen, setIsSimulateModalOpen] = useState(false);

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
    // Optimistic removal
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
      showToast('Marked as handled and removed from your queue.');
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
      showToast('Handed back to your Assistant with instructions.');
    } catch (err) {
      fetchClientFeed();
      setError(err.message || 'Could not delegate thread.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <PrototypeRoleSwitcherBar
        onOpenConnectModal={onOpenConnectModal}
        onSyncComplete={fetchClientFeed}
        onOpenSimulateModal={() => setIsSimulateModalOpen(true)}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <ClientWelcomeHeader
          userName={user?.name || 'Executive'}
          needInputCount={stats.needInputCount}
          handledByPACount={stats.handledByPACount}
          onRefresh={fetchClientFeed}
          isRefreshing={loading}
        />

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-48 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 animate-pulse"
              />
            ))}
          </div>
        ) : threads.length === 0 ? (
          <EmptyState
            title="You're at Inbox Zero"
            description="No emails require your direct input right now. Your Assistant and AI Triage are handling the rest."
          />
        ) : (
          <div className="space-y-5">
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

      <SimulateEmailModal
        isOpen={isSimulateModalOpen}
        onClose={() => setIsSimulateModalOpen(false)}
        onSimulated={fetchClientFeed}
      />
    </div>
  );
}

export default ClientPortalPage;
