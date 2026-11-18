import React from 'react';
import {
  Inbox,
  Sparkles,
  Crown,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  Clock,
  Calendar,
  Star,
  Plus,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function SegmentSidebar({
  currentFilter = {},
  onSelectFilter,
  metrics = {},
  onOpenConnectModal,
  onClose,
}) {
  const { accounts = [] } = useAuth();

  const responsibilityNav = [
    {
      id: 'ALL',
      type: 'all',
      label: 'All Inbox',
      icon: Inbox,
      count: metrics.total || 0,
      badgeColor: 'bg-white/[0.04] text-zinc-400 border border-white/[0.06]',
    },
    {
      id: 'ASSISTANT_TO_REPLY',
      type: 'responsibility',
      label: 'PA to Reply',
      icon: Sparkles,
      count: metrics.assistantToReply || 0,
      badgeColor: 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-semibold',
    },
    {
      id: 'CLIENT_TO_REPLY',
      type: 'responsibility',
      label: 'Client to Reply',
      icon: Crown,
      count: metrics.clientToReply || 0,
      badgeColor: 'bg-amber-500/10 text-amber-300 border border-amber-500/20 font-semibold',
    },
    {
      id: 'NEEDS_REVIEW',
      type: 'responsibility',
      label: 'Needs Review',
      icon: HelpCircle,
      count: metrics.needsReview || 0,
      badgeColor: 'bg-rose-500/10 text-rose-300 border border-rose-500/20 font-semibold',
    },
    {
      id: 'NO_REPLY_NEEDED',
      type: 'responsibility',
      label: 'No Reply Needed',
      icon: CheckCircle2,
      count: metrics.noReplyNeeded || 0,
      badgeColor: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20',
    },
  ];

  const categoryNav = [
    {
      id: 'ACTION_REQUIRED',
      type: 'segment',
      label: 'Action Required',
      icon: AlertCircle,
      count: metrics.actionRequired || 0,
    },
    {
      id: 'WAITING_FOR_RESPONSE',
      type: 'segment',
      label: 'Waiting for Reply',
      icon: Clock,
      count: metrics.waitingForResponse || 0,
    },
    {
      id: 'MEETINGS_APPOINTMENTS',
      type: 'segment',
      label: 'Meetings & Calls',
      icon: Calendar,
      count: metrics.upcomingMeetings?.length || 0,
    },
    {
      id: 'IMPORTANT',
      type: 'important',
      label: 'Flagged / Starred',
      icon: Star,
      count: metrics.important || 0,
    },
  ];

  const isSelected = (item) => {
    if (item.type === 'all') {
      return !currentFilter.responsibility && !currentFilter.segment && !currentFilter.isImportant;
    }
    if (item.type === 'responsibility') {
      return currentFilter.responsibility === item.id;
    }
    if (item.type === 'segment') {
      return currentFilter.segment === item.id;
    }
    if (item.type === 'important') {
      return currentFilter.isImportant === true;
    }
    return false;
  };

  const handleSelect = (item) => {
    if (item.type === 'all') {
      onSelectFilter?.({ responsibility: null, segment: null, isImportant: null });
    } else if (item.type === 'responsibility') {
      onSelectFilter?.({ responsibility: item.id, segment: null, isImportant: null });
    } else if (item.type === 'segment') {
      onSelectFilter?.({ responsibility: null, segment: item.id, isImportant: null });
    } else if (item.type === 'important') {
      onSelectFilter?.({ responsibility: null, segment: null, isImportant: true });
    }
  };

  return (
    <aside
      aria-label="Email triage folders"
      className="w-full h-full bg-[#0c0c0f] border-r border-white/[0.08] flex flex-col justify-between p-3 select-none"
    >
      <div className="space-y-6 overflow-y-auto">
        {/* Workspace Brand / Header */}
        <div className="px-2 py-1 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300 font-bold text-xs shadow-xs">
              PA
            </div>
            <div>
              <div className="text-xs font-semibold text-zinc-100 leading-none">
                Command Center
              </div>
              <div className="text-[10px] text-zinc-400 mt-0.5">Executive Suite</div>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Section 1: AI Responsibility Triage */}
        <div>
          <div className="px-2 text-[10px] font-mono font-medium text-zinc-400 uppercase tracking-wider mb-1.5">
            Reply Responsibility
          </div>
          <nav className="space-y-0.5" aria-label="Responsibility queues">
            {responsibilityNav.map((item) => {
              const active = isSelected(item);
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                    active
                      ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 font-semibold'
                      : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </div>
                  <span
                    className={`px-1.5 py-0.2 rounded-full font-mono text-[10px] ${
                      item.badgeColor || 'bg-white/[0.04] text-zinc-400 border border-white/[0.06]'
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Section 2: Categories & Segments */}
        <div>
          <div className="px-2 text-[10px] font-mono font-medium text-zinc-400 uppercase tracking-wider mb-1.5">
            Categories & Tags
          </div>
          <nav className="space-y-0.5" aria-label="Category segments">
            {categoryNav.map((item) => {
              const active = isSelected(item);
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                    active
                      ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 font-semibold'
                      : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </div>
                  <span className="px-1.5 py-0.2 rounded-full font-mono text-[10px] bg-white/[0.04] text-zinc-400 border border-white/[0.06]">
                    {item.count}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Section 3: Connected Accounts footer */}
      <div className="pt-3 border-t border-white/[0.08]">
        <div className="px-2 flex items-center justify-between mb-2">
          <span className="text-[10px] font-mono font-medium text-zinc-400 uppercase tracking-wider">
            Connected Accounts
          </span>
          <button
            onClick={onOpenConnectModal}
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition"
            title="Connect an additional email account"
            aria-label="Connect account"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-1">
          {accounts.length === 0 ? (
            <div className="px-2 py-1.5 text-[11px] text-zinc-400 italic">
              No accounts linked
            </div>
          ) : (
            accounts.map((acc) => (
              <div
                key={acc._id}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-zinc-950/60 border border-white/[0.06] text-[11px]"
              >
                <div className="flex items-center gap-2 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.4)] shrink-0" />
                  <span className="truncate text-zinc-300 font-medium">
                    {acc.emailAddress}
                  </span>
                </div>
                <span className="text-[9px] font-mono uppercase font-semibold text-zinc-400 shrink-0 ml-1">
                  {acc.provider}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}

export default SegmentSidebar;
