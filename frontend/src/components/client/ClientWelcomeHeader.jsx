import React from 'react';
import { RefreshCw } from 'lucide-react';

export function ClientWelcomeHeader({
  userName = 'Executive',
  needInputCount = 0,
  handledByPACount = 0,
  onRefresh,
  isRefreshing = false
}) {
  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <header className="mb-6 sm:mb-10">
      <div className="flex items-center justify-between mb-3 gap-2">
        <div className="inline-flex items-center gap-2 min-w-0">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500" />
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400 truncate">
            Executive Briefing • {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
        </div>

        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="group inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1 rounded-md text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] border border-transparent hover:border-white/[0.07] transition cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-300 transition ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Sync</span>
          <kbd className="kbd-key ml-0.5">R</kbd>
        </button>
      </div>

      <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-zinc-100">
        {greeting()}, {userName.split(' ')[0]}.
      </h1>
      <p className="mt-1.5 text-xs sm:text-sm text-zinc-400 max-w-xl leading-relaxed">
        Routine correspondence and scheduling are being handled by your Assistant. Only high-stakes decisions requiring your sign-off are surfaced below.
      </p>

      <div className="mt-5 surface-glass rounded-xl p-1.5 flex flex-col sm:inline-flex sm:flex-row items-stretch sm:items-center gap-1 w-full sm:w-auto">
        <div className="flex items-center gap-2.5 px-3 py-2 sm:py-1.5 rounded-lg bg-white/[0.04]">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)] shrink-0" />
          <span className="font-mono text-xs font-semibold text-zinc-100">{needInputCount}</span>
          <span className="text-xs text-zinc-400">awaiting your decision</span>
        </div>

        <div className="h-4 w-[1px] bg-white/[0.07] hidden sm:block" />

        <div className="flex items-center gap-2.5 px-3 py-2 sm:py-1.5 rounded-lg">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span className="font-mono text-xs font-semibold text-zinc-300">{handledByPACount}</span>
          <span className="text-xs text-zinc-500">intercepted & resolved by PA</span>
        </div>
      </div>
    </header>
  );
}

export default ClientWelcomeHeader;
