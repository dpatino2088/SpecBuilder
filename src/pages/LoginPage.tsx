import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

type Mode = 'password' | 'magic';

export function LoginPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [magicSent, setMagicSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (session) {
    const from = (location.state as { from?: string } | null)?.from ?? '/requests';
    return <Navigate to={from} replace />;
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setMagicSent(false);
  }

  async function handlePasswordSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setSubmitting(false);
    if (error) {
      setError(error.message);
      return;
    }
    navigate('/requests', { replace: true });
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}/requests`,
      },
    });
    setSubmitting(false);
    if (error) {
      setError(error.message);
      return;
    }
    setMagicSent(true);
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">SpecBuilder</h1>
          <p className="mt-1 text-sm text-neutral-500">Sign in to continue</p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Supabase is not configured. Add <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env.local</code>.
          </div>
        )}

        <div className="rounded-2xl border border-[var(--color-line)] bg-white p-6 shadow-sm">
          {mode === 'magic' && magicSent ? (
            <div className="flex flex-col gap-5 text-center">
              <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-3 text-sm text-green-800">
                If an account exists for <span className="font-medium">{email}</span>, we sent a sign-in link. Check your inbox.
              </div>
              <button
                type="button"
                onClick={() => switchMode('password')}
                className="text-sm text-neutral-600 underline hover:text-neutral-900"
              >
                Back to password sign in
              </button>
            </div>
          ) : (
            <form onSubmit={mode === 'password' ? handlePasswordSignIn : handleMagicLink} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-neutral-600">Email</span>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                />
              </label>

              {mode === 'password' && (
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-neutral-600">Password</span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                  />
                  <div className="text-right">
                    <Link to="/forgot-password" className="text-xs text-neutral-500 hover:text-neutral-900">
                      Forgot your password?
                    </Link>
                  </div>
                </label>
              )}

              {error && <p className="text-xs text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:opacity-50"
              >
                {submitting
                  ? mode === 'password'
                    ? 'Signing in…'
                    : 'Sending link…'
                  : mode === 'password'
                    ? 'Sign in'
                    : 'Send magic link'}
              </button>

              <div className="border-t border-neutral-100 pt-3 text-center">
                <button
                  type="button"
                  onClick={() => switchMode(mode === 'password' ? 'magic' : 'password')}
                  className="text-sm text-neutral-600 hover:text-neutral-900"
                >
                  {mode === 'password' ? 'Sign in with a magic link instead' : 'Sign in with password instead'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
