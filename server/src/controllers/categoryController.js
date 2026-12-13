import { Category } from '../models/Category.js';
import { Nominee } from '../models/Nominee.js';
import { Vote } from '../models/Vote.js';
import { Voter } from '../models/Voter.js';
import { isValidObjectId, sanitizeText, validateNonEmptyText } from '../utils/validators.js';

export async function listAdminCategories(_req, res, next) {
  try {
    const activeVoterIds = await Voter.find({ isActive: true }).distinct('_id');

    const [categories, nominees, voteCounts] = await Promise.all([
      Category.find().sort({ displayOrder: 1, createdAt: 1 }).lean(),
      Nominee.find().select('isGlobal categories').lean(),
      Vote.aggregate([
        { $match: { voter: { $in: activeVoterIds } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);

    const voteCountMap = new Map(voteCounts.map((item) => [String(item._id), item.count]));
    const globalCount = nominees.filter((n) => n.isGlobal).length;

    const categorySpecificCount = new Map();
    for (const nom of nominees) {
      if (nom.isGlobal) continue;
      for (const catId of nom.categories || []) {
        const key = String(catId);
        categorySpecificCount.set(key, (categorySpecificCount.get(key) || 0) + 1);
      }
    }

    const enriched = categories.map((cat) => {
      const key = String(cat._id);
      return {
        ...cat,
        nomineeCount: globalCount + (categorySpecificCount.get(key) || 0),
        voteCount: voteCountMap.get(key) || 0,
      };
    });

    return res.json({ categories: enriched });
  } catch (err) {
    return next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const titleCheck = validateNonEmptyText(req.body?.title, 'Award title', 2, 100);
    if (!titleCheck.valid) {
      return res.status(400).json({ message: titleCheck.error });
    }

    const description = sanitizeText(req.body?.description || '', 500);
    const displayOrder = Number.isFinite(Number(req.body?.displayOrder))
      ? Number(req.body.displayOrder)
      : 0;

    const existing = await Category.findOne({
      title: { $regex: `^${titleCheck.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    });
    if (existing) {
      return res.status(409).json({ message: 'An award category with this title already exists' });
    }

    const category = await Category.create({
      title: titleCheck.value,
      description,
      displayOrder,
    });

    return res.status(201).json({ category });
  } catch (err) {
    return next(err);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid category ID' });
    }

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ message: 'Award category not found' });
    }

    if (req.body?.title !== undefined) {
      const titleCheck = validateNonEmptyText(req.body.title, 'Award title', 2, 100);
      if (!titleCheck.valid) {
        return res.status(400).json({ message: titleCheck.error });
      }
      const duplicate = await Category.findOne({
        _id: { $ne: id },
        title: { $regex: `^${titleCheck.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
      });
      if (duplicate) {
        return res.status(409).json({ message: 'Another category already uses this title' });
      }
      category.title = titleCheck.value;
    }

    if (req.body?.description !== undefined) {
      category.description = sanitizeText(req.body.description, 500);
    }

    if (req.body?.displayOrder !== undefined && Number.isFinite(Number(req.body.displayOrder))) {
      category.displayOrder = Number(req.body.displayOrder);
    }

    await category.save();
    return res.json({ category });
  } catch (err) {
    return next(err);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid category ID' });
    }

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ message: 'Award category not found' });
    }

    // Remove category reference from nominees without deleting multi-category or global nominee profiles
    await Promise.all([
      Vote.deleteMany({ category: id }),
      Nominee.updateMany({ categories: id }, { $pull: { categories: id } }),
      Category.deleteOne({ _id: id }),
    ]);

    return res.json({ message: 'Award category removed successfully' });
  } catch (err) {
    return next(err);
  }
}
