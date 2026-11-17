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
  Mail,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function SegmentSidebar({
  currentFilter,
  onSelectFilter,
  metrics = {},
  onOpenConnectModal,
}) {
  const { accounts } = useAuth();

  const responsibilityNav = [
    {
      id: 'ALL',
      type: 'all',
      label: 'All Inbox',
      icon: Inbox,
      count: metrics.total || 0,
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    },
    {
      id: 'ASSISTANT_TO_REPLY',
      type: 'responsibility',
      label: 'PA to Reply',
      icon: Sparkles,
      count: metrics.assistantToReply || 0,
      badgeColor: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-semibold',
    },
    {
      id: 'CLIENT_TO_REPLY',
      type: 'responsibility',
      label: 'Client to Reply',
      icon: Crown,
      count: metrics.clientToReply || 0,
      badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-semibold',
    },
    {
      id: 'NEEDS_REVIEW',
      type: 'responsibility',
      label: 'Needs Review',
      icon: HelpCircle,
      count: metrics.needsReview || 0,
      badgeColor: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 font-semibold',
    },
    {
      id: 'NO_REPLY_NEEDED',
      type: 'responsibility',
      label: 'No Reply Needed',
      icon: CheckCircle2,
      count: metrics.noReplyNeeded || 0,
      badgeColor: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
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
      onSelectFilter({ responsibility: null, segment: null, isImportant: null });
    } else if (item.type === 'responsibility') {
      onSelectFilter({ responsibility: item.id, segment: null, isImportant: null });
    } else if (item.type === 'segment') {
      onSelectFilter({ responsibility: null, segment: item.id, isImportant: null });
    } else if (item.type === 'important') {
      onSelectFilter({ responsibility: null, segment: null, isImportant: true });
    }
  };

  return (
    <aside
      aria-label="Email triage folders"
      className="w-full h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between p-3 select-none"
    >
      <div className="space-y-6 overflow-y-auto">
        {/* Workspace Brand / Header */}
        <div className="px-2 py-1 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-xs">
              PA
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white leading-none">
                Command Center
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Apex Executive Office</div>
            </div>
          </div>
        </div>

        {/* Section 1: AI Responsibility Triage */}
        <div>
          <div className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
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
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </div>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      item.badgeColor || 'bg-slate-100 text-slate-600 dark:bg-slate-800'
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
          <div className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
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
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </div>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500">
                    {item.count}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Section 3: Connected Accounts footer */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
        <div className="px-2 flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Connected Accounts
          </span>
          <button
            onClick={onOpenConnectModal}
            className="p-1 rounded text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition"
            title="Connect an additional email account"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-1">
          {accounts.map((acc) => (
            <div
              key={acc._id}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 text-[11px]"
            >
              <div className="flex items-center gap-2 truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="truncate text-slate-700 dark:text-slate-300 font-medium">
                  {acc.emailAddress}
                </span>
              </div>
              <span className="text-[9px] uppercase font-bold text-slate-400 shrink-0 ml-1">
                {acc.provider}
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
