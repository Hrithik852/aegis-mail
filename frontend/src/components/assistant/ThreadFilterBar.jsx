import React, { useState, useEffect } from 'react';
import { Search, X, Filter, Star, Mail } from 'lucide-react';

export function ThreadFilterBar({
  searchQuery = '',
  onSearchChange,
  isUnread,
  onToggleUnread,
  isImportant,
  onToggleImportant,
}) {
  const [localSearch, setLocalSearch] = useState(searchQuery);

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      onSearchChange(localSearch);
    }
  };

  return (
    <div className="p-3 bg-[#0c0c0f] border-b border-white/[0.08] space-y-2 shrink-0 select-none">
      {/* Search Input */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={localSearch}
          onChange={(e) => {
            setLocalSearch(e.target.value);
            onSearchChange(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search subjects, senders, AI summaries..."
          className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-white/[0.09] bg-zinc-950/80 text-zinc-100 placeholder-zinc-400 focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/40 transition"
        />
        {localSearch && (
          <button
            onClick={() => {
              setLocalSearch('');
              onSearchChange('');
            }}
            className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-200 transition"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Quick Filter Pills (Horizontally scrollable on mobile) */}
      <div className="flex items-center gap-1.5 text-xs overflow-x-auto no-scrollbar py-0.5">
        <span className="text-[11px] text-zinc-400 font-mono flex items-center gap-1 mr-1 shrink-0">
          <Filter className="w-3 h-3 text-zinc-400" /> Filter:
        </span>

        <button
          onClick={() => {
            if (isUnread === true) {
              onToggleUnread(null);
            } else {
              onToggleUnread(true);
            }
          }}
          className={`px-2 py-0.5 rounded-md text-xs font-medium inline-flex items-center gap-1 transition shrink-0 whitespace-nowrap cursor-pointer ${
            isUnread === true
              ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shadow-xs'
              : 'bg-white/[0.03] hover:bg-white/[0.06] text-zinc-400 hover:text-zinc-200 border border-white/[0.06]'
          }`}
        >
          <Mail className="w-3 h-3" />
          <span>Unread Only</span>
        </button>

        <button
          onClick={() => {
            if (isImportant === true) {
              onToggleImportant(null);
            } else {
              onToggleImportant(true);
            }
          }}
          className={`px-2 py-0.5 rounded-md text-xs font-medium inline-flex items-center gap-1 transition shrink-0 whitespace-nowrap cursor-pointer ${
            isImportant === true
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-xs'
              : 'bg-white/[0.03] hover:bg-white/[0.06] text-zinc-400 hover:text-zinc-200 border border-white/[0.06]'
          }`}
        >
          <Star className="w-3 h-3" />
          <span>Starred</span>
        </button>
      </div>
    </div>
  );
}

export default ThreadFilterBar;
