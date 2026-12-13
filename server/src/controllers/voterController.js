import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Voter } from '../models/Voter.js';
import { Vote } from '../models/Vote.js';
import { Category } from '../models/Category.js';
import { Nominee } from '../models/Nominee.js';
import { buildResultsPayload, ensureGlobalSettings } from './analyticsController.js';
import { isValidObjectId, sanitizeText, validateNonEmptyText } from '../utils/validators.js';
import { normalizeVoterName } from '../utils/voterUtils.js';

function signVoterToken(voter) {
  return jwt.sign(
    {
      sub: voter._id.toString(),
      sessionKey: voter.sessionKey,
      role: 'voter',
    },
    env.voterJwtSecret,
    { expiresIn: '30d' }
  );
}

async function getVoterVotedMap(voterId) {
  const votes = await Vote.find({ voter: voterId })
    .populate('nominee', 'fullName photoUrl')
    .lean();

  const votedMap = {};
  for (const v of votes) {
    votedMap[String(v.category)] = {
      voteId: v._id,
      nomineeId: v.nominee?._id || v.nominee,
      nomineeName: v.nominee?.fullName || '',
      nomineePhotoUrl: v.nominee?.photoUrl || '',
      votedAt: v.votedAt,
    };
  }
  return votedMap;
}

export async function enterVoterPortal(req, res, next) {
  try {
    const nameCheck = validateNonEmptyText(req.body?.name, 'Your name', 2, 80);
    if (!nameCheck.valid) {
      return res.status(400).json({ message: nameCheck.error });
    }

    const normalized = normalizeVoterName(nameCheck.value);
    const providedCode = sanitizeText(req.body?.voterCode || '', 24).toUpperCase();

    const matches = await Voter.find({ normalizedName: normalized });

    if (matches.length === 0) {
      return res.status(403).json({
        registered: false,
        message: 'You are not registered to vote. Please contact the administrator.',
      });
    }

    let voter = null;

    if (matches.length === 1) {
      const candidate = matches[0];
      if (providedCode && candidate.voterCode !== providedCode) {
        return res.status(403).json({
          message: 'Invalid voting code. Please check your voting code or contact the administrator.',
        });
      }
      voter = candidate;
    } else {
      // Multiple registered voters share identical names — require unique voting code
      if (!providedCode) {
        return res.status(409).json({
          requiresCode: true,
          message:
            'Multiple registered voters share this name. Please enter your unique voting code to verify your identity.',
        });
      }
      const exactMatch = matches.find((m) => m.voterCode === providedCode);
      if (!exactMatch) {
        return res.status(403).json({
          requiresCode: true,
          message:
            'Invalid voting code for this name. Please check your code or contact the administrator.',
        });
      }
      voter = exactMatch;
    }

    if (!voter.isActive) {
      return res.status(403).json({
        inactive: true,
        message: 'Your voting eligibility is currently inactive. Please contact the administrator.',
      });
    }

    voter.lastActiveAt = new Date();
    await voter.save();

    const token = signVoterToken(voter);
    res.cookie('voter_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProduction,
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    const [votedMap, settings] = await Promise.all([
      getVoterVotedMap(voter._id),
      ensureGlobalSettings(),
    ]);

    return res.status(200).json({
      token,
      voter: {
        id: voter._id,
        name: voter.name,
        voterCode: voter.voterCode,
      },
      votedMap,
      settings,
    });
  } catch (err) {
    return next(err);
  }
}

export function logoutVoter(_req, res) {
  res.clearCookie('voter_token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
  });
  return res.json({ message: 'Voter session signed out' });
}

export async function getVoterMe(req, res, next) {
  try {
    const settings = await ensureGlobalSettings();

    if (!req.voter) {
      return res.json({
        authenticated: false,
        voter: null,
        votedMap: {},
        settings,
      });
    }

    const votedMap = await getVoterVotedMap(req.voter._id);
    return res.json({
      authenticated: true,
      voter: {
        id: req.voter._id,
        name: req.voter.name,
        voterCode: req.voter.voterCode,
      },
      votedMap,
      settings,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicCategories(req, res, next) {
  try {
    if (!req.voter) {
      return res.status(401).json({
        message: 'You are not registered to vote. Please enter your registered name first.',
      });
    }

    const [categories, nominees, settings, votedMap] = await Promise.all([
      Category.find().sort({ displayOrder: 1, createdAt: 1 }).lean(),
      Nominee.find().select('isGlobal categories').lean(),
      ensureGlobalSettings(),
      getVoterVotedMap(req.voter._id),
    ]);

    const globalCount = nominees.filter((n) => n.isGlobal).length;
    const catCountMap = new Map();
    for (const nom of nominees) {
      if (nom.isGlobal) continue;
      for (const cId of nom.categories || []) {
        const key = String(cId);
        catCountMap.set(key, (catCountMap.get(key) || 0) + 1);
      }
    }

    const enriched = categories.map((cat) => {
      const catId = String(cat._id);
      const userVote = votedMap[catId] || null;
      return {
        _id: cat._id,
        title: cat.title,
        description: cat.description,
        nomineeCount: globalCount + (catCountMap.get(catId) || 0),
        hasVoted: Boolean(userVote),
        votedNominee: userVote,
      };
    });

    return res.json({
      categories: enriched,
      settings,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicCategoryDetails(req, res, next) {
  try {
    if (!req.voter) {
      return res.status(401).json({
        message: 'You are not registered to vote. Please enter your registered name first.',
      });
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid award category ID' });
    }

    const [category, nominees, settings, existingVote] = await Promise.all([
      Category.findById(id).lean(),
      Nominee.find({ $or: [{ isGlobal: true }, { categories: id }] })
        .sort({ fullName: 1 })
        .lean(),
      ensureGlobalSettings(),
      Vote.findOne({ voter: req.voter._id, category: id }).lean(),
    ]);

    if (!category) {
      return res.status(404).json({ message: 'Award category not found' });
    }

    return res.json({
      category,
      nominees: nominees.map((n) => ({
        _id: n._id,
        fullName: n.fullName,
        photoUrl: n.photoUrl,
        description: n.description,
        isGlobal: Boolean(n.isGlobal),
      })),
      hasVoted: Boolean(existingVote),
      votedNomineeId: existingVote ? String(existingVote.nominee) : null,
      votedAt: existingVote ? existingVote.votedAt : null,
      settings,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicResults(_req, res, next) {
  try {
    const settings = await ensureGlobalSettings();
    if (!settings.showPublicResults) {
      return res.status(403).json({
        hidden: true,
        message: 'Live voting results are currently private until enabled by the administrator.',
      });
    }

    const payload = await buildResultsPayload();
    return res.json({
      ...payload,
      settings,
    });
  } catch (err) {
    return next(err);
  }
}
