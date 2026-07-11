import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { roleAtLeast, useProfile, type UserRole } from '../lib/profileApi';

/** Route guard: renders children only if the current profile meets `min` role. */
export function RequireRole({ min, children }: { min: UserRole; children: ReactNode }) {
  const { data: profile, isLoading } = useProfile();
  if (isLoading) {
    return <div className="py-20 text-center text-sm text-gray-500">Loading…</div>;
  }
  if (!roleAtLeast(profile?.role, min)) {
    return <Navigate to="/requests" replace />;
  }
  return <>{children}</>;
}
