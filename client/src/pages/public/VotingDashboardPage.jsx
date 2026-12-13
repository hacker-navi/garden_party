import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Award, BarChart3, CheckCircle2, Lock, Sparkles, Users } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/client';
import { useVoter } from '../../context/VoterContext';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function VotingDashboardPage() {
  const { voter, settings, loading: voterLoading } = useVoter();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!voterLoading && !voter) {
      navigate('/', { replace: true });
    }
  }, [voter, voterLoading, navigate]);

  useEffect(() => {
    if (!voter) return;
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/public/categories');
        if (active) setCategories(data.categories || []);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [voter]);

  if (voterLoading || loading) {
    return <LoadingSpinner label="Loading award categories..." />;
  }

  const votedCount = categories.filter((c) => c.hasVoted).length;
  const totalCount = categories.length;
  const progressPct = totalCount > 0 ? Math.round((votedCount / totalCount) * 100) : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Progress */}
      <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            <Sparkles className="h-3.5 w-3.5" />
            Official Ballot • {voter?.name}
          </div>
          <h1 className="mt-2 font-display text-4xl font-bold gold-gradient-text sm:text-5xl">
            Award Categories
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Select an award category below to view the nominees and cast your vote. You may cast one
            vote in each category.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          {settings?.showPublicResults && (
            <Link to="/results" className="gold-outline-btn">
              <BarChart3 className="h-4 w-4" />
              View Live Results
            </Link>
          )}

          <div className="gala-card px-5 py-3.5 min-w-[240px]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Ballot Progress</span>
              <span className="font-semibold text-gold-300">
                {votedCount} / {totalCount} voted
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-obsidian-950">
              <div
                className="h-full rounded-full bg-gradient-to-r from-gold-600 via-gold-400 to-gold-200 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {!settings?.votingOpen && (
        <div className="mb-8 flex items-center gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm text-amber-200">
          <Lock className="h-5 w-5 shrink-0 text-amber-400" />
          <span>Voting is currently paused by the administrator. You can still browse nominees.</span>
        </div>
      )}

      {error && (
        <div className="mb-8 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {categories.length === 0 ? (
        <div className="gala-card p-12 text-center">
          <Award className="mx-auto h-12 w-12 text-gold-500/50" />
          <h2 className="mt-4 font-display text-2xl font-bold text-slate-200">
            No Award Categories Yet
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            The organizer hasn’t published award categories yet. Please check back shortly.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category._id}
              to={`/vote/category/${category._id}`}
              className={`group gala-card-hover flex flex-col justify-between p-6 ${
                category.hasVoted ? 'border-emerald-500/35 bg-obsidian-900/90' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-500/30 bg-gold-500/10 text-gold-400 transition group-hover:scale-105">
                    <Award className="h-5 w-5" />
                  </div>

                  {category.hasVoted ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Voted
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full border border-gold-500/25 bg-gold-500/10 px-3 py-1 text-xs font-medium text-gold-300">
                      Open
                    </span>
                  )}
                </div>

                <h2 className="mt-5 font-display text-2xl font-bold text-slate-100 transition group-hover:text-gold-200">
                  {category.title}
                </h2>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-400">
                  {category.description || 'Explore the nominees and cast your official vote.'}
                </p>
              </div>

              <div className="mt-6 border-t border-slate-800/80 pt-4">
                {category.hasVoted && category.votedNominee?.nomineeName ? (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      Your choice:{' '}
                      <strong className="text-emerald-300">{category.votedNominee.nomineeName}</strong>
                    </span>
                    <span className="text-gold-300 group-hover:translate-x-0.5 transition">
                      View →
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-slate-400">
                      <Users className="h-3.5 w-3.5 text-gold-400/80" />
                      {category.nomineeCount} {category.nomineeCount === 1 ? 'nominee' : 'nominees'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-gold-300 transition group-hover:translate-x-1">
                      Vote Now
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
