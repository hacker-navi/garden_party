import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, BarChart3, CheckCircle2, Sparkles } from 'lucide-react';
import { useVoter } from '../../context/VoterContext';

export function VoteConfirmationPage() {
  const location = useLocation();
  const { voter, votedMap, settings } = useVoter();

  // Read confirmation purely from navigation state or already-persisted votedMap —
  // refreshing this page never triggers a new vote submission.
  const stateConfirmation = location.state?.confirmation;
  const fallbackLatest = Object.values(votedMap || {}).sort(
    (a, b) => new Date(b.votedAt) - new Date(a.votedAt)
  )[0];

  const confirmation = stateConfirmation || (fallbackLatest
    ? {
        voterName: voter?.name,
        categoryTitle: 'Award Category',
        nomineeName: fallbackLatest.nomineeName,
        nomineePhotoUrl: fallbackLatest.nomineePhotoUrl,
        votedAt: fallbackLatest.votedAt,
      }
    : null);

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="gala-card border-gold-400/35 p-8 text-center shadow-gold sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15">
          <CheckCircle2 className="h-8 w-8 text-emerald-400" />
        </div>

        <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
          <Sparkles className="h-3.5 w-3.5" />
          Ballot Confirmed
        </div>

        <h1 className="mt-2 font-display text-4xl font-bold gold-gradient-text">
          Thank You for Voting!
        </h1>

        {confirmation ? (
          <>
            <p className="mt-3 text-sm text-slate-300">
              {confirmation.voterName ? `${confirmation.voterName}, your` : 'Your'} official vote has
              been securely recorded.
            </p>

            <div className="mx-auto mt-7 flex max-w-sm items-center gap-4 rounded-2xl border border-gold-500/25 bg-obsidian-950/90 p-4 text-left">
              {confirmation.nomineePhotoUrl && (
                <img
                  src={confirmation.nomineePhotoUrl}
                  alt={confirmation.nomineeName}
                  className="h-20 w-20 rounded-xl object-cover border border-gold-500/30"
                />
              )}
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-gold-400">
                  {confirmation.categoryTitle}
                </p>
                <p className="mt-0.5 truncate font-display text-2xl font-bold text-slate-100">
                  {confirmation.nomineeName}
                </p>
                {confirmation.votedAt && (
                  <p className="mt-1 text-xs text-slate-500">
                    Recorded {new Date(confirmation.votedAt).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          </>
        ) : (
          <p className="mt-3 text-sm text-slate-400">
            Your official vote has been securely saved to our ballot box.
          </p>
        )}

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/vote" className="gold-btn">
            Continue Voting in Other Categories
            <ArrowRight className="h-4 w-4" />
          </Link>

          {settings?.showPublicResults && (
            <Link to="/results" className="gold-outline-btn">
              <BarChart3 className="h-4 w-4" />
              View Live Results
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
