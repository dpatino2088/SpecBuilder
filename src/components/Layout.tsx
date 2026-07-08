import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useProfile } from '../lib/profileApi';

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  'rounded-lg px-3 py-1.5 text-sm font-medium transition ' +
  (isActive ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-200/60');

export function Layout() {
  const { user, signOut } = useAuth();
  const { data: profile } = useProfile();
  const isAdmin = profile?.role === 'admin';

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-[var(--color-line)] bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-6">
            <span className="text-sm font-semibold tracking-tight">SpecBuilder</span>
            <nav className="flex items-center gap-1">
              <NavLink to="/requests" className={navItemClass}>
                Product requests
              </NavLink>
              {isAdmin && (
                <NavLink to="/brands" className={navItemClass}>
                  Brands
                </NavLink>
              )}
              {isAdmin && (
                <NavLink to="/users" className={navItemClass}>
                  Users
                </NavLink>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            {user?.email && (
              <span className="hidden text-xs text-neutral-500 sm:inline">{user.email}</span>
            )}
            <button
              onClick={() => signOut()}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-600 transition hover:border-neutral-400 hover:text-neutral-900"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
