import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  CornerUpRight,
  Lock,
  Mail,
  Terminal,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api.client';

export function OnboardingPage() {
  const navigate = useNavigate();
  const auth = useAuth() || {};

  const [mode, setMode] = useState('register'); // 'register' | 'login'
  const [name, setName] = useState('Elena Rostova (Executive PA)');
  const [email, setEmail] = useState('elena.pa@apexventures.io');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState(null);

  // Safely synchronizes session across any AuthContext implementation
  const finalizeSession = (res) => {
    const payload = res?.data || res;
    const token = payload?.token || res?.token;
    const user = payload?.user || res?.user;

    if (token) {
      localStorage.setItem('pa_token', token);
      localStorage.setItem('token', token);
      localStorage.setItem('aegis_token', token);
    }
    if (user) {
      localStorage.setItem('pa_user', JSON.stringify(user));
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('aegis_user', JSON.stringify(user));
    }

    if (typeof auth.saveSession === 'function' && token && user) {
      auth.saveSession({ token, user, connectedAccounts: payload?.connectedAccounts });
    } else if (typeof auth.setSession === 'function') {
      auth.setSession(token, user);
    } else if (typeof auth.setUser === 'function') {
      auth.setUser(user);
    }

    const targetRole = user?.activeRole || user?.role || 'ASSISTANT';
    const targetPath = targetRole === 'CLIENT' ? '/client' : '/dashboard';
    navigate(targetPath, { replace: true });
  };

  const handleInstantDemo = async () => {
    setDemoLoading(true);
    setError(null);

    try {
      if (typeof auth.launchDemo === 'function') {
        await auth.launchDemo();
        navigate('/dashboard', { replace: true });
        return;
      }

      const randSuffix = Math.floor(1000 + Math.random() * 9000);
      const demoEmail = `elena.demo.${randSuffix}@apexventures.io`;

      let res;
      if (typeof auth.register === 'function') {
        res = await auth.register({
          name: 'Elena Rostova',
          email: demoEmail,
          password: 'DemoPassword123!',
          role: 'ASSISTANT',
          seedSampleInbox: true,
        });
      } else {
        res = await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name: 'Elena Rostova',
            email: demoEmail,
            password: 'DemoPassword123!',
            role: 'ASSISTANT',
            seedSampleInbox: true,
          }),
        });
      }

      finalizeSession(res);
    } catch (err) {
      setError(err.message || 'Failed to provision instant demo workspace.');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      let res;
      if (mode === 'register') {
        const payload = {
          name,
          email,
          password,
          role: 'ASSISTANT',
          seedSampleInbox: true,
        };
        if (typeof auth.register === 'function') {
          res = await auth.register(payload);
        } else {
          res = await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
        }
      } else {
        const payload = { email, password };
        if (typeof auth.login === 'function') {
          res = await auth.login(payload);
        } else {
          res = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
        }
      }

      finalizeSession(res);
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#09090b] text-zinc-100 flex flex-col justify-between relative overflow-x-hidden selection:bg-indigo-500/30">
      {/* Subtle Ambient Radial Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-48 left-1/4 w-[320px] sm:w-[650px] h-[240px] sm:h-[420px] bg-indigo-500/[0.07] blur-[100px] sm:blur-[140px] rounded-full" />
        <div className="absolute bottom-0 right-1/4 w-[260px] sm:w-[520px] h-[180px] sm:h-[360px] bg-emerald-500/[0.04] blur-[100px] sm:blur-[140px] rounded-full" />
      </div>

      {/* Minimalist Top Header */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-2 flex items-center justify-between safe-top">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#121217] border border-white/[0.1] flex items-center justify-center shadow-inner">
            <Terminal className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <span className="font-semibold tracking-[-0.02em] text-sm text-zinc-100">
            Aegis.mail
          </span>
          <span className="font-mono text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.07] text-zinc-400">
            v2.5
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-500 font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          <span>Gemini 2.5 Flash Triage Engine</span>
        </div>
      </header>

      {/* Main Content Split */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Column: Editorial Value Prop & Live Dossier Cards (7 Cols) */}
        <div className="lg:col-span-7 space-y-6 sm:space-y-8">
          <div className="space-y-3 sm:space-y-4">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.03] border border-white/[0.08] text-zinc-300 text-xs">
              <Sparkles className="w-3 h-3 text-indigo-400 shrink-0" />
              <span>AI-Powered Executive Email Delegation</span>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.035em] text-zinc-100 leading-[1.15] sm:leading-[1.08] break-words">
              Never wonder who needs to reply to an email again.
            </h1>

            <p className="text-xs sm:text-[15px] text-zinc-400 leading-relaxed max-w-xl">
              Built for Personal Assistants and their Executives. Aegis automatically classifies incoming threads by reply responsibility, extracts calendar invites, and shields the client from inbox noise.
            </p>
          </div>

          {/* Live Dossier Telemetry Preview - visible on lg+; hidden below lg so form stays immediately accessible without deep scrolling */}
          <div className="hidden lg:block space-y-3 max-w-xl">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-500 px-1">
              <span>Automatic AI Responsibility Triage</span>
              <span>Structured JSON Schema</span>
            </div>

            {/* Preview Card 1: Executive Decision */}
            <div className="surface-card rounded-xl p-4 relative overflow-hidden">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-[10px] font-semibold text-zinc-300">
                    S
                  </div>
                  <span className="text-xs font-medium text-zinc-200">
                    Sarah Chen (Sequoia)
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">• Nov 18</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-zinc-500 px-1.5 py-0.5 rounded bg-white/[0.03]">
                    AI 96%
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-400/[0.08] border border-amber-400/20 text-amber-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
                    Executive Decision
                  </span>
                </div>
              </div>

              <div className="text-[13px] font-semibold text-zinc-100 mb-2">
                Series B Term Sheet — Board Seat Clause
              </div>

              <div className="callout-inline px-3 py-1.5 flex items-center gap-2 text-xs text-amber-200/90">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                <span>
                  Requires CEO governance sign-off; surfaced in Minimalist Client Portal.
                </span>
              </div>
            </div>

            {/* Preview Card 2: PA Action */}
            <div className="surface-card rounded-xl p-4 opacity-90">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-[10px] font-semibold text-zinc-300">
                    M
                  </div>
                  <span className="text-xs font-medium text-zinc-300">
                    Marcus Vance
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">• Nov 18</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-zinc-500 px-1.5 py-0.5 rounded bg-white/[0.03]">
                    AI 94%
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-400/[0.08] border border-indigo-400/20 text-indigo-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                    PA Action
                  </span>
                </div>
              </div>

              <div className="text-[13px] font-medium text-zinc-200 mb-1">
                Rescheduling Q4 Advisory Sync
              </div>

              <p className="text-xs text-zinc-500">
                Routine calendar scheduling extracted; assigned to Personal Assistant with 1-click AI draft.
              </p>
            </div>
          </div>

          {/* Architectural Footnotes */}
          <div className="hidden sm:flex flex-wrap items-center gap-4 sm:gap-6 pt-1 text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              Human-Approved AI Replies
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CornerUpRight className="w-3.5 h-3.5 text-emerald-400" />
              Bi-Directional PA ↔ Executive Handoff
            </span>
          </div>
        </div>

        {/* Right Column: Unified Obsidian Auth & Instant Demo Surface (5 Cols) */}
        <div className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-none">
          <div className="rounded-2xl bg-[#111115]/95 border border-white/[0.08] shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_0_rgba(255,255,255,0.06)] overflow-hidden">
            {/* Top Sandbox Launcher */}
            <div className="p-4 sm:p-6 bg-gradient-to-b from-indigo-500/[0.08] to-transparent border-b border-white/[0.06]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-indigo-400 font-medium">
                  Evaluating the Prototype?
                </span>
                <span className="font-mono text-[10px] text-zinc-500">
                  1-Click Sandbox
                </span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed mb-3 sm:mb-4">
                Launch a pre-configured Assistant + Client workspace with connected Gmail and realistic executive email threads.
              </p>

              <button
                type="button"
                onClick={handleInstantDemo}
                disabled={demoLoading || loading}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl text-xs font-semibold bg-zinc-100 hover:bg-white text-zinc-950 shadow-sm flex items-center justify-between transition disabled:opacity-50 cursor-pointer group"
              >
                <span className="inline-flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5 text-indigo-600 fill-indigo-600 shrink-0" />
                  <span>
                    {demoLoading
                      ? 'Provisioning Demo Workspace...'
                      : 'Launch Instant Demo Workspace'}
                  </span>
                </span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-zinc-900/10 text-zinc-700 group-hover:translate-x-0.5 transition-transform hidden sm:inline">
                  Enter ↵
                </span>
              </button>
            </div>

            {/* Bottom Credentials Section */}
            <div className="p-4 sm:p-6">
              <div className="grid grid-cols-2 p-1 rounded-lg bg-[#09090b] border border-white/[0.06] mb-5 w-full">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`min-h-[40px] py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
                    mode === 'register'
                      ? 'bg-zinc-800/90 text-zinc-100 border border-white/[0.08]'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`min-h-[40px] py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
                    mode === 'login'
                      ? 'bg-zinc-800/90 text-zinc-100 border border-white/[0.08]'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Sign In
                </button>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs break-words">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-400 mb-1.5">
                      Your Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        name="name"
                        autoComplete="name"
                        inputMode="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Elena Rostova (Executive PA)"
                        className="w-full min-h-[44px] pl-9 pr-3 py-2.5 rounded-lg bg-[#09090b] border border-white/[0.08] text-base sm:text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/60 transition"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-400 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      name="email"
                      autoComplete="email"
                      inputMode="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="elena.pa@apexventures.io"
                      className="w-full min-h-[44px] pl-9 pr-3 py-2.5 rounded-lg bg-[#09090b] border border-white/[0.08] text-base sm:text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/60 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-400 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      name="password"
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[44px] pl-9 pr-3 py-2.5 rounded-lg bg-[#09090b] border border-white/[0.08] text-base sm:text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/60 transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || demoLoading}
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-white/[0.07] hover:bg-white/[0.12] text-zinc-100 border border-white/[0.1] flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer mt-2"
                >
                  <span>
                    {loading
                      ? 'Authenticating...'
                      : mode === 'register'
                      ? 'Create Assistant Workspace'
                      : 'Sign In to Workspace'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      {/* Subtle Architectural Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 border-t border-white/[0.05] flex flex-wrap items-center justify-between text-[11px] text-zinc-600 font-mono safe-bottom">
        <span>AEGIS EXECUTIVE SYSTEMS</span>
        <span>INSTANT ROLE SWITCHING • PA ↔ CLIENT</span>
      </footer>
    </div>
  );
}

export default OnboardingPage;
