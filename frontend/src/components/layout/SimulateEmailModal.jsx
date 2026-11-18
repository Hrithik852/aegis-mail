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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-0 sm:p-4">
      <div className="w-full sm:max-w-lg h-[100dvh] sm:h-auto sm:max-h-[90vh] rounded-none sm:rounded-2xl border-0 sm:border border-white/[0.08] bg-[#101014] shadow-2xl relative overflow-hidden flex flex-col safe-top safe-bottom">
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-indigo-500/40 to-transparent" />

        {/* Modal Header (Pinned) */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <MailPlus className="w-5 h-5 text-indigo-400 shrink-0" />
            <h2 className="text-sm sm:text-base font-semibold text-zinc-100 truncate">
              Simulate Incoming Email
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05] transition cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {/* 1-Click Scenario Presets (Stacked in 1 col on mobile) */}
          <div>
            <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500 mb-1.5">
              1-Click Demo Presets
            </span>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-1.5">
              {PRESET_SCENARIOS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="text-left text-xs px-3 py-2 sm:py-1 rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-indigo-500/50 hover:bg-indigo-500/[0.06] transition cursor-pointer min-h-[38px] sm:min-h-0"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {error}
            </div>
          )}

          <form id="simulate-email-form" onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Sender Name
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  required
                  className="w-full rounded-lg border border-white/[0.09] bg-zinc-950/80 px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Sender Email
                </label>
                <input
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  required
                  className="w-full rounded-lg border border-white/[0.09] bg-zinc-950/80 px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Subject Line
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                className="w-full rounded-lg border border-white/[0.09] bg-zinc-950/80 px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Email Body
              </label>
              <textarea
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                className="w-full rounded-lg border border-white/[0.09] bg-zinc-950/80 p-3 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500 leading-relaxed font-sans"
              />
            </div>
          </form>
        </div>

        {/* Modal Footer (Pinned) */}
        <div className="px-4 sm:px-6 py-3 border-t border-white/[0.06] flex items-center justify-end gap-2 shrink-0 bg-[#101014] safe-bottom">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] cursor-pointer min-h-[40px] sm:min-h-0"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="simulate-email-form"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs disabled:opacity-50 cursor-pointer min-h-[40px] sm:min-h-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{submitting ? 'Triaging with Gemini...' : 'Inject & Run AI Triage'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default SimulateEmailModal;
