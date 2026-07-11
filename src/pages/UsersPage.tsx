import { useState } from 'react';
import { toast, useConfirm } from '../components/feedback';
import { LabeledText, SectionCard } from '../components/formControls';
import {
  roleAtLeast,
  ROLE_LABELS,
  useCreateUser,
  useDeleteUser,
  useProfile,
  useSetUserRole,
  useUsersList,
  type CreateUserResult,
  type UserRole,
} from '../lib/profileApi';

const ROLE_OPTIONS: UserRole[] = ['user', 'admin', 'super_admin'];

const roleSelectClass =
  'border border-gray-300 bg-white px-2 py-1 text-xs text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-gray-900 disabled:bg-gray-50 disabled:text-gray-400';

export function UsersPage() {
  const confirm = useConfirm();
  const profileQuery = useProfile();
  const isAdmin = roleAtLeast(profileQuery.data?.role, 'admin');
  const isSuperAdmin = roleAtLeast(profileQuery.data?.role, 'super_admin');

  const users = useUsersList(isAdmin);
  const createUser = useCreateUser();
  const deleteUser = useDeleteUser();
  const setUserRole = useSetUserRole();

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [created, setCreated] = useState<CreateUserResult | null>(null);

  // Admins can assign user/admin; only super admins can grant super_admin.
  const assignableRoles = ROLE_OPTIONS.filter((r) => r !== 'super_admin' || isSuperAdmin);

  if (profileQuery.isLoading) {
    return <div className="py-20 text-center text-sm text-gray-500">Loading…</div>;
  }

  if (!isAdmin) {
    return (
      <div className="border border-amber-200 bg-amber-50 p-8 text-center">
        <h1 className="text-base font-semibold text-amber-900">Access restricted</h1>
        <p className="mt-1 text-sm text-amber-700">
          Only admins can manage users.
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

  async function handleRoleChange(targetEmail: string, next: UserRole) {
    try {
      await setUserRole.mutateAsync({ email: targetEmail, role: next });
      toast.success('Role updated');
    } catch (e) {
      toast.error(`Could not change role: ${(e as Error).message}`);
    }
  }

  async function handleDelete(targetEmail: string) {
    const ok = await confirm({
      title: 'Delete user',
      message: `Delete user ${targetEmail}? This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    await deleteUser.mutateAsync(targetEmail);
    toast.success('User deleted');
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="mb-2 text-3xl font-light uppercase tracking-widest text-gray-900">Users</h1>
        <p className="text-gray-600">
          Manage portal access and roles. Only super admins can create new users.
        </p>
      </div>

      <div
        className={
          'grid grid-cols-1 gap-6 ' +
          (isSuperAdmin ? 'lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]' : '')
        }
      >
        {isSuperAdmin && (
        <SectionCard title="Create user">
          <LabeledText label="Email" value={email} onChange={setEmail} placeholder="person@arquiluz.com" />
          <LabeledText label="Name (optional)" value={fullName} onChange={setFullName} placeholder="First Last" />
          <label className="block">
            <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500">Role</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </label>
          <button
            onClick={handleCreate}
            disabled={createUser.isPending || !email.trim()}
            className="bg-gray-900 px-4 py-2 text-xs font-medium uppercase tracking-wide text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {createUser.isPending ? 'Creating…' : 'Create user'}
          </button>

          {createUser.isError && (
            <div className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {(createUser.error as Error).message}
            </div>
          )}

          {created && (
            <div className="border border-green-200 bg-green-50 px-3 py-3 text-xs text-green-800">
              <p className="font-semibold">User created: {created.email}</p>
              {created.invited ? (
                <p className="mt-1 text-green-700">
                  An invitation email was sent. They&apos;ll click the link to set their own password.
                </p>
              ) : (
                <>
                  <p className="mt-1">
                    Temporary password:{' '}
                    <code className="bg-white px-1.5 py-0.5 font-mono text-[13px] text-gray-900">
                      {created.tempPassword}
                    </code>
                  </p>
                  <p className="mt-1 text-green-700">
                    {created.emailed
                      ? 'An email with these details was sent.'
                      : 'Email is not configured: share this password manually.'}
                  </p>
                </>
              )}
            </div>
          )}
        </SectionCard>
        )}

        <SectionCard title="Portal users">
          {users.isLoading ? (
            <div className="py-6 text-center text-sm text-gray-500">Loading…</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-gray-200 text-left text-[10px] uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="py-2 font-medium">Email</th>
                  <th className="py-2 font-medium">Name</th>
                  <th className="py-2 font-medium">Role</th>
                  <th className="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(users.data ?? []).map((u) => {
                  const isSelf = u.id === profileQuery.data?.id;
                  // Admins cannot touch a super_admin's role; only super admins can.
                  const lockedByRole = u.role === 'super_admin' && !isSuperAdmin;
                  const roleLocked = isSelf || lockedByRole;
                  const options = lockedByRole ? ROLE_OPTIONS : assignableRoles;
                  return (
                  <tr key={u.id}>
                    <td className="py-2.5 font-medium text-gray-900">{u.email}</td>
                    <td className="py-2.5 text-gray-600">{u.full_name || '—'}</td>
                    <td className="py-2.5">
                      <select
                        value={u.role}
                        disabled={roleLocked || setUserRole.isPending}
                        title={
                          isSelf
                            ? 'You cannot change your own role'
                            : lockedByRole
                              ? 'Only a super admin can change this role'
                              : 'Change role'
                        }
                        onChange={(e) => handleRoleChange(u.email ?? '', e.target.value as UserRole)}
                        className={roleSelectClass}
                      >
                        {options.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => handleDelete(u.email ?? '')}
                        disabled={isSelf || lockedByRole}
                        title={
                          isSelf
                            ? 'You cannot delete your own account'
                            : lockedByRole
                              ? 'Only a super admin can delete a super admin'
                              : ''
                        }
                        className="border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-red-600 hover:border-red-300 disabled:opacity-40"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
