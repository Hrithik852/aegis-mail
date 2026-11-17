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
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600">
              <Mail className="w-5 h-5" />
            </div>
            <h2 id="connect-modal-title" className="text-lg font-semibold text-slate-900 dark:text-white">
              Connect Client Email Account
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'FORM' && (
          <form onSubmit={handleConnect} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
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
                        ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 ring-2 ring-indigo-600/20'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">{item.label}</div>
                    <div className="text-xs text-slate-500">{item.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Client Full Name & Title
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Client Email Address
              </label>
              <input
                type="email"
                required
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-start gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Simulated OAuth mode enabled for prototype evaluation: connects immediately and seeds realistic executive email threads.
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg dark:text-slate-300 dark:hover:bg-slate-800"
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
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              Connecting to {provider} & running AI Responsibility Triage...
            </p>
            <p className="text-xs text-slate-500">
              Analyzing conversation history to separate Assistant vs. Client replies.
            </p>
          </div>
        )}

        {step === 'DONE' && (
          <div className="py-6 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Inbox Connected & Classified!
              </h3>
              <p className="text-xs text-slate-500 mt-1">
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
