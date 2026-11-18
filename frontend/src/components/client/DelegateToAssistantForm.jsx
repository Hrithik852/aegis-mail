import React, { useState } from 'react';
import { Send, X } from 'lucide-react';

const QUICK_DIRECTIONS = [
  'Decline politely — bandwidth full this quarter.',
  'Accept and lock a 30-min call next week.',
  'Request full data room & financials before we meet.'
];

export function DelegateToAssistantForm({ onSubmit, onCancel, isSubmitting }) {
  const [note, setNote] = useState('');

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmit(note.trim() || 'Handed back to PA for execution.');
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="mt-4 p-4 rounded-xl bg-zinc-950/90 border border-white/[0.09] space-y-3"
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-indigo-400">
          Dispatch Instructions to Assistant
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
          aria-label="Cancel delegation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_DIRECTIONS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setNote(preset)}
            className="text-left text-[11px] px-2.5 py-1.5 rounded-md bg-white/[0.03] border border-white/[0.07] text-zinc-300 hover:border-indigo-500/40 hover:bg-indigo-500/[0.06] transition cursor-pointer"
          >
            {preset}
          </button>
        ))}
      </div>

      <textarea
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Type a quick directive for your PA (e.g., 'Counter at $185M cap' or 'Move dinner to Thursday')..."
        className="w-full rounded-lg border border-white/[0.09] bg-zinc-900/90 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/60 leading-relaxed font-sans"
        autoFocus
      />

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] transition cursor-pointer text-center min-h-[40px] sm:min-h-0"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 sm:py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs transition disabled:opacity-50 cursor-pointer min-h-[40px] sm:min-h-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isSubmitting ? 'Dispatching...' : 'Hand Off to PA'}</span>
        </button>
      </div>
    </form>
  );
}

export default DelegateToAssistantForm;
