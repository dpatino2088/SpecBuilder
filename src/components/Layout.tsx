import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useProfile } from '../lib/profileApi';
import { Icon } from './icons';

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ' +
  (isActive ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100');

export function Layout() {
  const { user, signOut } = useAuth();
  const { data: profile } = useProfile();
  const isAdmin = profile?.role === 'admin';

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="flex w-60 shrink-0 flex-col border-r border-[var(--color-line)] bg-white">
        <div className="border-b border-[var(--color-line)] px-5 py-4">
          <div className="text-lg font-semibold tracking-tight">SpecBuilder</div>
          <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-neutral-400">
            Product Portal
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          <NavLink to="/requests" className={navItemClass}>
            <Icon name="list" />
            Product requests
          </NavLink>
          {isAdmin && (
            <NavLink to="/brands" className={navItemClass}>
              <Icon name="tag" />
              Brands
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/users" className={navItemClass}>
              <Icon name="users" />
              Users
            </NavLink>
          )}
        </nav>

        <div className="border-t border-[var(--color-line)] p-3">
          {user?.email && (
            <p className="truncate px-2 pb-2 text-xs text-neutral-500" title={user.email}>
              {user.email}
            </p>
          )}
          <button
            onClick={() => signOut()}
            className="w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-600 transition hover:border-neutral-400 hover:text-neutral-900"
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <main className="mx-auto max-w-6xl px-8 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
