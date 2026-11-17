import React, { useState } from 'react';
import { Sparkles, Rocket, MailCheck, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ResponsibilityBadge } from '../components/ui/ResponsibilityBadge';

export function OnboardingPage() {
  const { register, login, loading } = useAuth();
  const [mode, setMode] = useState('REGISTER'); // REGISTER | LOGIN
  const [name, setName] = useState('Elena Rostova (Executive PA)');
  const [email, setEmail] = useState('elena.pa@apexventures.io');
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      if (mode === 'REGISTER') {
        await register({ name, email, password, role: 'ASSISTANT', seedSampleInbox: true });
      } else {
        await login({ email, password });
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleInstantDemo = async () => {
    setError(null);
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    try {
      await register({
        name: 'Elena Rostova (Senior PA)',
        email: `elena.demo.${randomSuffix}@apexventures.io`,
        password: 'demoPassword123',
        role: 'ASSISTANT',
        seedSampleInbox: true,
      });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 grid grid-cols-1 lg:grid-cols-12">
      {/* Left Column: Product Vision & AI Triage Preview */}
      <div className="lg:col-span-5 bg-slate-900 text-white p-8 lg:p-12 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI-Powered Executive Email Delegation</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white leading-tight">
            Never wonder who needs to reply to an email again.
          </h1>
          <p className="text-slate-400 text-sm mt-4 leading-relaxed">
            Built for Personal Assistants and their Clients. AI automatically classifies incoming threads by reply responsibility and shields your client from inbox noise.
          </p>
        </div>

        {/* Live Visual Preview Card */}
        <div className="my-8 bg-slate-800/90 border border-slate-700 rounded-xl p-4 space-y-3 shadow-lg">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Automatic AI Responsibility Triage
          </div>
          <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-700/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Sarah Chen (Sequoia)</span>
              <ResponsibilityBadge responsibility="CLIENT_TO_REPLY" />
            </div>
            <p className="text-xs text-slate-300 font-medium">Series B Term Sheet — Board Seat Clause</p>
            <p className="text-xs text-slate-400">
              ✨ AI: Requires CEO governance sign-off; surfaced in Minimalist Client Portal.
            </p>
          </div>

          <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-700/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Marcus Vance</span>
              <ResponsibilityBadge responsibility="ASSISTANT_TO_REPLY" />
            </div>
            <p className="text-xs text-slate-300 font-medium">Rescheduling Q4 Advisory Sync</p>
            <p className="text-xs text-slate-400">
              ✨ AI: Routine calendar scheduling; assigned to Personal Assistant.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <MailCheck className="w-4 h-4 text-emerald-400" /> Gmail & Outlook Sync
          </span>
          <span className="flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-indigo-400" /> Human-Approved AI Replies
          </span>
        </div>
      </div>

      {/* Right Column: Onboarding Auth + 1-Click Demo Workspace */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12">
        <div className="max-w-md w-full space-y-6">
          {/* Instant Demo CTA */}
          <div className="bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-indigo-950 dark:text-indigo-200">
                  Evaluating the Prototype?
                </h2>
                <p className="text-xs text-indigo-700 dark:text-indigo-300 mt-1">
                  Launch a pre-configured Assistant + Client workspace with connected Gmail and realistic executive email threads in one click.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleInstantDemo}
              disabled={loading}
              className="mt-4 w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-50"
            >
              <Rocket className="w-4 h-4" />
              <span>{loading ? 'Provisioning Demo Workspace...' : 'Launch Instant Demo Workspace'}</span>
            </button>
          </div>

          <div className="relative flex py-1 items-center">
            <div className="grow border-t border-slate-200 dark:border-slate-800" />
            <span className="shrink mx-4 text-xs text-slate-400 uppercase">Or Sign In / Sign Up</span>
            <div className="grow border-t border-slate-200 dark:border-slate-800" />
          </div>

          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4"
          >
            <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-medium">
              <button
                type="button"
                onClick={() => setMode('REGISTER')}
                className={`flex-1 py-1.5 rounded-md transition ${
                  mode === 'REGISTER'
                    ? 'bg-white dark:bg-slate-900 shadow-sm text-slate-900 dark:text-white'
                    : 'text-slate-500'
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => setMode('LOGIN')}
                className={`flex-1 py-1.5 rounded-md transition ${
                  mode === 'LOGIN'
                    ? 'bg-white dark:bg-slate-900 shadow-sm text-slate-900 dark:text-white'
                    : 'text-slate-500'
                }`}
              >
                Sign In
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {error}
              </div>
            )}

            {mode === 'REGISTER' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 dark:text-slate-900 text-white font-semibold text-xs transition disabled:opacity-50"
            >
              {loading
                ? 'Loading...'
                : mode === 'REGISTER'
                ? 'Create Assistant Workspace'
                : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
