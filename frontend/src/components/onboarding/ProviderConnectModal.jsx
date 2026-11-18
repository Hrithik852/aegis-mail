import React, { useState } from 'react';
import { Mail, CheckCircle2, Loader2, X, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../services/api.client';
import { useAuth } from '../../context/AuthContext';

export function ProviderConnectModal({ isOpen, onClose }) {
  const { refreshAccounts } = useAuth();
  const [provider, setProvider] = useState('GMAIL');
  const [clientName, setClientName] = useState('Alex Rivera (CEO)');
  const [emailAddress, setEmailAddress] = useState('alex.rivera@apexventures.io');
  const [step, setStep] = useState('FORM'); // FORM | SYNCING | DONE
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleConnect = async (e) => {
    e.preventDefault();
    setError(null);
    setStep('SYNCING');

    try {
      await apiRequest('/accounts/connect', {
        method: 'POST',
        body: {
          provider,
          clientName,
          emailAddress,
          useSampleData: true,
        },
      });
      await refreshAccounts();
      setStep('DONE');
    } catch (err) {
      setError(err.message);
      setStep('FORM');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 safe-top safe-bottom"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-modal-title"
    >
      <div className="bg-[#101014] border border-white/[0.12] rounded-2xl max-w-md w-full p-4 sm:p-6 shadow-2xl text-zinc-100 max-h-[92dvh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h2 id="connect-modal-title" className="text-base font-semibold text-zinc-100">
                Connect Client Account
              </h2>
              <p className="text-[11px] text-zinc-400">Prototype inbox setup</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-100 p-1.5 rounded-lg hover:bg-white/[0.06] transition"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 'FORM' && (
          <form onSubmit={handleConnect} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Select Email Provider
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'GMAIL', label: 'Google Workspace', sub: 'Gmail OAuth 2.0' },
                  { id: 'OUTLOOK', label: 'Microsoft 365', sub: 'Outlook Graph API' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setProvider(item.id)}
                    className={`p-3 rounded-xl border text-left transition ${
                      provider === item.id
                        ? 'border-indigo-500/50 bg-indigo-500/10 ring-1 ring-indigo-500/30'
                        : 'border-white/[0.08] bg-zinc-950/60 hover:border-white/[0.14] hover:bg-zinc-900/40'
                    }`}
                  >
                    <div className="font-semibold text-xs text-zinc-100">{item.label}</div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">{item.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Client Full Name & Title
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-white/[0.09] bg-zinc-950/80 text-zinc-100 focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Client Email Address
              </label>
              <input
                type="email"
                required
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-white/[0.09] bg-zinc-950/80 text-zinc-100 focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/40"
              />
            </div>

            <div className="flex items-start gap-2 p-3 rounded-lg bg-zinc-950/80 border border-white/[0.06] text-xs text-zinc-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Simulated OAuth mode enabled for prototype evaluation: seeds realistic executive email threads and runs AI classification instantly.
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg shadow-sm transition"
              >
                Authorize & Sync Inbox
              </button>
            </div>
          </form>
        )}

        {step === 'SYNCING' && (
          <div className="py-8 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mx-auto" />
            <p className="text-sm font-medium text-zinc-100">
              Connecting to {provider} & running AI Responsibility Triage...
            </p>
            <p className="text-xs text-zinc-400">
              Analyzing conversation history to separate Assistant vs. Client replies.
            </p>
          </div>
        )}

        {step === 'DONE' && (
          <div className="py-6 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <div>
              <h3 className="text-base font-semibold text-zinc-100">
                Inbox Connected & Classified!
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                {emailAddress} is now actively synced with AI Reply Responsibility rules.
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-full py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 transition"
            >
              Go to Assistant Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProviderConnectModal;
