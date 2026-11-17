import React, { useState } from 'react';
import { X, Sparkles, MailPlus } from 'lucide-react';
import { apiRequest } from '../../services/api.client';

const PRESET_SCENARIOS = [
  {
    label: 'Board Term Sheet (Client to Reply)',
    senderName: 'Roelof Botha (Sequoia)',
    senderEmail: 'rbotha@sequoiacap.com',
    subject: 'URGENT: Final Series B Valuation Cap Sign-off Needed by 5 PM',
    body: 'Elena — We need your personal sign-off on Clause 4.2 regarding the $180M post-money valuation cap and board seat allocation before legal circulates the execution copy today at 5 PM PST.'
  },
  {
    label: 'Podcast Scheduling (PA to Reply)',
    senderName: 'Lex Fridman Producer',
    senderEmail: 'booking@lexfridman.com',
    subject: 'Scheduling 45-min pre-interview logistics call next Thursday',
    body: 'Hi team, could Elena’s assistant send over 3 time slots next Thursday or Friday afternoon for a quick 20-minute audio check and calendar lock?'
  },
  {
    label: 'AWS Invoice Receipt (No Reply Needed)',
    senderName: 'Amazon Web Services Billing',
    senderEmail: 'no-reply@amazonaws.com',
    subject: 'Your November AWS Cloud Infrastructure Invoice (#INV-99412) is paid',
    body: 'This is an automated receipt confirming your auto-pay charge of $4,218.40 USD succeeded. No action is required.'
  }
];

export function SimulateEmailModal({ isOpen, onClose, onSimulated }) {
  const [senderName, setSenderName] = useState(PRESET_SCENARIOS[0].senderName);
  const [senderEmail, setSenderEmail] = useState(PRESET_SCENARIOS[0].senderEmail);
  const [subject, setSubject] = useState(PRESET_SCENARIOS[0].subject);
  const [body, setBody] = useState(PRESET_SCENARIOS[0].body);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const applyPreset = (preset) => {
    setSenderName(preset.senderName);
    setSenderEmail(preset.senderEmail);
    setSubject(preset.subject);
    setBody(preset.body);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest('/ai/simulate-email', {
        method: 'POST',
        body: JSON.stringify({ senderName, senderEmail, subject, body })
      });
      if (onSimulated) onSimulated(res?.data || res);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to simulate email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <MailPlus className="w-5 h-5 text-violet-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Simulate Incoming Email (Live AI Triage)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1-Click Scenario Presets */}
        <div className="mb-4">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            1-Click Demo Presets
          </span>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_SCENARIOS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="text-xs px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-violet-500 transition cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-3 p-2.5 rounded-lg bg-rose-500/10 text-rose-600 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Sender Name
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Sender Email
              </label>
              <input
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Subject Line
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Email Body
            </label>
            <textarea
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{submitting ? 'Triaging with Gemini...' : 'Inject & Run AI Triage'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SimulateEmailModal;
