import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderKanban,
  RefreshCw,
  Trophy,
  UserCheck,
  Users,
  Vote,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/client';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import {
  CategoryVotesBarChart,
  VotingActivityAreaChart,
} from '../../components/charts/ResultsCharts';

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await api.get('/admin/analytics');
      setData(res.data);
      setError('');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const toggleSetting = async (field, currentValue) => {
    setSavingSettings(true);
    try {
      const res = await api.patch('/admin/analytics/settings', {
        [field]: !currentValue,
      });
      setData((prev) => (prev ? { ...prev, settings: res.data.settings } : prev));
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading live analytics..." />;
  }

  const totals = data?.totals || {};
  const settings = data?.settings || {};

  const kpis = [
    {
      label: 'Total Award Categories',
      value: totals.totalCategories ?? 0,
      icon: FolderKanban,
      link: '/admin/categories',
    },
    {
      label: 'Total Nominees',
      value: totals.totalNominees ?? 0,
      icon: Users,
      link: '/admin/nominees',
    },
    {
      label: 'Total Votes Received',
      value: totals.totalVotes ?? 0,
      icon: Vote,
      link: '/admin/results',
    },
    {
      label: 'Participating Voters',
      value: totals.totalParticipatingUsers ?? 0,
      sub: `${totals.activeEligibleVoters ?? 0} active / ${totals.totalRegisteredVoters ?? 0} registered`,
      icon: UserCheck,
      link: '/admin/voters',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Live Overview
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold gold-gradient-text sm:text-4xl">
            Admin Analytics Dashboard
          </h1>
        </div>

        <button
          type="button"
          onClick={() => fetchDashboard(true)}
          disabled={refreshing}
          className="gold-outline-btn self-start"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh Stats
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Link key={kpi.label} to={kpi.link} className="gala-card-hover p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">{kpi.label}</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold-500/25 bg-gold-500/10">
                <kpi.icon className="h-4 w-4 text-gold-400" />
              </div>
            </div>
            <p className="mt-3 font-display text-4xl font-bold text-slate-100">{kpi.value}</p>
            {kpi.sub && <p className="mt-1 text-xs text-slate-500">{kpi.sub}</p>}
          </Link>
        ))}
      </div>

      {/* Portal Controls */}
      <div className="gala-card p-6">
        <h2 className="font-display text-2xl font-bold text-gold-200">Portal Controls</h2>
        <p className="mt-1 text-xs text-slate-400">
          Manage voting availability and whether live standings are visible to public voters.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-obsidian-950/70 p-4">
            <div className="flex items-center gap-3">
              {settings.showPublicResults ? (
                <Eye className="h-5 w-5 text-emerald-400" />
              ) : (
                <EyeOff className="h-5 w-5 text-slate-400" />
              )}
              <div>
                <p className="text-sm font-semibold text-slate-100">Public Live Results</p>
                <p className="text-xs text-slate-400">
                  {settings.showPublicResults
                    ? 'Voters can view live category standings'
                    : 'Hidden from voters (Admin-only visibility)'}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={savingSettings}
              onClick={() => toggleSetting('showPublicResults', settings.showPublicResults)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                settings.showPublicResults
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-slate-800 text-slate-300 border border-slate-700 hover:border-gold-400/40'
              }`}
            >
              {settings.showPublicResults ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-obsidian-950/70 p-4">
            <div className="flex items-center gap-3">
              <CheckCircle2
                className={`h-5 w-5 ${settings.votingOpen ? 'text-gold-400' : 'text-amber-400'}`}
              />
              <div>
                <p className="text-sm font-semibold text-slate-100">Accepting New Ballots</p>
                <p className="text-xs text-slate-400">
                  {settings.votingOpen
                    ? 'Voters can currently submit votes'
                    : 'Voting is paused; ballots are locked'}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={savingSettings}
              onClick={() => toggleSetting('votingOpen', settings.votingOpen)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                settings.votingOpen
                  ? 'bg-gold-500/20 text-gold-200 border border-gold-400/40'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}
            >
              {settings.votingOpen ? 'Open' : 'Paused'}
            </button>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="gala-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-gold-200">
                Category-Wise Votes
              </h2>
              <p className="text-xs text-slate-400">Total ballots cast per award category</p>
            </div>
            <Award className="h-5 w-5 text-gold-400" />
          </div>
          <CategoryVotesBarChart categoryResults={data?.categoryResults || []} />
        </div>

        <div className="gala-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-gold-200">
                Overall Voting Activity
              </h2>
              <p className="text-xs text-slate-400">Ballot submissions over time</p>
            </div>
            <Activity className="h-5 w-5 text-gold-400" />
          </div>
          <VotingActivityAreaChart votingActivity={data?.votingActivity || []} />
        </div>
      </div>

      {/* Most Voted Nominees & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="gala-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-gold-200">
              Most Voted Nominees
            </h2>
            <Link to="/admin/results" className="text-xs font-semibold text-gold-300 hover:underline">
              Full Breakdown →
            </Link>
          </div>

          {(data?.mostVotedNominees || []).length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No nominees yet.</p>
          ) : (
            <div className="space-y-3">
              {data.mostVotedNominees.slice(0, 6).map((nom, idx) => (
                <div
                  key={nom.nomineeId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-obsidian-950/60 px-4 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gold-500/15 text-xs font-bold text-gold-300">
                      #{idx + 1}
                    </span>
                    <img
                      src={nom.photoUrl}
                      alt={nom.fullName}
                      className="h-10 w-10 rounded-lg object-cover border border-gold-500/20"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-100">{nom.fullName}</p>
                      <p className="truncate text-xs text-slate-400">{nom.categoryTitle}</p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="inline-flex items-center gap-1 text-sm font-bold text-gold-300">
                      <Trophy className="h-3.5 w-3.5" />
                      {nom.votes}
                    </p>
                    <p className="text-[11px] text-slate-500">{nom.percentage}% in category</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="gala-card p-6">
          <h2 className="mb-4 font-display text-2xl font-bold text-gold-200">
            Recent Voting Activity
          </h2>
          {(data?.recentVotes || []).length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No votes have been cast yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.recentVotes.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-obsidian-950/60 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-slate-200">
                      <span className="font-semibold text-gold-200">{item.voterName}</span> voted for{' '}
                      <span className="font-semibold text-slate-100">{item.nomineeName}</span>
                    </p>
                    <p className="truncate text-xs text-slate-400">{item.categoryTitle}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-500">
                    {new Date(item.votedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
