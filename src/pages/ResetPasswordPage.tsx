import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);

  // The recovery link creates a session via detectSessionInUrl. That can land a
  // touch after mount, so wait for either getSession or an auth-state change.
  useEffect(() => {
    let done = false;
    const finish = (has: boolean) => {
      if (done) return;
      done = true;
      setHasSession(has);
      setChecking(false);
    };
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) finish(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) finish(true);
    });
    const timer = setTimeout(() => finish(false), 3000);
    return () => {
      clearTimeout(timer);
      sub.subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setSubmitting(false);
      setError(error.message);
      return;
    }
    setSuccess(true);
    setTimeout(() => navigate('/requests', { replace: true }), 1500);
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">SpecBuilder</h1>
          <p className="mt-1 text-sm text-neutral-500">Set a new password</p>
        </div>

        <div className="rounded-2xl border border-[var(--color-line)] bg-white p-6 shadow-sm">
          {checking ? (
            <p className="text-center text-sm text-neutral-500">Loading…</p>
          ) : !hasSession ? (
            <div className="flex flex-col gap-5 text-center">
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-800">
                This link is invalid or has expired. Request a new password reset.
              </div>
              <Link to="/forgot-password" className="text-sm text-neutral-600 underline hover:text-neutral-900">
                Request a new link
              </Link>
            </div>
          ) : success ? (
            <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-3 text-center text-sm text-green-800">
              Password updated. Redirecting…
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-neutral-600">New password</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-neutral-600">Confirm password</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter your password"
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                />
              </label>

              {error && <p className="text-xs text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:opacity-50"
              >
                {submitting ? 'Saving…' : 'Update password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
