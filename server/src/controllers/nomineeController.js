import { Nominee } from '../models/Nominee.js';
import { Category } from '../models/Category.js';
import { Vote } from '../models/Vote.js';
import { Voter } from '../models/Voter.js';
import { persistNomineeImage, removeStoredImage } from '../config/upload.js';
import { isValidObjectId, sanitizeText, validateNonEmptyText } from '../utils/validators.js';

function parseBooleanFlag(val) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') return val.toLowerCase() === 'true';
  return false;
}

function parseCategoryIds(raw) {
  if (Array.isArray(raw)) {
    return [...new Set(raw.map(String).filter(Boolean))];
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return [...new Set(parsed.map(String).filter(Boolean))];
        }
      } catch {
        return [];
      }
    }
    return [...new Set(trimmed.split(',').map((s) => s.trim()).filter(Boolean))];
  }
  return [];
}

export async function listAdminNominees(req, res, next) {
  try {
    const filter = {};
    if (req.query.categoryId) {
      if (!isValidObjectId(req.query.categoryId)) {
        return res.status(400).json({ message: 'Invalid categoryId filter' });
      }
      filter.$or = [{ isGlobal: true }, { categories: req.query.categoryId }];
    }

    const activeVoterIds = await Voter.find({ isActive: true }).distinct('_id');

    const [nominees, voteCounts] = await Promise.all([
      Nominee.find(filter)
        .populate('categories', 'title')
        .sort({ createdAt: -1 })
        .lean(),
      Vote.aggregate([
        { $match: { voter: { $in: activeVoterIds } } },
        { $group: { _id: '$nominee', count: { $sum: 1 } } },
      ]),
    ]);

    const voteMap = new Map(voteCounts.map((v) => [String(v._id), v.count]));

    const enriched = nominees.map((n) => ({
      ...n,
      voteCount: voteMap.get(String(n._id)) || 0,
    }));

    return res.json({ nominees: enriched });
  } catch (err) {
    return next(err);
  }
}

export async function createNominee(req, res, next) {
  try {
    const nameCheck = validateNonEmptyText(req.body?.fullName, 'Full name', 2, 120);
    if (!nameCheck.valid) {
      return res.status(400).json({ message: nameCheck.error });
    }

    const isGlobal = parseBooleanFlag(req.body?.isGlobal);
    const rawCatIds = parseCategoryIds(req.body?.categoryIds ?? req.body?.categoryId);

    let validatedCategories = [];
    if (!isGlobal) {
      if (rawCatIds.length === 0) {
        return res.status(400).json({
          message: 'Select at least one award category or enable "Add to All Award Categories"',
        });
      }
      if (!rawCatIds.every(isValidObjectId)) {
        return res.status(400).json({ message: 'One or more selected award categories are invalid' });
      }
      const foundCats = await Category.find({ _id: { $in: rawCatIds } }).select('_id');
      if (foundCats.length !== rawCatIds.length) {
        return res.status(404).json({ message: 'One or more selected award categories do not exist' });
      }
      validatedCategories = foundCats.map((c) => c._id);
    }

    let photoUrl = sanitizeText(req.body?.photoUrl || '', 1000);
    let photoPublicId = '';

    if (req.file) {
      const uploaded = await persistNomineeImage(req.file);
      photoUrl = uploaded.photoUrl;
      photoPublicId = uploaded.photoPublicId;
    }

    if (!photoUrl) {
      return res.status(400).json({ message: 'Please upload a nominee profile photograph' });
    }

    const description = sanitizeText(req.body?.description || '', 600);

    const nominee = await Nominee.create({
      fullName: nameCheck.value,
      isGlobal,
      categories: validatedCategories,
      photoUrl,
      photoPublicId,
      description,
    });

    await nominee.populate('categories', 'title');
    return res.status(201).json({ nominee });
  } catch (err) {
    return next(err);
  }
}

export async function updateNominee(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid nominee ID' });
    }

    const nominee = await Nominee.findById(id);
    if (!nominee) {
      return res.status(404).json({ message: 'Nominee not found' });
    }

    if (req.body?.fullName !== undefined) {
      const nameCheck = validateNonEmptyText(req.body.fullName, 'Full name', 2, 120);
      if (!nameCheck.valid) {
        return res.status(400).json({ message: nameCheck.error });
      }
      nominee.fullName = nameCheck.value;
    }

    if (req.body?.isGlobal !== undefined) {
      nominee.isGlobal = parseBooleanFlag(req.body.isGlobal);
    }

    if (req.body?.categoryIds !== undefined || req.body?.categoryId !== undefined) {
      const rawCatIds = parseCategoryIds(req.body?.categoryIds ?? req.body?.categoryId);
      if (!nominee.isGlobal) {
        if (rawCatIds.length === 0) {
          return res.status(400).json({
            message: 'Select at least one award category or enable "Add to All Award Categories"',
          });
        }
        if (!rawCatIds.every(isValidObjectId)) {
          return res.status(400).json({ message: 'One or more selected categories are invalid' });
        }
        const foundCats = await Category.find({ _id: { $in: rawCatIds } }).select('_id');
        if (foundCatIdsMismatch(foundCats, rawCatIds)) {
          return res.status(404).json({ message: 'One or more selected award categories were not found' });
        }
        nominee.categories = foundCats.map((c) => c._id);
      } else {
        nominee.categories = [];
      }
    } else if (nominee.isGlobal) {
      nominee.categories = [];
    }

    if (req.body?.description !== undefined) {
      nominee.description = sanitizeText(req.body.description, 600);
    }

    if (req.file) {
      const oldPhotoUrl = nominee.photoUrl;
      const oldPublicId = nominee.photoPublicId;
      const uploaded = await persistNomineeImage(req.file);
      nominee.photoUrl = uploaded.photoUrl;
      nominee.photoPublicId = uploaded.photoPublicId;
      await removeStoredImage(oldPhotoUrl, oldPublicId);
    } else if (req.body?.photoUrl && sanitizeText(req.body.photoUrl, 1000) !== nominee.photoUrl) {
      const oldPhotoUrl = nominee.photoUrl;
      const oldPublicId = nominee.photoPublicId;
      nominee.photoUrl = sanitizeText(req.body.photoUrl, 1000);
      nominee.photoPublicId = '';
      await removeStoredImage(oldPhotoUrl, oldPublicId);
    }

    // Note: Existing Vote records are intentionally preserved when assignments change.
    await nominee.save();
    await nominee.populate('categories', 'title');
    return res.json({ nominee });
  } catch (err) {
    return next(err);
  }
}

function foundCatIdsMismatch(foundCats, rawCatIds) {
  return foundCats.length !== rawCatIds.length;
}

export async function deleteNominee(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid nominee ID' });
    }

    const nominee = await Nominee.findById(id);
    if (!nominee) {
      return res.status(404).json({ message: 'Nominee not found' });
    }

    await removeStoredImage(nominee.photoUrl, nominee.photoPublicId);
    await Promise.all([
      Vote.deleteMany({ nominee: id }),
      Nominee.deleteOne({ _id: id }),
    ]);

    return res.json({ message: 'Nominee removed successfully' });
  } catch (err) {
    return next(err);
  }
}
