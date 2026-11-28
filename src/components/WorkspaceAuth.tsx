'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  ArrowRight,
  Check,
  Copy,
  KeyRound,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface WorkspaceAuthProps {
  onAuthenticated: () => void;
}

export const PENDING_KEY_STORAGE = 'syncra_pending_key_ack';
export const SAVED_KEY_STORAGE = 'syncra_saved_workspace_key';

function generateWorkspaceKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randomBlock = () => {
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => chars[b % chars.length]).join('');
  };
  return `SYNC-${randomBlock()}-${randomBlock()}-${randomBlock()}`;
}

function keyToInternalCredentials(rawKey: string) {
  const clean = rawKey.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return {
    email: `${clean.toLowerCase()}@workspace.syncra.app`,
    password: `Syncra_ZeroPII_${clean}_Key!`,
  };
}

export default function WorkspaceAuth({ onAuthenticated }: WorkspaceAuthProps) {
  const [mode, setMode] = useState<'create' | 'login'>('create');
  const [nickname, setNickname] = useState('');
  const [existingKey, setExistingKey] = useState('');
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const pending = sessionStorage.getItem(PENDING_KEY_STORAGE);
      if (pending) {
        setGeneratedKey(pending);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const newKey = generateWorkspaceKey();
      const { email, password } = keyToInternalCredentials(newKey);

      try {
        sessionStorage.setItem(PENDING_KEY_STORAGE, newKey);
        localStorage.setItem(SAVED_KEY_STORAGE, newKey);
      } catch {
        // Ignore storage errors
      }

      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: nickname.trim() || 'Student',
          },
        },
      });

      if (signUpError) {
        try {
          sessionStorage.removeItem(PENDING_KEY_STORAGE);
        } catch {
          // Ignore storage errors
        }
        throw signUpError;
      }

      setGeneratedKey(newKey);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to create workspace'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEnterWorkspace = () => {
    try {
      sessionStorage.removeItem(PENDING_KEY_STORAGE);
    } catch {
      // Ignore storage errors
    }
    onAuthenticated();
  };

  const handleLoginWithKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = existingKey.trim().toUpperCase();
    if (!trimmed) return;

    setLoading(true);
    setError(null);

    try {
      const { email, password } = keyToInternalCredentials(trimmed);
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        throw new Error('Invalid Workspace Key. Please check and try again.');
      }

      try {
        sessionStorage.removeItem(PENDING_KEY_STORAGE);
        localStorage.setItem(SAVED_KEY_STORAGE, trimmed);
      } catch {
        // Ignore storage errors
      }

      onAuthenticated();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyKey = async () => {
    if (!generatedKey) return;
    await navigator.clipboard.writeText(generatedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#090712] px-4 text-slate-100">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="animate-float-slow absolute top-16 left-[20%] h-80 w-80 rounded-full bg-purple-600/20 blur-3xl" />
        <div className="animate-float-reverse absolute bottom-16 right-[20%] h-80 w-80 rounded-full bg-pink-500/15 blur-3xl" />
      </div>

      <div className="animate-pop-in w-full max-w-md rounded-3xl border border-purple-400/25 bg-[#120E22]/95 p-7 shadow-2xl shadow-purple-950/50">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 via-purple-500 to-sky-400 text-xl font-bold text-white shadow-lg shadow-purple-500/30">
            S
          </div>
          <h1 className="mt-4 text-2xl font-bold text-white">
            Welcome to Syncra
          </h1>
          <p className="mt-1 text-xs text-purple-200/70">
            Private academic workspace — no email or password required.
          </p>
        </div>

        <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>Zero-PII Auth: We never ask for or store your email.</span>
        </div>

        {generatedKey ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-pink-400/35 bg-[#18122E] p-4 text-center">
              <p className="text-xs font-medium text-purple-200/80">
                Save your Private Workspace Key to log in on other devices:
              </p>
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-purple-400/30 bg-[#0D0A1A] px-3.5 py-2.5">
                <code className="font-mono text-sm font-bold tracking-wider text-sky-300">
                  {generatedKey}
                </code>
                <button
                  type="button"
                  onClick={handleCopyKey}
                  className="flex items-center gap-1 rounded-lg bg-purple-500/25 px-2.5 py-1 text-xs font-semibold text-white hover:bg-purple-500/40"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleEnterWorkspace}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-sky-500 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-purple-500/25 hover:brightness-110"
            >
              Enter My Workspace
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div className="grid grid-cols-2 rounded-xl border border-purple-500/20 bg-[#0D0A1A] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setMode('create');
                  setError(null);
                }}
                className={`rounded-lg py-2 transition-all ${
                  mode === 'create'
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow'
                    : 'text-purple-200/65 hover:text-white'
                }`}
              >
                New Workspace
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded-lg py-2 transition-all ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow'
                    : 'text-purple-200/65 hover:text-white'
                }`}
              >
                I Have a Key
              </button>
            </div>

            {error && (
              <p className="rounded-xl border border-pink-500/35 bg-pink-500/10 px-3 py-2 text-xs text-pink-300">
                {error}
              </p>
            )}

            {mode === 'create' ? (
              <form onSubmit={handleCreateWorkspace} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-purple-200/80">
                    Display Nickname (Optional)
                  </label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="e.g. Farras"
                    className="mt-1.5 w-full rounded-xl border border-purple-500/25 bg-[#0D0A1A] px-3.5 py-2.5 text-xs text-white placeholder-purple-300/40 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-sky-500 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-purple-500/25 hover:brightness-110 disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  {loading
                    ? 'Generating Private Key...'
                    : 'Generate Private Workspace'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginWithKey} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-purple-200/80">
                    Enter Workspace Key
                  </label>
                  <div className="relative mt-1.5">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-300/50" />
                    <input
                      type="text"
                      value={existingKey}
                      onChange={(e) => setExistingKey(e.target.value)}
                      placeholder="SYNC-XXXX-XXXX-XXXX"
                      className="w-full rounded-xl border border-purple-500/25 bg-[#0D0A1A] py-2.5 pl-10 pr-3.5 font-mono text-xs uppercase text-white placeholder-purple-300/40 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || !existingKey.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-sky-500 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-purple-500/25 hover:brightness-110 disabled:opacity-50"
                >
                  {loading ? 'Unlocking...' : 'Unlock Workspace'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}