import { useState } from 'react';
import { toast } from '../components/feedback';
import { LabeledText, SectionCard } from '../components/formControls';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';

export function AccountPage() {
  const { user } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleChangePassword() {
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      toast.error('Passwords do not match.');
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setPassword('');
    setConfirm('');
    toast.success('Password updated');
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="mb-2 text-3xl font-light uppercase tracking-widest text-gray-900">Account</h1>
        <p className="text-gray-600">Manage your sign-in details.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <SectionCard title="Change password">
          <div>
            <span className="block text-xs font-medium uppercase tracking-wide text-gray-500">Signed in as</span>
            <span className="mt-0.5 block text-sm font-medium text-gray-900">{user?.email ?? '—'}</span>
          </div>
          <LabeledText
            label="New password"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder="At least 8 characters"
          />
          <LabeledText
            label="Confirm new password"
            type="password"
            value={confirm}
            onChange={setConfirm}
            placeholder="Re-enter your password"
          />
          <button
            onClick={handleChangePassword}
            disabled={saving || !password || !confirm}
            className="bg-gray-900 px-4 py-2 text-xs font-medium uppercase tracking-wide text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Update password'}
          </button>
        </SectionCard>
      </div>
    </div>
  );
}
