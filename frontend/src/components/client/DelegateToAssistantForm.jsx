import React, { useState } from 'react';
import { Send, X } from 'lucide-react';

const QUICK_DIRECTIONS = [
  'Decline politely — bandwidth full this quarter.',
  'Accept and schedule a 30-min intro call next week.',
  'Draft a reply requesting the full data room first.'
];

export function DelegateToAssistantForm({ onSubmit, onCancel, isSubmitting }) {
  const [note, setNote] = useState('');

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmit(note.trim() || 'Handed back to PA for follow-up.');
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-violet-500/30 space-y-3"
    >
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
          Instructions for Your Assistant (PA)
        </label>
        <button
          type="button"
          onClick={onCancel}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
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
            className="text-left text-xs px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-violet-400 transition cursor-pointer"
          >
            {preset}
          </button>
        ))}
      </div>

      <textarea
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Tell your PA how to handle this (e.g., 'Push to Friday at 2pm' or 'Ask legal to review section 4')..."
        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
        autoFocus
      />

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white shadow-sm transition disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isSubmitting ? 'Handing Off...' : 'Send to Assistant'}</span>
        </button>
      </div>
    </form>
  );
}

export default DelegateToAssistantForm;
