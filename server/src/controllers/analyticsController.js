import { Category } from '../models/Category.js';
import { Nominee } from '../models/Nominee.js';
import { Vote } from '../models/Vote.js';
import { Voter } from '../models/Voter.js';
import { Settings } from '../models/Settings.js';
import { sanitizeText } from '../utils/validators.js';

export async function ensureGlobalSettings() {
  let settings = await Settings.findOne({ key: 'global' });
  if (!settings) {
    settings = await Settings.create({ key: 'global' });
  }
  return settings;
}

export async function buildResultsPayload() {
  const activeVoterIds = await Voter.find({ isActive: true }).distinct('_id');

  const [
    categories,
    nominees,
    voteAgg,
    totalVotes,
    participatingVoterIds,
    totalRegisteredVoters,
    activeEligibleVoters,
  ] = await Promise.all([
    Category.find().sort({ displayOrder: 1, createdAt: 1 }).lean(),
    Nominee.find().lean(),
    Vote.aggregate([
      { $match: { voter: { $in: activeVoterIds } } },
      {
        $group: {
          _id: { category: '$category', nominee: '$nominee' },
          votes: { $sum: 1 },
        },
      },
    ]),
    Vote.countDocuments({ voter: { $in: activeVoterIds } }),
    Vote.distinct('voter', { voter: { $in: activeVoterIds } }),
    Voter.countDocuments(),
    Voter.countDocuments({ isActive: true }),
  ]);

  // Track votes independently per (category, nominee) pair
  const votesByCatNominee = new Map();
  for (const row of voteAgg) {
    const key = `${String(row._id.category)}:${String(row._id.nominee)}`;
    votesByCatNominee.set(key, row.votes);
  }

  const categoryResults = categories.map((cat) => {
    const catKey = String(cat._id);
    const catNominees = nominees.filter(
      (nom) =>
        nom.isGlobal ||
        (Array.isArray(nom.categories) && nom.categories.some((c) => String(c) === catKey))
    );

    const catTotalVotes = catNominees.reduce(
      (sum, nom) => sum + (votesByCatNominee.get(`${catKey}:${String(nom._id)}`) || 0),
      0
    );

    const rankedNominees = catNominees
      .map((nom) => {
        const votes = votesByCatNominee.get(`${catKey}:${String(nom._id)}`) || 0;
        const percentage = catTotalVotes > 0 ? Number(((votes / catTotalVotes) * 100).toFixed(1)) : 0;
        return {
          nomineeId: nom._id,
          fullName: nom.fullName,
          photoUrl: nom.photoUrl,
          description: nom.description,
          isGlobal: Boolean(nom.isGlobal),
          votes,
          percentage,
        };
      })
      .sort((a, b) => b.votes - a.votes || a.fullName.localeCompare(b.fullName));

    const topVotes = rankedNominees.length > 0 ? rankedNominees[0].votes : 0;
    const winners = topVotes > 0 ? rankedNominees.filter((n) => n.votes === topVotes) : [];
    const winnerIds = new Set(winners.map((w) => String(w.nomineeId)));
    const otherNominees = rankedNominees.filter((n) => !winnerIds.has(String(n.nomineeId)));

    return {
      categoryId: cat._id,
      title: cat.title,
      description: cat.description,
      totalVotes: catTotalVotes,
      nomineeCount: rankedNominees.length,
      nominees: rankedNominees,
      leadingNominee: winners.length > 0 ? winners[0] : null,
      winners,
      otherNominees,
      isTie: winners.length > 1,
    };
  });

  const mostVotedNominees = categoryResults
    .flatMap((cat) =>
      cat.nominees.map((nom) => ({
        ...nom,
        categoryId: cat.categoryId,
        categoryTitle: cat.title,
      }))
    )
    .sort((a, b) => b.votes - a.votes || b.percentage - a.percentage)
    .slice(0, 8);

  return {
    totals: {
      totalCategories: categories.length,
      totalNominees: nominees.length,
      totalVotes,
      totalParticipatingUsers: participatingVoterIds.length,
      totalRegisteredVoters,
      activeEligibleVoters,
    },
    categoryResults,
    mostVotedNominees,
  };
}

export async function getAdminAnalytics(_req, res, next) {
  try {
    const activeVoterIds = await Voter.find({ isActive: true }).distinct('_id');

    const [results, settings, activityBuckets, recentVotes] = await Promise.all([
      buildResultsPayload(),
      ensureGlobalSettings(),
      Vote.aggregate([
        { $match: { voter: { $in: activeVoterIds } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d %H:00', date: '$votedAt' },
            },
            votes: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 24 },
      ]),
      Vote.find({ voter: { $in: activeVoterIds } })
        .populate('category', 'title')
        .populate('nominee', 'fullName photoUrl')
        .sort({ votedAt: -1 })
        .limit(12)
        .lean(),
    ]);

    const votingActivity = activityBuckets.map((bucket) => ({
      time: bucket._id,
      votes: bucket.votes,
    }));

    return res.json({
      ...results,
      votingActivity,
      recentVotes: recentVotes.map((v) => ({
        id: v._id,
        voterName: v.voterName,
        categoryTitle: v.category?.title || 'Unknown Category',
        nomineeName: v.nominee?.fullName || 'Unknown Nominee',
        nomineePhoto: v.nominee?.photoUrl || '',
        votedAt: v.votedAt,
      })),
      settings,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateAdminSettings(req, res, next) {
  try {
    const settings = await ensureGlobalSettings();

    if (typeof req.body?.showPublicResults === 'boolean') {
      settings.showPublicResults = req.body.showPublicResults;
    }
    if (typeof req.body?.votingOpen === 'boolean') {
      settings.votingOpen = req.body.votingOpen;
    }
    if (typeof req.body?.eventTitle === 'string' && req.body.eventTitle.trim()) {
      settings.eventTitle = sanitizeText(req.body.eventTitle, 120);
    }
    if (typeof req.body?.eventSubtitle === 'string') {
      settings.eventSubtitle = sanitizeText(req.body.eventSubtitle, 300);
    }

    await settings.save();
    return res.json({ settings });
  } catch (err) {
    return next(err);
  }
}
