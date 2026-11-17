import React, { useState } from 'react';
import { RefreshCw, UserCheck, Crown, PlusCircle, LogOut, Sparkles, MailPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api.client';

export function PrototypeRoleSwitcherBar({
  onOpenConnectModal,
  onSyncComplete,
  onOpenSimulateModal,
  onOpenAskAI
}) {
  const { user, accounts, switchRole, logout, refreshAccounts } = useAuth();
  const [syncing, setSyncing] = useState(false);

  if (!user) return null;

  const primaryAccount = accounts[0];

  const handleSimulateSync = async () => {
    if (!primaryAccount) {
      onOpenConnectModal?.();
      return;
    }
    setSyncing(true);
    try {
      await apiRequest(`/accounts/${primaryAccount._id}/sync`, {
        method: 'POST',
        body: { simulateNewIncoming: true },
      });
      await refreshAccounts();
      onSyncComplete?.();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <header
      role="banner"
      className="h-11 px-4 bg-slate-900 text-slate-100 border-b border-slate-800 flex items-center justify-between text-xs sticky top-0 z-40"
    >
      {/* Left: Connected Account & Sync Trigger */}
      <div className="flex items-center gap-3">
        {primaryAccount ? (
          <div className="flex items-center gap-2 bg-slate-800/90 px-2.5 py-1 rounded-full border border-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
            <span className="font-medium text-slate-200">{primaryAccount.emailAddress}</span>
            <span className="text-slate-400 hidden sm:inline">
              ({primaryAccount.provider} • Synced)
            </span>
          </div>
        ) : (
          <button
            onClick={onOpenConnectModal}
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1 rounded-full font-medium transition"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Connect Client Email</span>
          </button>
        )}

        <button
          onClick={onOpenSimulateModal || handleSimulateSync}
          disabled={syncing}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-violet-950/60 hover:bg-violet-900/80 text-violet-200 border border-violet-800 transition disabled:opacity-50 cursor-pointer"
          title="Simulate receiving a new client email and running live AI classification"
        >
          {syncing ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-violet-400" />
          ) : (
            <MailPlus className="w-3.5 h-3.5 text-violet-400" />
          )}
          <span className="hidden md:inline">
            {syncing ? 'Classifying...' : 'Simulate Incoming Email'}
          </span>
        </button>

        {onOpenAskAI && (
          <button
            onClick={onOpenAskAI}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
            title="Ask AI questions across all emails"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Ask AI Copilot</span>
          </button>
        )}
      </div>

      {/* Right: Instant Role View Switcher */}
      <div className="flex items-center gap-3">
        <span className="text-slate-400 hidden sm:inline">Active View:</span>
        <div
          role="group"
          aria-label="Switch between Assistant Dashboard and Minimalist Client View"
          className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700"
        >
          <button
            type="button"
            onClick={() => switchRole('ASSISTANT')}
            aria-pressed={user.role === 'ASSISTANT'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition ${
              user.role === 'ASSISTANT'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Assistant View</span>
          </button>
          <button
            type="button"
            onClick={() => switchRole('CLIENT')}
            aria-pressed={user.role === 'CLIENT'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition ${
              user.role === 'CLIENT'
                ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Client View</span>
          </button>
        </div>

        <button
          onClick={logout}
          className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-slate-800 transition"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}

export default PrototypeRoleSwitcherBar;
