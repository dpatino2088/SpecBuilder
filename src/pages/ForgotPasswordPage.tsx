import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSent(true);
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">SpecBuilder</h1>
          <p className="mt-1 text-sm text-neutral-500">Reset your password</p>
        </div>

        <div className="rounded-2xl border border-[var(--color-line)] bg-white p-6 shadow-sm">
          {sent ? (
            <div className="flex flex-col gap-5 text-center">
              <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-3 text-sm text-green-800">
                If an account exists for <span className="font-medium">{email}</span>, we sent a link to reset your password. Check your inbox.
              </div>
              <Link to="/login" className="text-sm text-neutral-600 underline hover:text-neutral-900">
                Back to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <p className="text-sm text-neutral-600">
                Enter your email and we&apos;ll send you a link to reset your password.
              </p>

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

              {error && <p className="text-xs text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:opacity-50"
              >
                {submitting ? 'Sending…' : 'Send reset link'}
              </button>

              <div className="text-center">
                <Link to="/login" className="text-sm text-neutral-500 hover:text-neutral-900">
                  Back to sign in
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
