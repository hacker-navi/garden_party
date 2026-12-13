import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Crown,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/categories', label: 'Award Categories', icon: FolderKanban },
  { to: '/admin/nominees', label: 'Manage Nominees', icon: Users },
  { to: '/admin/voters', label: 'Manage Eligible Voters', icon: UserCheck },
  { to: '/admin/results', label: 'Voting Results', icon: BarChart3 },
  { to: '/admin/winners', label: 'All Winners', icon: Crown },
];

export function AdminLayout() {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const renderNavLinks = (onClick) => (
    <nav className="space-y-1.5">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onClick}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
              isActive
                ? 'border border-gold-400/35 bg-gradient-to-r from-gold-500/20 to-gold-500/5 text-gold-200 shadow-sm'
                : 'text-slate-400 hover:bg-obsidian-850 hover:text-slate-100'
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0 text-gold-400" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-obsidian-950 text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col border-r border-gold-500/15 bg-obsidian-900/75 backdrop-blur-xl">
        <div className="flex items-center gap-3 border-b border-slate-800/80 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold-400/40 bg-gold-500/15">
            <Award className="h-5 w-5 text-gold-400" />
          </div>
          <div>
            <p className="font-display text-xl font-bold gold-gradient-text">Awards Admin</p>
            <p className="text-[11px] uppercase tracking-wider text-slate-500">Control Center</p>
          </div>
        </div>

        <div className="flex-1 px-4 py-6">{renderNavLinks()}</div>

        <div className="border-t border-slate-800/80 p-4 space-y-3">
          <Link
            to="/"
            className="flex items-center justify-between rounded-xl border border-slate-800 bg-obsidian-950/70 px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:border-gold-500/30 hover:text-gold-200"
          >
            <span>Open Voting Portal</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <div className="flex items-center justify-between rounded-xl bg-obsidian-850/90 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-200">
                {admin?.displayName || 'Administrator'}
              </p>
              <p className="truncate text-[11px] text-slate-500">{admin?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-red-500/15 hover:text-red-300"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col border-r border-gold-500/20 bg-obsidian-900">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <span className="font-display text-xl font-bold gold-gradient-text">Awards Admin</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 p-4">{renderNavLinks(() => setSidebarOpen(false))}</div>
            <div className="border-t border-slate-800 p-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 py-2.5 text-sm font-medium text-red-300"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-obsidian-950/85 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-800 p-2 text-slate-300 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden font-display text-lg font-bold gold-gradient-text">
              Awards Admin
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-gold-500/30 hover:text-gold-200"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Voting Portal
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
