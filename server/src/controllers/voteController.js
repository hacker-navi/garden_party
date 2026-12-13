import { Category } from '../models/Category.js';
import { Nominee } from '../models/Nominee.js';
import { Vote } from '../models/Vote.js';
import { ensureGlobalSettings } from './analyticsController.js';
import { isValidObjectId } from '../utils/validators.js';

export async function castVote(req, res, next) {
  try {
    const settings = await ensureGlobalSettings();
    if (!settings.votingOpen) {
      return res.status(403).json({ message: 'Voting is currently closed by the administrator' });
    }

    const { categoryId, nomineeId } = req.body || {};

    if (!isValidObjectId(categoryId) || !isValidObjectId(nomineeId)) {
      return res.status(400).json({ message: 'Valid categoryId and nomineeId are required' });
    }

    const [category, nominee] = await Promise.all([
      Category.findById(categoryId),
      Nominee.findById(nomineeId),
    ]);

    if (!category) {
      return res.status(404).json({ message: 'Award category not found' });
    }

    if (!nominee) {
      return res.status(404).json({ message: 'Nominee not found' });
    }

    const isEligibleInCategory =
      nominee.isGlobal ||
      (Array.isArray(nominee.categories) &&
        nominee.categories.some((c) => String(c) === String(category._id)));

    if (!isEligibleInCategory) {
      return res.status(400).json({
        message: 'Selected nominee is not assigned to this award category',
      });
    }

    const existingVote = await Vote.findOne({
      voter: req.voter._id,
      category: category._id,
    });

    if (existingVote) {
      return res.status(409).json({
        message: `You have already voted in "${category.title}". Only one vote per category is allowed.`,
        alreadyVoted: true,
        votedNomineeId: existingVote.nominee,
      });
    }

    const vote = await Vote.create({
      voter: req.voter._id,
      voterName: req.voter.name,
      category: category._id,
      nominee: nominee._id,
      votedAt: new Date(),
    });

    req.voter.lastActiveAt = new Date();
    await req.voter.save();

    return res.status(201).json({
      message: `Your vote for ${nominee.fullName} in "${category.title}" has been recorded!`,
      confirmation: {
        voteId: vote._id,
        voterName: req.voter.name,
        categoryId: category._id,
        categoryTitle: category.title,
        nomineeId: nominee._id,
        nomineeName: nominee.fullName,
        nomineePhotoUrl: nominee.photoUrl,
        votedAt: vote.votedAt,
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        message: 'You have already voted in this award category.',
        alreadyVoted: true,
      });
    }
    return next(err);
  }
}
