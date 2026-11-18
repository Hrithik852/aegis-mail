import React, { useState, useEffect } from 'react';
import { PrototypeRoleSwitcherBar } from '../components/layout/PrototypeRoleSwitcherBar';
import { SegmentSidebar } from '../components/assistant/SegmentSidebar';
import { DashboardMetricsStrip } from '../components/assistant/DashboardMetricsStrip';
import { ThreadFilterBar } from '../components/assistant/ThreadFilterBar';
import { ThreadList } from '../components/assistant/ThreadList';
import { ThreadInspector } from '../components/assistant/ThreadInspector';
import { AskAIDrawer } from '../components/assistant/AskAIDrawer';
import { SimulateEmailModal } from '../components/layout/SimulateEmailModal';
import { useDashboardMetrics } from '../hooks/useDashboardMetrics';
import { useThreads } from '../hooks/useThreads';
import { useThreadDetail } from '../hooks/useThreadDetail';

export function AssistantDashboardPage({ onOpenConnectModal }) {
  // Navigation & Filter state
  const [filter, setFilter] = useState({
    responsibility: null,
    segment: null,
    isImportant: null,
  });
  const [isUnread, setIsUnread] = useState(null);
  const [isImportant, setIsImportant] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedThreadId, setSelectedThreadId] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAskAIOpen, setIsAskAIOpen] = useState(false);
  const [isSimulateModalOpen, setIsSimulateModalOpen] = useState(false);

  // Single source of truth for mobile detail view
  const showDetail = Boolean(selectedThreadId);

  // Data Hooks
  const { metrics, refreshMetrics } = useDashboardMetrics();

  const {
    threads,
    loading: threadsLoading,
    refreshThreads,
    setThreads,
  } = useThreads({
    responsibility: filter.responsibility,
    segment: filter.segment,
    isUnread,
    isImportant: filter.isImportant !== null ? filter.isImportant : isImportant,
    search: searchQuery,
  });

  // Automatically select the first thread on desktop / tablet (md+ >= 768px)
  useEffect(() => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    if (isMobile) return;

    if (threads.length > 0 && !selectedThreadId) {
      setSelectedThreadId(threads[0]._id);
    } else if (threads.length > 0 && !threads.find((t) => t._id === selectedThreadId)) {
      setSelectedThreadId(threads[0]._id);
    }
  }, [threads, selectedThreadId]);

  // Handle local state updates from inspector
  const handleThreadUpdated = (updated) => {
    setThreads((prev) => prev.map((t) => (t._id === updated._id ? { ...t, ...updated } : t)));
    refreshMetrics();
  };

  const {
    thread: activeThread,
    messages: activeMessages,
    loading: detailLoading,
    updating: detailUpdating,
    classify,
    toggleUnread,
    toggleImportant,
    reanalyze,
    refreshDetail,
  } = useThreadDetail(selectedThreadId, handleThreadUpdated);

  // Sync complete trigger from top bar
  const handleSyncComplete = () => {
    refreshMetrics();
    refreshThreads();
    refreshDetail();
  };

  // Metrics strip counter click handler
  const handleMetricClick = (respOrSeg) => {
    if (
      ['ASSISTANT_TO_REPLY', 'CLIENT_TO_REPLY', 'NEEDS_REVIEW', 'NO_REPLY_NEEDED'].includes(
        respOrSeg
      )
    ) {
      setFilter({ responsibility: respOrSeg, segment: null, isImportant: null });
    } else if (respOrSeg === 'WAITING_FOR_RESPONSE') {
      setFilter({ responsibility: null, segment: 'WAITING_FOR_RESPONSE', isImportant: null });
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] bg-[#09090b] text-zinc-100 overflow-hidden font-sans">
      {/* Global Top Evaluator Bar: Role Switcher & Account Sync */}
      <PrototypeRoleSwitcherBar
        onOpenConnectModal={onOpenConnectModal}
        onSyncComplete={handleSyncComplete}
        onSelectThread={(id) => setSelectedThreadId(id)}
        onOpenSimulateModal={() => setIsSimulateModalOpen(true)}
        onOpenAskAI={() => setIsAskAIOpen(true)}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
      />

      {/* Slide-in Sidebar Drawer for Mobile & Tablet (< lg) */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
            onClick={() => setIsSidebarOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full bg-[#0c0c0f] border-r border-white/[0.08] shadow-2xl z-10 flex flex-col safe-top safe-bottom">
            <SegmentSidebar
              currentFilter={filter}
              onSelectFilter={(newFilter) => {
                setFilter(newFilter);
                setIsSidebarOpen(false);
              }}
              metrics={metrics}
              onOpenConnectModal={onOpenConnectModal}
              onClose={() => setIsSidebarOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main 3-Pane Responsive Layout */}
      <div className="flex-1 grid grid-cols-12 overflow-hidden min-h-0">
        {/* PANE 1: Navigation & Segments Sidebar (Desktop lg+ only) */}
        <div className="hidden lg:block lg:col-span-2 h-full overflow-hidden border-r border-white/[0.08]">
          <SegmentSidebar
            currentFilter={filter}
            onSelectFilter={setFilter}
            metrics={metrics}
            onOpenConnectModal={onOpenConnectModal}
          />
        </div>

        {/* PANE 2: Metrics Strip + Filterable Thread Feed */}
        <div
          className={`${
            showDetail ? 'hidden md:flex' : 'flex'
          } col-span-12 md:col-span-5 lg:col-span-4 h-full border-r border-white/[0.08] flex-col bg-[#0c0c0f] overflow-hidden`}
        >
          {/* Top KPI Metrics Strip */}
          <DashboardMetricsStrip
            metrics={metrics}
            activeResponsibility={filter.responsibility}
            onFilterClick={handleMetricClick}
            onSelectThread={(id) => setSelectedThreadId(id)}
          />

          {/* Filter Bar with Search & Toggles */}
          <ThreadFilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            isUnread={isUnread}
            onToggleUnread={setIsUnread}
            isImportant={isImportant}
            onToggleImportant={setIsImportant}
          />

          {/* Scrollable Thread List */}
          <ThreadList
            threads={threads}
            selectedThreadId={selectedThreadId}
            onSelectThread={(id) => setSelectedThreadId(id)}
            loading={threadsLoading}
            filterContext={
              filter.responsibility
                ? filter.responsibility.replace(/_/g, ' ')
                : filter.segment
                ? filter.segment.replace(/_/g, ' ')
                : 'Current View'
            }
          />
        </div>

        {/* PANE 3: Active Thread Inspector & AI Composer */}
        <div
          className={`${
            showDetail ? 'flex' : 'hidden md:flex'
          } col-span-12 md:col-span-7 lg:col-span-6 h-full flex-col bg-[#09090b] overflow-hidden`}
        >
          <ThreadInspector
            thread={activeThread}
            messages={activeMessages}
            loading={detailLoading}
            updating={detailUpdating}
            onClassify={classify}
            onToggleUnread={toggleUnread}
            onToggleImportant={toggleImportant}
            onReanalyze={reanalyze}
            onThreadUpdated={handleSyncComplete}
            onBack={() => setSelectedThreadId(null)}
          />
        </div>
      </div>

      {/* Slide-over Ask AI Copilot Drawer */}
      <AskAIDrawer
        isOpen={isAskAIOpen}
        onClose={() => setIsAskAIOpen(false)}
        onSelectThread={(id) => setSelectedThreadId(id)}
      />

      {/* Live Email Simulator Modal */}
      <SimulateEmailModal
        isOpen={isSimulateModalOpen}
        onClose={() => setIsSimulateModalOpen(false)}
        onSimulated={() => handleSyncComplete()}
      />
    </div>
  );
}

export default AssistantDashboardPage;
