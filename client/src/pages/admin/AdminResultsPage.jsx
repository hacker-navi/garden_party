import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Crown, RefreshCw, Scale, Sparkles, Trophy } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/client';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { SingleCategoryPieChart } from '../../components/charts/ResultsCharts';

export function AdminResultsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadResults = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const { data } = await api.get('/admin/analytics');
      setAnalytics(data);
      setError('');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const categories = analytics?.categoryResults || [];
  const votingOpen = analytics?.settings?.votingOpen ?? true;

  const displayedCategories = useMemo(() => {
    if (selectedCategoryId === 'all') return categories;
    return categories.filter((c) => String(c.categoryId) === selectedCategoryId);
  }, [categories, selectedCategoryId]);

  if (loading) {
    return <LoadingSpinner label="Calculating official vote tallies..." />;
  }

  return (
    <div className="space-y-8">
      {/* Header & Voting Status */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
              Ceremony Standings
            </p>
            {votingOpen ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                Voting In Progress
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/50 bg-gold-500/20 px-3 py-0.5 text-xs font-semibold text-gold-200">
                <Trophy className="h-3.5 w-3.5 text-gold-400" />
                Voting Closed — Final Winners
              </span>
            )}
          </div>
          <h1 className="mt-1.5 font-display text-3xl font-bold gold-gradient-text sm:text-4xl">
            Award Voting Results
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/admin/winners" className="gold-btn">
            <Crown className="h-4 w-4" />
            All Winners Gallery
          </Link>
          <button
            type="button"
            onClick={() => loadResults(true)}
            disabled={refreshing}
            className="gold-outline-btn"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Category Selector Pills + Dropdown */}
      {categories.length > 0 && (
        <div className="gala-card p-4 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Select Award Category
            </p>
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="gala-input sm:w-72"
            >
              <option value="all">All Award Categories ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat.categoryId} value={cat.categoryId}>
                  {cat.title} ({cat.totalVotes} votes)
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCategoryId === 'all'
                  ? 'bg-gold-500 text-obsidian-950'
                  : 'border border-slate-700 bg-obsidian-950 text-slate-300 hover:border-gold-400/40'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.categoryId}
                type="button"
                onClick={() => setSelectedCategoryId(String(cat.categoryId))}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedCategoryId === String(cat.categoryId)
                    ? 'bg-gold-500 text-obsidian-950'
                    : 'border border-slate-700 bg-obsidian-950 text-slate-300 hover:border-gold-400/40'
                }`}
              >
                {cat.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {displayedCategories.length === 0 ? (
        <div className="gala-card p-12 text-center">
          <Award className="mx-auto h-12 w-12 text-gold-500/50" />
          <p className="mt-4 text-slate-400">No award categories available yet.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {displayedCategories.map((cat) => (
            <section
              key={cat.categoryId}
              className="gala-card overflow-hidden border-gold-500/25 p-6 sm:p-8"
            >
              {/* Award Category Header */}
              <div className="flex flex-col gap-4 border-b border-gold-500/15 pb-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-gold-400/40 bg-gradient-to-br from-gold-400/20 to-gold-700/10 shadow-gold">
                    <Award className="h-6 w-6 text-gold-400" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-400">
                      Award Title
                    </p>
                    <h2 className="font-display text-3xl font-bold uppercase tracking-wide gold-gradient-text sm:text-4xl">
                      {cat.title}
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-start sm:self-center">
                  <div className="rounded-xl border border-slate-800 bg-obsidian-950/90 px-4 py-2 text-right">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">Total Votes</p>
                    <p className="font-display text-2xl font-bold text-gold-300">
                      {cat.totalVotes}
                    </p>
                  </div>
                </div>
              </div>

              {/* Winner Spotlight Showcase */}
              {cat.winners?.length > 0 ? (
                <div className="relative py-8 text-center">
                  <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold-400/50 bg-gold-500/15 px-5 py-1.5 text-xs font-bold uppercase tracking-[0.25em] text-gold-200 shadow-gold">
                    {cat.isTie ? (
                      <>
                        <Scale className="h-4 w-4 text-gold-400" />
                        TIE — CO-LEADERS
                      </>
                    ) : (
                      <>
                        <Crown className="h-4 w-4 text-gold-400" />
                        {votingOpen ? 'CURRENT WINNER' : 'WINNER'}
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-start justify-center gap-8">
                    {cat.winners.map((winner) => (
                      <div
                        key={winner.nomineeId}
                        className="flex max-w-xs flex-col items-center rounded-3xl border border-gold-400/40 bg-gradient-to-b from-gold-500/10 via-obsidian-950/80 to-obsidian-950/90 px-8 py-7 shadow-gold"
                      >
                        <div className="relative">
                          <div className="absolute -inset-2 rounded-full bg-gradient-to-tr from-gold-600 via-gold-200 to-gold-500 opacity-70 blur-md" />
                          <img
                            src={winner.photoUrl}
                            alt={winner.fullName}
                            className="relative h-36 w-36 rounded-full border-4 border-gold-400 object-cover sm:h-44 sm:w-44"
                          />
                          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-gold-300 bg-obsidian-950 px-3 py-0.5 text-[11px] font-bold uppercase tracking-widest text-gold-300 shadow">
                            {cat.isTie ? 'TIE' : '🏆 WINNER'}
                          </div>
                        </div>

                        <h3 className="mt-6 font-display text-3xl font-bold text-slate-50 sm:text-4xl">
                          {winner.fullName}
                        </h3>

                        <div className="mt-3 flex items-center gap-3">
                          <span className="rounded-xl border border-gold-500/35 bg-gold-500/15 px-4 py-1.5 text-sm font-bold tracking-wide text-gold-200">
                            {winner.votes} {winner.votes === 1 ? 'VOTE' : 'VOTES'}
                          </span>
                          <span className="text-sm font-semibold text-gold-400">
                            {winner.percentage}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="my-8 rounded-2xl border border-dashed border-slate-800 bg-obsidian-950/40 py-10 text-center">
                  <Sparkles className="mx-auto h-8 w-8 text-gold-500/40" />
                  <p className="mt-3 text-sm font-medium text-slate-300">
                    Awaiting First Official Votes
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {cat.nomineeCount} nominees are competing in this category.
                  </p>
                </div>
              )}

              {/* Other Nominees + Vote Share Chart */}
              {(cat.otherNominees?.length > 0 || (cat.totalVotes === 0 && cat.nominees?.length > 0)) && (
                <div className="mt-4 border-t border-slate-800/90 pt-6">
                  <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
                    <div className="lg:col-span-2 space-y-3">
                      <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-400">
                        {cat.totalVotes === 0 ? 'All Nominees' : 'Other Nominees'}
                      </p>

                      <div className="grid gap-3 sm:grid-cols-2">
                        {(cat.totalVotes === 0 ? cat.nominees : cat.otherNominees).map((nom) => (
                          <div
                            key={nom.nomineeId}
                            className="rounded-2xl border border-slate-800/90 bg-obsidian-950/75 p-4 transition hover:border-gold-500/25"
                          >
                            <div className="flex items-center gap-3.5">
                              <img
                                src={nom.photoUrl}
                                alt={nom.fullName}
                                className="h-14 w-14 shrink-0 rounded-xl object-cover border border-slate-700"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold text-slate-100">
                                  {nom.fullName}
                                </p>
                                <div className="mt-0.5 flex items-center justify-between text-xs">
                                  <span className="font-bold text-gold-300">
                                    {nom.votes} {nom.votes === 1 ? 'Vote' : 'Votes'}
                                  </span>
                                  <span className="text-slate-400">{nom.percentage}%</span>
                                </div>
                              </div>
                            </div>

                            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-obsidian-900">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-slate-600 to-gold-500/80 transition-all duration-700"
                                style={{ width: `${nom.percentage}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {cat.totalVotes > 0 && (
                      <div className="rounded-2xl border border-slate-800/80 bg-obsidian-950/70 p-4">
                        <p className="mb-1 text-center text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Vote Share Breakdown
                        </p>
                        <SingleCategoryPieChart nominees={cat.nominees} />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
