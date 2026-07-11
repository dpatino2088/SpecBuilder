// Profiles & user management data layer.
// Reading profiles uses RLS (a user sees their own; admins see all).
// Creating/deleting users goes through the `admin-users` Edge Function, which
// runs server-side with the service role and enforces admin-only access.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';
import { useAuth } from '../hooks/useAuth';

export type UserRole = 'super_admin' | 'admin' | 'user';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super admin',
  admin: 'Admin',
  user: 'User',
};

const ROLE_RANK: Record<UserRole, number> = { user: 0, admin: 1, super_admin: 2 };

/** True when `role` is at least as privileged as `min`. */
export function roleAtLeast(role: UserRole | undefined, min: UserRole): boolean {
  if (!role) return false;
  return ROLE_RANK[role] >= ROLE_RANK[min];
}

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  role: UserRole;
  created_at: string;
}

export interface CreateUserResult {
  ok: boolean;
  email: string;
  role: UserRole;
  /** True when an invitation email was sent (user sets their own password). */
  invited: boolean;
  emailed: boolean;
  /** Only present on the temp-password fallback (email not configured). */
  tempPassword?: string;
}

async function readFnError(error: unknown): Promise<string> {
  const ctx = (error as { context?: Response })?.context;
  if (ctx && typeof ctx.json === 'function') {
    try {
      const body = await ctx.json();
      if (body?.error) return String(body.error);
    } catch {
      /* ignore */
    }
  }
  return (error as Error)?.message ?? 'Unknown error';
}

export function useProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['profile', user?.id],
    enabled: Boolean(user),
    queryFn: async (): Promise<Profile | null> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user!.id)
        .single();
      if (error) throw error;
      return data as Profile;
    },
  });
}

export function useUsersList(enabled: boolean) {
  return useQuery({
    queryKey: ['users'],
    enabled,
    queryFn: async (): Promise<Profile[]> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      email: string;
      role: UserRole;
      full_name?: string;
    }): Promise<CreateUserResult> => {
      const { data, error } = await supabase.functions.invoke('admin-users', {
        body: {
          action: 'create',
          ...input,
          redirectTo: `${window.location.origin}/reset-password`,
        },
      });
      if (error) throw new Error(await readFnError(error));
      if ((data as { error?: string })?.error) throw new Error((data as { error: string }).error);
      return data as CreateUserResult;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useSetUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ email, role }: { email: string; role: UserRole }): Promise<void> => {
      const { data, error } = await supabase.functions.invoke('admin-users', {
        body: { action: 'set_role', email, role },
      });
      if (error) throw new Error(await readFnError(error));
      if ((data as { error?: string })?.error) throw new Error((data as { error: string }).error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (email: string): Promise<void> => {
      const { data, error } = await supabase.functions.invoke('admin-users', {
        body: { action: 'delete', email },
      });
      if (error) throw new Error(await readFnError(error));
      if ((data as { error?: string })?.error) throw new Error((data as { error: string }).error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}
