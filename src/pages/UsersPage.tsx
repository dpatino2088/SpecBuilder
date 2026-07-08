import { useState } from 'react';
import { LabeledSelect, LabeledText, SectionCard } from '../components/formControls';
import {
  useCreateUser,
  useDeleteUser,
  useProfile,
  useUsersList,
  type CreateUserResult,
  type UserRole,
} from '../lib/profileApi';

export function UsersPage() {
  const profileQuery = useProfile();
  const isAdmin = profileQuery.data?.role === 'admin';

  const users = useUsersList(isAdmin);
  const createUser = useCreateUser();
  const deleteUser = useDeleteUser();

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [created, setCreated] = useState<CreateUserResult | null>(null);

  if (profileQuery.isLoading) {
    return <div className="py-20 text-center text-sm text-neutral-500">Loading…</div>;
  }

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
        <h1 className="text-base font-semibold text-amber-900">Access restricted</h1>
        <p className="mt-1 text-sm text-amber-700">
          Only administrators can manage users.
        </p>
      </div>
    );
  }

  async function handleCreate() {
    setCreated(null);
    const result = await createUser.mutateAsync({
      email: email.trim(),
      role,
      full_name: fullName.trim() || undefined,
    });
    setCreated(result);
    setEmail('');
    setFullName('');
    setRole('user');
  }

  async function handleDelete(targetEmail: string) {
    if (!window.confirm(`Delete user ${targetEmail}? This cannot be undone.`)) return;
    await deleteUser.mutateAsync(targetEmail);
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Users</h1>
        <p className="text-xs text-neutral-500">Create and manage portal access (admin only).</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <SectionCard title="Create user">
          <LabeledText label="Email" value={email} onChange={setEmail} placeholder="person@arquiluz.com" />
          <LabeledText label="Name (optional)" value={fullName} onChange={setFullName} placeholder="First Last" />
          <LabeledSelect
            label="Role"
            value={role}
            onChange={(v) => setRole(v as UserRole)}
            options={['user', 'admin']}
            placeholder="— choose —"
          />
          <button
            onClick={handleCreate}
            disabled={createUser.isPending || !email.trim()}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-700 disabled:opacity-50"
          >
            {createUser.isPending ? 'Creating…' : 'Create user'}
          </button>

          {createUser.isError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {(createUser.error as Error).message}
            </div>
          )}

          {created && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-3 text-xs text-green-800">
              <p className="font-semibold">User created: {created.email}</p>
              <p className="mt-1">
                Temporary password:{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[13px] text-neutral-900">
                  {created.tempPassword}
                </code>
              </p>
              <p className="mt-1 text-green-700">
                {created.emailed
                  ? 'An email with these details was sent.'
                  : 'Email is not configured: share this password manually.'}
              </p>
            </div>
          )}
        </SectionCard>

        <SectionCard title="Portal users">
          {users.isLoading ? (
            <div className="py-6 text-center text-sm text-neutral-500">Loading…</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-[var(--color-line)] text-left text-[11px] uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="py-2 font-semibold">Email</th>
                  <th className="py-2 font-semibold">Name</th>
                  <th className="py-2 font-semibold">Role</th>
                  <th className="py-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {(users.data ?? []).map((u) => (
                  <tr key={u.id} className="border-b border-neutral-100 last:border-0">
                    <td className="py-2.5 font-medium text-neutral-900">{u.email}</td>
                    <td className="py-2.5 text-neutral-600">{u.full_name || '—'}</td>
                    <td className="py-2.5">
                      <span
                        className={
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold ' +
                          (u.role === 'admin'
                            ? 'bg-neutral-900 text-white'
                            : 'bg-neutral-100 text-neutral-600')
                        }
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => handleDelete(u.email ?? '')}
                        disabled={u.id === profileQuery.data?.id}
                        title={u.id === profileQuery.data?.id ? 'You cannot delete your own account' : ''}
                        className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-600 hover:border-red-300 disabled:opacity-40"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
