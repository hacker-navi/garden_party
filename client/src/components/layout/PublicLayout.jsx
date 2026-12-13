import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Award, BarChart3, CheckCircle2, LogOut, Shield, Sparkles, User } from 'lucide-react';
import { useVoter } from '../../context/VoterContext';

export function PublicLayout() {
  const { voter, votedMap, settings, logoutVoter } = useVoter();
  const navigate = useNavigate();
  const totalVoted = Object.keys(votedMap || {}).length;

  const handleVoterSignOut = async () => {
    await logoutVoter();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-gold-500/15 bg-obsidian-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to={voter ? '/vote' : '/'} className="flex items-center gap-3 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold-400/40 bg-gradient-to-br from-gold-400/20 to-gold-700/10 shadow-gold transition group-hover:scale-105">
              <Award className="h-5 w-5 text-gold-400" />
            </div>
            <div>
              <span className="font-display text-xl font-bold tracking-wide gold-gradient-text sm:text-2xl">
                {settings?.eventTitle || 'The Grand Gala Awards'}
              </span>
              <p className="hidden text-[11px] uppercase tracking-[0.2em] text-slate-400 sm:block">
                Official Voting Portal
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            {voter && (
              <>
                <NavLink
                  to="/vote"
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-gold-500/15 text-gold-300 border border-gold-500/30'
                        : 'text-slate-300 hover:text-gold-200'
                    }`
                  }
                >
                  Categories
                </NavLink>

                {settings?.showPublicResults && (
                  <NavLink
                    to="/results"
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-gold-500/15 text-gold-300 border border-gold-500/30'
                          : 'text-slate-300 hover:text-gold-200'
                      }`
                    }
                  >
                    <BarChart3 className="h-4 w-4" />
                    <span className="hidden sm:inline">Results</span>
                  </NavLink>
                )}

                <div className="hidden md:flex items-center gap-2 rounded-full border border-gold-500/25 bg-obsidian-850 px-3.5 py-1.5 text-xs">
                  <User className="h-3.5 w-3.5 text-gold-400" />
                  <span className="text-slate-200 font-medium">{voter.name}</span>
                  <span className="text-slate-500">•</span>
                  <span className="inline-flex items-center gap-1 text-gold-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {totalVoted} voted
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleVoterSignOut}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-800 px-2.5 py-1.5 text-xs text-slate-400 transition hover:border-red-500/30 hover:text-red-300"
                  title="Sign out voter"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Exit</span>
                </button>
              </>
            )}

            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-obsidian-900 px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:border-gold-500/30 hover:text-gold-200"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-900/90 bg-obsidian-950/90 py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-gold-500/70" />
            <span>{settings?.eventTitle || 'The Grand Gala Awards'} • Verified Voter Ballot</span>
          </div>
          <Link to="/admin/login" className="text-slate-500 transition hover:text-gold-300">
            Administrator Console
          </Link>
        </div>
      </footer>
    </div>
  );
}
