import React, { useState, useEffect } from 'react';
import { Search, X, Filter } from 'lucide-react';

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
    <div className="p-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
      {/* Search Input */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={localSearch}
          onChange={(e) => {
            setLocalSearch(e.target.value);
            onSearchChange(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search subjects, senders, AI summaries..."
          className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        {localSearch && (
          <button
            onClick={() => {
              setLocalSearch('');
              onSearchChange('');
            }}
            className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Quick Filter Pills */}
      <div className="flex items-center gap-1.5 text-xs">
        <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1 mr-1">
          <Filter className="w-3 h-3" /> Filter:
        </span>

        <button
          onClick={() => {
            if (isUnread === true) {
              onToggleUnread(null);
            } else {
              onToggleUnread(true);
            }
          }}
          className={`px-2 py-0.5 rounded-md text-xs font-medium transition ${
            isUnread === true
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
          }`}
        >
          Unread Only
        </button>

        <button
          onClick={() => {
            if (isImportant === true) {
              onToggleImportant(null);
            } else {
              onToggleImportant(true);
            }
          }}
          className={`px-2 py-0.5 rounded-md text-xs font-medium transition ${
            isImportant === true
              ? 'bg-purple-600 text-white shadow-xs'
              : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
          }`}
        >
          Starred
        </button>
      </div>
    </div>
  );
}
