import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Sparkles,
  MailPlus,
  RefreshCw,
  LogOut,
  ShieldCheck,
  Briefcase,
  Terminal,
  PlusCircle,
  Menu
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api.client';
import SimulateEmailModal from './SimulateEmailModal';
import AskAIDrawer from '../assistant/AskAIDrawer';

export function PrototypeRoleSwitcherBar({
  onSyncComplete,
  onSelectThread,
  onOpenConnectModal,
  onOpenSimulateModal,
  onOpenAskAI,
  onToggleSidebar
}) {
  const { user, accounts, switchRole, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isSyncing, setIsSyncing] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [showSimulateModal, setShowSimulateModal] = useState(false);
  const [showAskDrawer, setShowAskDrawer] = useState(false);

  const activeRole =
    user?.activeRole ||
    user?.role ||
    (location.pathname.startsWith('/client') ? 'CLIENT' : 'ASSISTANT');

  const primaryAccount = accounts?.[0];

  const handleRoleToggle = async (targetRole) => {
    if (targetRole === activeRole || isSwitching) return;
    setIsSwitching(true);
    try {
      if (typeof switchRole === 'function') {
        await switchRole(targetRole);
      }
      navigate(targetRole === 'CLIENT' ? '/client' : '/dashboard');
    } catch (err) {
      console.error('Role switch failed:', err);
    } finally {
      setIsSwitching(false);
    }
  };

  const handleManualSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      if (primaryAccount?._id) {
        await apiRequest(`/accounts/${primaryAccount._id}/sync`, {
          method: 'POST'
        });
      }
      if (onSyncComplete) onSyncComplete();
    } catch (err) {
      if (onSyncComplete) onSyncComplete();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleOpenSimulate = () => {
    if (onOpenSimulateModal) {
      onOpenSimulateModal();
    } else {
      setShowSimulateModal(true);
    }
  };

  const handleOpenAsk = () => {
    if (onOpenAskAI) {
      onOpenAskAI();
    } else {
      setShowAskDrawer(true);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-13 surface-glass border-t-0 border-x-0 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3 safe-top">
        {/* Left: Mobile Sidebar Hamburger + Brand Identity + Connected Account Pill */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] border border-white/[0.06] transition cursor-pointer"
              aria-label="Open sidebar"
              title="Open Navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}

          <div className="flex items-center gap-2 shrink-0">
            <div className="w-6 h-6 rounded-md bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Terminal className="w-3.5 h-3.5" />
            </div>
            <span className="font-semibold text-xs sm:text-sm tracking-[-0.02em] text-zinc-100">
              Aegis<span className="text-zinc-500 font-normal">.mail</span>
            </span>
          </div>

          <div className="h-3.5 w-[1px] bg-white/[0.08] hidden sm:block" />

          {primaryAccount ? (
            <div className="hidden md:inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-white/[0.03] border border-white/[0.07] text-[11px] text-zinc-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="font-mono truncate max-w-[160px]">
                {primaryAccount.emailAddress || primaryAccount.email}
              </span>
            </div>
          ) : (
            <button
              onClick={onOpenConnectModal}
              className="hidden md:inline-flex items-center gap-1.5 font-mono text-[11px] text-indigo-400 hover:text-indigo-300 cursor-pointer"
            >
              <PlusCircle className="w-3 h-3" />
              <span>Connect Account</span>
            </button>
          )}
        </div>

        {/* Center: Tactile Role Switcher (Compact on mobile) */}
        <div className="flex items-center p-0.5 rounded-lg bg-zinc-950/90 border border-white/[0.08] shrink-0">
          <button
            type="button"
            onClick={() => handleRoleToggle('ASSISTANT')}
            disabled={isSwitching}
            title="Assistant View"
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
              activeRole === 'ASSISTANT'
                ? 'bg-zinc-800 text-zinc-100 shadow-xs border border-white/10'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="hidden sm:inline">Assistant View</span>
          </button>

          <button
            type="button"
            onClick={() => handleRoleToggle('CLIENT')}
            disabled={isSwitching}
            title="Executive View"
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
              activeRole === 'CLIENT'
                ? 'bg-zinc-800 text-zinc-100 shadow-xs border border-white/10'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="hidden sm:inline">Executive View</span>
          </button>
        </div>

        {/* Right: Command Actions (Ask AI, Simulate Email, Sync, Logout) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleOpenAsk}
            title="Ask AI Copilot"
            className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/25 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ask AI</span>
            <kbd className="kbd-key hidden md:inline-flex">⌘K</kbd>
          </button>

          <button
            type="button"
            onClick={handleOpenSimulate}
            title="Simulate Incoming Email"
            className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 border border-white/[0.08] transition cursor-pointer"
          >
            <MailPlus className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">Simulate Email</span>
          </button>

          <button
            type="button"
            onClick={handleManualSync}
            disabled={isSyncing}
            title="Sync Inbox"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05] border border-transparent hover:border-white/[0.07] transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-indigo-400' : ''}`} />
          </button>

          {logout && (
            <button
              type="button"
              onClick={logout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {!onOpenSimulateModal && (
        <SimulateEmailModal
          isOpen={showSimulateModal}
          onClose={() => setShowSimulateModal(false)}
          onSimulated={() => {
            if (onSyncComplete) onSyncComplete();
          }}
        />
      )}

      {!onOpenAskAI && (
        <AskAIDrawer
          isOpen={showAskDrawer}
          onClose={() => setShowAskDrawer(false)}
          onSelectThread={onSelectThread}
        />
      )}
    </>
  );
}

export default PrototypeRoleSwitcherBar;
