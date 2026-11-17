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
  const [isAskAIOpen, setIsAskAIOpen] = useState(false);
  const [isSimulateModalOpen, setIsSimulateModalOpen] = useState(false);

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

  // Automatically select the first thread when threads load and none is selected
  useEffect(() => {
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
    <div className="flex flex-col h-screen bg-[#09090b] text-zinc-100 overflow-hidden font-sans">
      {/* Global Top Evaluator Bar: Role Switcher & Account Sync */}
      <PrototypeRoleSwitcherBar
        onOpenConnectModal={onOpenConnectModal}
        onSyncComplete={handleSyncComplete}
        onSelectThread={(id) => setSelectedThreadId(id)}
        onOpenSimulateModal={() => setIsSimulateModalOpen(true)}
        onOpenAskAI={() => setIsAskAIOpen(true)}
      />

      {/* Main 3-Pane Responsive Layout */}
      <div className="flex-1 grid grid-cols-12 overflow-hidden">
        {/* PANE 1: Navigation & Segments Sidebar (col-span-2) */}
        <div className="col-span-12 md:col-span-3 lg:col-span-2 h-full overflow-hidden border-r border-white/[0.08]">
          <SegmentSidebar
            currentFilter={filter}
            onSelectFilter={setFilter}
            metrics={metrics}
            onOpenConnectModal={onOpenConnectModal}
          />
        </div>

        {/* PANE 2: Metrics Strip + Filterable Thread Feed (col-span-4) */}
        <div className="col-span-12 md:col-span-4 lg:col-span-4 h-full border-r border-white/[0.08] flex flex-col bg-[#0c0c0f] overflow-hidden">
          {/* Top KPI Metrics Strip */}
          <DashboardMetricsStrip
            metrics={metrics}
            activeResponsibility={filter.responsibility}
            onFilterClick={handleMetricClick}
            onSelectThread={setSelectedThreadId}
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
            onSelectThread={setSelectedThreadId}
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

        {/* PANE 3: Active Thread Inspector & AI Composer (col-span-6) */}
        <div className="hidden md:flex md:col-span-5 lg:col-span-6 h-full flex-col bg-[#09090b] overflow-hidden">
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
