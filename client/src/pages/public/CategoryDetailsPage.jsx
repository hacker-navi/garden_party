import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Award, CheckCircle2, Lock, Sparkles, Vote as VoteIcon } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/client';
import { useVoter } from '../../context/VoterContext';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function CategoryDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { voter, loading: voterLoading, markCategoryVoted } = useVoter();

  const [category, setCategory] = useState(null);
  const [nominees, setNominees] = useState([]);
  const [hasVoted, setHasVoted] = useState(false);
  const [votedNomineeId, setVotedNomineeId] = useState(null);
  const [votingOpen, setVotingOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!voterLoading && !voter) {
      navigate('/', { replace: true });
    }
  }, [voter, voterLoading, navigate]);

  useEffect(() => {
    if (!voter) return;
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const { data } = await api.get(`/public/categories/${id}`);
        if (!active) return;
        setCategory(data.category);
        setNominees(data.nominees || []);
        setHasVoted(Boolean(data.hasVoted));
        setVotedNomineeId(data.votedNomineeId || null);
        setVotingOpen(data.settings?.votingOpen ?? true);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, voter]);

  const handleVote = async (nominee) => {
    if (hasVoted || submittingId || !votingOpen) return;
    setError('');
    setSubmittingId(nominee._id);

    try {
      const { data } = await api.post('/votes', {
        categoryId: category._id,
        nomineeId: nominee._id,
      });

      const confirmation = data.confirmation;
      markCategoryVoted(category._id, {
        voteId: confirmation.voteId,
        nomineeId: confirmation.nomineeId,
        nomineeName: confirmation.nomineeName,
        nomineePhotoUrl: confirmation.nomineePhotoUrl,
        votedAt: confirmation.votedAt,
      });

      navigate('/vote/confirmation', {
        replace: true,
        state: { confirmation },
      });
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setError(msg);
      if (err?.response?.status === 409) {
        setHasVoted(true);
        if (err.response.data?.votedNomineeId) {
          setVotedNomineeId(String(err.response.data.votedNomineeId));
        }
      }
    } finally {
      setSubmittingId(null);
    }
  };

  if (voterLoading || loading) {
    return <LoadingSpinner label="Loading nominees..." />;
  }

  if (!category) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="gala-card p-10">
          <p className="text-red-300">{error || 'Award category not found.'}</p>
          <Link to="/vote" className="gold-outline-btn mt-6">
            <ArrowLeft className="h-4 w-4" />
            Back to Categories
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/vote"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition hover:text-gold-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to All Categories
      </Link>

      <div className="mt-6 mb-10 border-b border-slate-800/80 pb-8">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
          <Award className="h-4 w-4" />
          Award Category
        </div>
        <h1 className="mt-2 font-display text-4xl font-bold gold-gradient-text sm:text-5xl">
          {category.title}
        </h1>
        {category.description && (
          <p className="mt-3 max-w-3xl text-base text-slate-300">{category.description}</p>
        )}
      </div>

      {hasVoted && (
        <div className="mb-8 flex items-center gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-5 py-4 text-sm text-emerald-200">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
          <span>
            You have already cast your official vote in this category. Duplicate votes are not
            permitted.
          </span>
        </div>
      )}

      {!votingOpen && !hasVoted && (
        <div className="mb-8 flex items-center gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-5 py-4 text-sm text-amber-200">
          <Lock className="h-5 w-5 shrink-0 text-amber-400" />
          <span>Voting is currently closed by the administrator.</span>
        </div>
      )}

      {error && (
        <div className="mb-8 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {nominees.length === 0 ? (
        <div className="gala-card p-12 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-gold-400/60" />
          <h2 className="mt-4 font-display text-2xl font-bold text-slate-200">
            No Nominees Added Yet
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Nominees for this category will appear here soon.
          </p>
        </div>
      ) : (
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {nominees.map((nominee) => {
            const isChosen = hasVoted && String(votedNomineeId) === String(nominee._id);
            const isSubmittingThis = submittingId === nominee._id;

            return (
              <div
                key={nominee._id}
                className={`gala-card-hover overflow-hidden flex flex-col ${
                  isChosen ? 'border-emerald-400/60 ring-1 ring-emerald-400/30' : ''
                }`}
              >
                <div className="relative aspect-[4/4.3] w-full overflow-hidden bg-obsidian-950">
                  <img
                    src={nominee.photoUrl}
                    alt={nominee.fullName}
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-obsidian-900 via-obsidian-900/40 to-transparent" />

                  {isChosen && (
                    <div className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-obsidian-950/90 px-3 py-1 text-xs font-semibold text-emerald-300 shadow-lg backdrop-blur">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Your Vote
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-slate-100">
                      {nominee.fullName}
                    </h2>
                    {nominee.description && (
                      <p className="mt-2 text-sm leading-relaxed text-slate-400">
                        {nominee.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-6">
                    {isChosen ? (
                      <button
                        type="button"
                        disabled
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 py-3 text-sm font-semibold text-emerald-300"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Voted for {nominee.fullName}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleVote(nominee)}
                        disabled={hasVoted || Boolean(submittingId) || !votingOpen}
                        className="gold-btn w-full py-3"
                      >
                        <VoteIcon className="h-4 w-4" />
                        {isSubmittingThis
                          ? 'Recording Vote...'
                          : hasVoted
                            ? 'Category Completed'
                            : 'Cast Vote'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
