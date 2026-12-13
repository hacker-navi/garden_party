import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BarChart3, Crown, RefreshCw, Scale, Trophy } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/client';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { CategoryVotesBarChart } from '../../components/charts/ResultsCharts';

export function AllWinnersPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadWinners = useCallback(async (isRefresh = false) => {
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
    loadWinners();
  }, [loadWinners]);

  if (loading) {
    return <LoadingSpinner label="Assembling winners gallery..." />;
  }

  const categories = analytics?.categoryResults || [];
  const votingOpen = analytics?.settings?.votingOpen ?? true;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
              Hall of Honors
            </p>
            {votingOpen ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                Voting In Progress
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/50 bg-gold-500/20 px-3 py-0.5 text-xs font-semibold text-gold-200">
                <Trophy className="h-3.5 w-3.5 text-gold-400" />
                Final Official Winners
              </span>
            )}
          </div>
          <h1 className="mt-1.5 font-display text-3xl font-bold gold-gradient-text sm:text-5xl">
            All Award Winners
          </h1>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/admin/results" className="gold-outline-btn">
            <BarChart3 className="h-4 w-4" />
            Detailed Category Breakdown
          </Link>
          <button
            type="button"
            onClick={() => loadWinners(true)}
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

      {categories.length === 0 ? (
        <div className="gala-card p-12 text-center">
          <Award className="mx-auto h-12 w-12 text-gold-500/50" />
          <p className="mt-4 text-slate-400">No award categories configured yet.</p>
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {categories.map((cat) => (
              <div
                key={cat.categoryId}
                className="gala-card-hover flex flex-col justify-between border-gold-500/25 p-6 text-center"
              >
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/25 bg-gold-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-300">
                    <Award className="h-3.5 w-3.5 text-gold-400" />
                    {cat.title}
                  </div>

                  {cat.winners?.length > 0 ? (
                    <div className="mt-6">
                      <div className="flex flex-wrap justify-center gap-4">
                        {cat.winners.map((winner) => (
                          <div key={winner.nomineeId} className="flex flex-col items-center">
                            <div className="relative">
                              <div className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-gold-600 via-gold-300 to-gold-500 opacity-65 blur-sm" />
                              <img
                                src={winner.photoUrl}
                                alt={winner.fullName}
                                className="relative h-32 w-32 rounded-full border-4 border-gold-400 object-cover"
                              />
                            </div>
                            <h2 className="mt-4 font-display text-2xl font-bold text-slate-100">
                              {winner.fullName}
                            </h2>
                          </div>
                        ))}
                      </div>

                      <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-gold-400/40 bg-gold-500/15 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-gold-200">
                        {cat.isTie ? (
                          <>
                            <Scale className="h-3.5 w-3.5 text-gold-400" />
                            <span>TIE ({cat.winners.length}-Way)</span>
                          </>
                        ) : (
                          <>
                            <Crown className="h-3.5 w-3.5 text-gold-400" />
                            <span>{votingOpen ? 'LEADING WINNER' : 'WINNER'}</span>
                          </>
                        )}
                        <span className="text-gold-400">•</span>
                        <span>
                          {cat.winners[0].votes} {cat.winners[0].votes === 1 ? 'VOTE' : 'VOTES'} (
                          {cat.winners[0].percentage}%)
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="my-10 text-sm text-slate-500">
                      No votes recorded yet for this award.
                    </div>
                  )}
                </div>

                <div className="mt-6 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                  {cat.totalVotes} total category {cat.totalVotes === 1 ? 'vote' : 'votes'} •{' '}
                  {cat.nomineeCount} nominees
                </div>
              </div>
            ))}
          </div>

          <div className="gala-card p-6">
            <h2 className="mb-4 font-display text-2xl font-bold text-gold-200">
              Votes Across Award Categories
            </h2>
            <CategoryVotesBarChart categoryResults={categories} />
          </div>
        </>
      )}
    </div>
  );
}
