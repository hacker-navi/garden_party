import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Award, Crown, Lock, Scale, Trophy } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/client';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function PublicResultsPage() {
  const [results, setResults] = useState(null);
  const [hidden, setHidden] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/public/results');
        if (active) setResults(data);
      } catch (err) {
        if (!active) return;
        if (err?.response?.status === 403 && err.response.data?.hidden) {
          setHidden(true);
        } else {
          setError(getApiErrorMessage(err));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <LoadingSpinner label="Loading official standings..." />;
  }

  if (hidden) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="gala-card p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-gold-500/30 bg-gold-500/10">
            <Lock className="h-7 w-7 text-gold-400" />
          </div>
          <h1 className="mt-5 font-display text-3xl font-bold gold-gradient-text">
            Results Are Currently Private
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Live vote standings are hidden until the awards administrator enables public results.
          </p>
          <Link to="/vote" className="gold-btn mt-7">
            <ArrowLeft className="h-4 w-4" />
            Return to Voting Portal
          </Link>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="gala-card p-8 text-red-300">{error}</div>
      </div>
    );
  }

  const votingOpen = results?.settings?.votingOpen ?? true;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
              Official Standings
            </p>
            {votingOpen ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-0.5 text-[11px] font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Voting In Progress
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-gold-500/15 px-3 py-0.5 text-[11px] font-semibold text-gold-200">
                <Trophy className="h-3 w-3" />
                Final Winners
              </span>
            )}
          </div>
          <h1 className="mt-2 font-display text-4xl font-bold gold-gradient-text sm:text-5xl">
            Award Results Showcase
          </h1>
        </div>
        <Link to="/vote" className="gold-outline-btn">
          <ArrowLeft className="h-4 w-4" />
          Back to Categories
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {(results?.categoryResults || []).map((cat) => (
          <section key={cat.categoryId} className="gala-card overflow-hidden p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3 border-b border-gold-500/15 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold-400/35 bg-gold-500/10">
                  <Award className="h-5 w-5 text-gold-400" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-400">
                    Award Title
                  </p>
                  <h2 className="font-display text-2xl font-bold text-slate-100 sm:text-3xl">
                    {cat.title}
                  </h2>
                </div>
              </div>
              <span className="rounded-full border border-slate-700 bg-obsidian-950 px-3 py-1 text-xs font-medium text-slate-300">
                {cat.totalVotes} {cat.totalVotes === 1 ? 'vote' : 'votes'}
              </span>
            </div>

            {cat.winners?.length > 0 ? (
              <div className="mt-6 text-center">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/50 bg-gold-500/15 px-4 py-1 text-xs font-bold uppercase tracking-[0.22em] text-gold-200">
                  {cat.isTie ? <Scale className="h-3.5 w-3.5 text-gold-400" /> : <Crown className="h-3.5 w-3.5 text-gold-400" />}
                  {cat.isTie ? 'TIE' : votingOpen ? 'LEADING WINNER' : 'WINNER'}
                </div>

                <div className={`mt-5 flex flex-wrap justify-center gap-6`}>
                  {cat.winners.map((winner) => (
                    <div key={winner.nomineeId} className="flex flex-col items-center">
                      <div className="relative">
                        <div className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-gold-600 via-gold-300 to-gold-500 opacity-75 blur-sm" />
                        <img
                          src={winner.photoUrl}
                          alt={winner.fullName}
                          className="relative h-36 w-36 rounded-full border-4 border-gold-400 object-cover shadow-gold sm:h-40 sm:w-40"
                        />
                      </div>
                      <h3 className="mt-4 font-display text-3xl font-bold text-slate-100">
                        {winner.fullName}
                      </h3>
                      <div className="mt-2 inline-flex items-center gap-2 rounded-xl border border-gold-400/40 bg-gold-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-gold-200">
                        <Trophy className="h-4 w-4 text-gold-400" />
                        <span>{cat.isTie ? 'TIE' : 'WINNER'}</span>
                        <span className="text-gold-400">•</span>
                        <span>
                          {winner.votes} {winner.votes === 1 ? 'VOTE' : 'VOTES'} ({winner.percentage}%)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="my-8 rounded-2xl border border-dashed border-slate-800 py-8 text-center text-sm text-slate-500">
                No votes cast in this category yet.
              </div>
            )}

            {(cat.otherNominees?.length > 0 || (cat.totalVotes === 0 && cat.nominees?.length > 0)) && (
              <div className="mt-7 border-t border-slate-800/90 pt-5">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                  {cat.totalVotes === 0 ? 'Nominees' : 'Other Nominees'}
                </p>
                <div className="space-y-3">
                  {(cat.totalVotes === 0 ? cat.nominees : cat.otherNominees).map((nom) => (
                    <div
                      key={nom.nomineeId}
                      className="rounded-xl border border-slate-800/80 bg-obsidian-950/70 p-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={nom.photoUrl}
                            alt={nom.fullName}
                            className="h-11 w-11 rounded-lg object-cover border border-slate-700"
                          />
                          <p className="truncate text-sm font-semibold text-slate-200">
                            {nom.fullName}
                          </p>
                        </div>
                        <div className="shrink-0 text-right text-xs">
                          <span className="font-bold text-gold-300">
                            {nom.votes} {nom.votes === 1 ? 'Vote' : 'Votes'}
                          </span>
                          <span className="ml-1.5 text-slate-500">({nom.percentage}%)</span>
                        </div>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-obsidian-900">
                        <div
                          className="h-full rounded-full bg-slate-500 transition-all duration-500"
                          style={{ width: `${nom.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
