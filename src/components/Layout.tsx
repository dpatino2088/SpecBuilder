import { NavLink, Outlet } from 'react-router-dom';
import { ClipboardList, LogOut, Paperclip, Settings, Tags, Users } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { roleAtLeast, useProfile, type UserRole } from '../lib/profileApi';

type NavItem = { name: string; to: string; icon: typeof ClipboardList; minRole?: UserRole };

const navigation: NavItem[] = [
  { name: 'Product requests', to: '/requests', icon: ClipboardList },
  { name: 'Brands', to: '/brands', icon: Tags, minRole: 'admin' },
  { name: 'Users', to: '/users', icon: Users, minRole: 'admin' },
  { name: 'Attachments', to: '/attachments', icon: Paperclip, minRole: 'admin' },
  { name: 'Settings', to: '/settings', icon: Settings, minRole: 'admin' },
];

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  'flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-none transition-colors ' +
  (isActive ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-200');

export function Layout() {
  const { user, signOut } = useAuth();
  const { data: profile } = useProfile();
  const items = navigation.filter((i) => !i.minRole || roleAtLeast(profile?.role, i.minRole));

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white">
        <div className="flex items-center py-4">
          <div className="flex w-64 shrink-0 items-center px-8">
            <span className="text-lg font-semibold tracking-tight text-gray-900">SpecBuilder</span>
          </div>
          <div className="flex items-center -ml-[2px]">
            <span className="shrink-0 text-gray-300" aria-hidden>
              |
            </span>
            <span className="shrink-0 pl-8 text-sm font-medium uppercase tracking-widest text-gray-600">
              Product Portal
            </span>
          </div>
          <div className="flex flex-1 items-center justify-end gap-4 px-4 sm:px-6 lg:px-8">
            {user?.email && (
              <NavLink
                to="/account"
                title="Account settings"
                className="hidden text-sm text-gray-500 hover:text-gray-900 sm:inline"
              >
                {user.email}
              </NavLink>
            )}
            <button
              onClick={() => signOut()}
              className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 shrink-0 overflow-y-auto border-r border-gray-200 bg-gray-50">
          <nav className="space-y-1 px-4 pb-4 pt-8">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.name} to={item.to} className={navItemClass}>
                  <Icon className="h-5 w-5" />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>
        </aside>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
