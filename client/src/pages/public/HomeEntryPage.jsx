import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  KeyRound,
  Lock,
  LogOut,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { getApiErrorMessage } from '../../api/client';
import { useVoter } from '../../context/VoterContext';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function HomeEntryPage() {
  const { voter, settings, loading, enterPortal, logoutVoter, votedMap } = useVoter();
  const [name, setName] = useState('');
  const [voterCode, setVoterCode] = useState('');
  const [requiresCode, setRequiresCode] = useState(false);
  const [showOptionalCode, setShowOptionalCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  if (loading) {
    return <LoadingSpinner label="Preparing the gala ballot..." />;
  }

  const votedCount = Object.keys(votedMap || {}).length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Please enter your registered full name (at least 2 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await enterPortal(trimmed, voterCode);
      navigate('/vote');
    } catch (err) {
      const respData = err?.response?.data;
      if (respData?.requiresCode) {
        setRequiresCode(true);
      }
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative overflow-hidden">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
        <div className="text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-gold-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">
            <Sparkles className="h-3.5 w-3.5" />
            Official Awards Night Voting
          </div>

          <h1 className="font-display text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
            <span className="gold-gradient-text">
              {settings?.eventTitle || 'The Grand Gala Awards'}
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {settings?.eventSubtitle ||
              'Celebrate brilliance, charisma, and unforgettable performances. Enter your registered name below to access the official ballot.'}
          </p>
        </div>

        <div className="mx-auto mt-12 max-w-md">
          <div className="gala-card p-7 sm:p-8 border-gold-500/30 shadow-gold">
            {voter ? (
              <div className="space-y-5 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-gold-400/40 bg-gold-500/15">
                  <Trophy className="h-7 w-7 text-gold-400" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-widest text-gold-400">
                    Eligible Voter Verified
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-bold text-slate-100">
                    Welcome, {voter.name}
                  </h2>
                  {voter.voterCode && (
                    <p className="mt-1 text-xs font-mono text-gold-300/90">
                      Voter ID: {voter.voterCode}
                    </p>
                  )}
                  <p className="mt-2 text-sm text-slate-400">
                    You have cast <span className="font-semibold text-gold-300">{votedCount}</span>{' '}
                    official {votedCount === 1 ? 'vote' : 'votes'} so far.
                  </p>
                </div>

                <Link to="/vote" className="gold-btn w-full py-3 text-base">
                  Continue to Award Categories
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <button
                  type="button"
                  onClick={logoutVoter}
                  className="inline-flex items-center justify-center gap-1.5 text-xs text-slate-400 transition hover:text-slate-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Switch Voter
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-gold-400/35 bg-gold-500/10">
                    <Award className="h-6 w-6 text-gold-400" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-gold-200">
                    Voter Verification
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Enter your registered name to access the official awards ballot.
                  </p>
                </div>

                {error && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="voter-name"
                    className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-300"
                  >
                    Registered Full Name
                  </label>
                  <input
                    id="voter-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (requiresCode) setRequiresCode(false);
                    }}
                    placeholder="e.g., Jordan Taylor"
                    maxLength={80}
                    autoFocus
                    className="gala-input py-3 text-base"
                    required
                  />
                </div>

                {(requiresCode || showOptionalCode) && (
                  <div>
                    <label
                      htmlFor="voter-code"
                      className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold-300"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Unique Voting Code {requiresCode ? '*' : '(Optional)'}
                    </label>
                    <input
                      id="voter-code"
                      type="text"
                      value={voterCode}
                      onChange={(e) => setVoterCode(e.target.value.toUpperCase())}
                      placeholder="e.g., GP-1001"
                      maxLength={24}
                      className="gala-input py-2.5 font-mono uppercase tracking-wider"
                      required={requiresCode}
                    />
                  </div>
                )}

                {!requiresCode && (
                  <button
                    type="button"
                    onClick={() => setShowOptionalCode((prev) => !prev)}
                    className="text-xs text-slate-400 underline-offset-4 hover:text-gold-300 hover:underline"
                  >
                    {showOptionalCode ? 'Hide voting code field' : 'Have a unique voting code?'}
                  </button>
                )}

                <button type="submit" disabled={submitting} className="gold-btn w-full py-3 text-base">
                  {submitting ? 'Verifying Eligibility...' : 'Verify & Enter Portal'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="mx-auto mt-12 grid max-w-3xl gap-4 sm:grid-cols-3">
          {[
            {
              icon: Sparkles,
              title: 'Registered Voters Only',
              desc: 'Only eligible participants registered by the admin can cast ballots.',
            },
            {
              icon: CheckCircle2,
              title: 'One Vote Per Award',
              desc: 'Vote across all categories with fair single-ballot protection.',
            },
            {
              icon: Lock,
              title: 'Verified Security',
              desc: 'Unique voter IDs and server-side checks prevent duplicate ballots.',
            },
          ].map((item) => (
            <div key={item.title} className="gala-card p-5 text-center">
              <item.icon className="mx-auto h-5 w-5 text-gold-400" />
              <h3 className="mt-3 text-sm font-semibold text-slate-100">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
